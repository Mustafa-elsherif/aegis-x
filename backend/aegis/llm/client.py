"""Model calls with structured output, retries, model fallback and a response cache.

The model never computes numbers in this system; it extracts, chooses and writes. Every
call is deterministic in its inputs (temperature 0) and cached under a key built from the
prompt id and version, the inputs, the schema and the model.
"""

from __future__ import annotations

import hashlib
import json
import logging
import time
from collections.abc import Callable
from dataclasses import dataclass
from typing import Any, Literal, Protocol

from pydantic import BaseModel, ValidationError

from aegis.llm.cache import ResponseCache

log = logging.getLogger("aegis.llm")

Tier = Literal["fast", "strong"]
RETRYABLE = frozenset({429, 500, 503, 504})
MAX_ATTEMPTS_PER_MODEL = 3
BACKOFF_BASE_S = 1.5


class TransportError(Exception):
    def __init__(self, code: int | None, message: str) -> None:
        super().__init__(f"{code}: {message}")
        self.code = code


class LlmUnavailableError(Exception):
    """No model answered and no cached response exists."""


class LlmInvalidOutputError(Exception):
    """The model answered but the answer does not fit the schema."""


class Transport(Protocol):
    def __call__(self, *, model: str, system: str, user: str, schema: dict[str, Any]) -> str: ...


@dataclass(frozen=True)
class Prompt:
    id: str
    version: str
    system: str


@dataclass(frozen=True)
class LlmResult[M: BaseModel]:
    data: M
    cached: bool
    model: str
    key: str
    prompt_id: str
    prompt_version: str


def cache_key(prompt: Prompt, user: str, schema: dict[str, Any], model: str) -> str:
    blob = json.dumps(
        [prompt.id, prompt.version, prompt.system, user, schema, model],
        ensure_ascii=False,
        sort_keys=True,
    )
    return hashlib.sha256(blob.encode("utf-8")).hexdigest()


class LlmClient:
    def __init__(
        self,
        *,
        transport: Transport | None,
        cache: ResponseCache,
        tiers: dict[str, list[str]],
        offline: bool = False,
        sleep: Callable[[float], None] = time.sleep,
    ) -> None:
        self.transport = transport
        self.cache = cache
        self.tiers = tiers
        self.offline = offline or transport is None
        self._sleep = sleep

    def generate[M: BaseModel](
        self, prompt: Prompt, *, user: str, schema: type[M], tier: Tier
    ) -> LlmResult[M]:
        json_schema = schema.model_json_schema()
        models = self.tiers[tier]
        for model in models:
            key = cache_key(prompt, user, json_schema, model)
            hit = self.cache.get(key)
            if hit is not None:
                return self._result(schema, hit["text"], True, model, key, prompt)
        if self.offline or self.transport is None:
            raise LlmUnavailableError(f"offline and no cached response for prompt {prompt.id}")

        failures: list[str] = []
        for model in models:
            key = cache_key(prompt, user, json_schema, model)
            text = self._call_with_retries(model, prompt, user, json_schema, failures)
            if text is None:
                continue
            result = self._result(schema, text, False, model, key, prompt)
            self.cache.put(key, {"prompt_id": prompt.id, "model": model, "text": text})
            return result
        raise LlmUnavailableError("; ".join(failures))

    def _call_with_retries(
        self,
        model: str,
        prompt: Prompt,
        user: str,
        schema: dict[str, Any],
        failures: list[str],
    ) -> str | None:
        assert self.transport is not None
        for attempt in range(MAX_ATTEMPTS_PER_MODEL):
            try:
                return self.transport(model=model, system=prompt.system, user=user, schema=schema)
            except TransportError as exc:
                log.warning("model call failed", extra={"model": model, "code": exc.code})
                if exc.code not in RETRYABLE:
                    failures.append(f"{model}: {exc}")
                    return None
                if attempt + 1 < MAX_ATTEMPTS_PER_MODEL:
                    self._sleep(BACKOFF_BASE_S * 2**attempt)
        failures.append(f"{model}: retries exhausted")
        return None

    @staticmethod
    def _result[M: BaseModel](
        schema: type[M], text: str, cached: bool, model: str, key: str, prompt: Prompt
    ) -> LlmResult[M]:
        try:
            data = schema.model_validate_json(text)
        except ValidationError as exc:
            raise LlmInvalidOutputError(f"{prompt.id}: {exc.error_count()} schema errors") from exc
        return LlmResult(data, cached, model, key, prompt.id, prompt.version)
