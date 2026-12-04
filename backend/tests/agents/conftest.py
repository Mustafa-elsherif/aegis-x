import json
from collections.abc import Callable
from datetime import UTC, datetime
from pathlib import Path
from typing import Any

import httpx
import pytest

from aegis.agents.context import RunContext
from aegis.ledger.ledger import Ledger
from aegis.llm.cache import ResponseCache
from aegis.llm.client import LlmClient
from aegis.twin.query import Twin

TIERS = {"fast": ["fast-model"], "strong": ["strong-model"]}


class ScriptedTransport:
    """Answers by prompt id: `answers[prompt_id](user_text) -> dict`."""

    def __init__(self, answers: dict[str, Callable[[str], dict[str, Any]]]) -> None:
        self.answers = answers
        self.calls: list[str] = []

    def __call__(self, *, model: str, system: str, user: str, schema: dict[str, Any]) -> str:
        for prompt_id, answer in self.answers.items():
            if prompt_id in system or prompt_id == "*":
                self.calls.append(prompt_id)
                return json.dumps(answer(user))
        raise AssertionError(f"no scripted answer for system prompt: {system[:40]}")


@pytest.fixture
def make_ctx(tmp_path: Path, tiny_twin_dir: Path) -> Callable[..., RunContext]:
    twin = Twin.load(tiny_twin_dir)

    def make(transport: Any = None, *, offline: bool = False) -> RunContext:
        cache = ResponseCache(recorded_dir=tmp_path / "recorded", runtime_dir=tmp_path / "runtime")
        llm = LlmClient(transport=transport, cache=cache, tiers=TIERS, offline=offline)
        return RunContext(
            run_id="run-test-0001",
            mode="replay",
            reference_time=datetime(2026, 11, 25, 16, 10, tzinfo=UTC),
            ledger=Ledger("run-test-0001"),
            llm=llm,
            twin=twin,
            http=httpx.Client(transport=httpx.MockTransport(lambda r: httpx.Response(503))),
        )

    return make
