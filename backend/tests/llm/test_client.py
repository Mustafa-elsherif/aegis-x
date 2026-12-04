import json
from pathlib import Path
from typing import Any

import pytest
from pydantic import BaseModel

from aegis.llm.cache import ResponseCache
from aegis.llm.client import (
    LlmClient,
    LlmInvalidOutputError,
    LlmUnavailableError,
    Prompt,
    TransportError,
)


class Extract(BaseModel):
    substance: str | None


class FakeTransport:
    """Scripted stand-in for the Gemini API: returns or raises the queued items in order."""

    def __init__(self, *outcomes: str | TransportError) -> None:
        self.outcomes = list(outcomes)
        self.models: list[str] = []

    def __call__(self, *, model: str, system: str, user: str, schema: dict[str, Any]) -> str:
        self.models.append(model)
        outcome = self.outcomes.pop(0)
        if isinstance(outcome, TransportError):
            raise outcome
        return outcome


PROMPT = Prompt(id="intake.extract", version="1", system="Extract fields.")
TIERS = {"fast": ["model-a", "model-b"], "strong": ["model-s"]}


def make(tmp_path: Path, transport: FakeTransport, offline: bool = False) -> LlmClient:
    return LlmClient(
        transport=transport,
        cache=ResponseCache(recorded_dir=tmp_path / "rec", runtime_dir=tmp_path / "run"),
        tiers=TIERS,
        offline=offline,
        sleep=lambda _s: None,
    )


def test_second_call_is_served_from_cache(tmp_path: Path) -> None:
    transport = FakeTransport(json.dumps({"substance": "gasoline"}))
    client = make(tmp_path, transport)
    first = client.generate(PROMPT, user="report text", schema=Extract, tier="fast")
    second = client.generate(PROMPT, user="report text", schema=Extract, tier="fast")
    assert first.data.substance == "gasoline"
    assert first.cached is False
    assert second.cached is True
    assert transport.models == ["model-a"]


def test_different_input_is_a_cache_miss(tmp_path: Path) -> None:
    transport = FakeTransport('{"substance": "gasoline"}', '{"substance": "diesel"}')
    client = make(tmp_path, transport)
    client.generate(PROMPT, user="one", schema=Extract, tier="fast")
    assert (
        client.generate(PROMPT, user="two", schema=Extract, tier="fast").data.substance == "diesel"
    )


def test_retryable_error_is_retried(tmp_path: Path) -> None:
    transport = FakeTransport(TransportError(429, "quota"), '{"substance": null}')
    result = make(tmp_path, transport).generate(PROMPT, user="x", schema=Extract, tier="fast")
    assert result.data.substance is None
    assert transport.models == ["model-a", "model-a"]


def test_falls_back_to_next_model_after_retries(tmp_path: Path) -> None:
    errors = [TransportError(503, "busy")] * 3
    transport = FakeTransport(*errors, '{"substance": "diesel"}')
    result = make(tmp_path, transport).generate(PROMPT, user="x", schema=Extract, tier="fast")
    assert result.model == "model-b"
    assert transport.models == ["model-a"] * 3 + ["model-b"]


def test_llm_unavailable_when_every_model_fails(tmp_path: Path) -> None:
    transport = FakeTransport(TransportError(400, "bad key"), TransportError(400, "bad key"))
    with pytest.raises(LlmUnavailableError):
        make(tmp_path, transport).generate(PROMPT, user="x", schema=Extract, tier="fast")
    assert transport.models == ["model-a", "model-b"]


def test_offline_cache_miss_is_unavailable(tmp_path: Path) -> None:
    transport = FakeTransport()
    with pytest.raises(LlmUnavailableError, match="offline"):
        make(tmp_path, transport, offline=True).generate(
            PROMPT, user="x", schema=Extract, tier="fast"
        )


def test_recorded_responses_are_read_before_runtime_cache(tmp_path: Path) -> None:
    online = make(tmp_path, FakeTransport('{"substance": "gasoline"}'))
    online.generate(PROMPT, user="x", schema=Extract, tier="fast")
    online.cache.promote_all()
    (tmp_path / "run").rename(tmp_path / "run-old")
    offline = make(tmp_path, FakeTransport(), offline=True)
    assert offline.generate(PROMPT, user="x", schema=Extract, tier="fast").cached is True


def test_output_that_breaks_schema_is_rejected(tmp_path: Path) -> None:
    transport = FakeTransport('{"substance": 42}')
    with pytest.raises(LlmInvalidOutputError):
        make(tmp_path, transport).generate(PROMPT, user="x", schema=Extract, tier="fast")
