from types import SimpleNamespace
from typing import Any

from aegis.api.chat import ChatAnswer, run_chat

STATE: dict[str, Any] = {
    "medical": {"casualties_planned": 12, "casualties_basis": "reported", "assignments": []},
    "hazard": {"zones": [{"kind": "isolation", "level": "red", "distance_m": 1200}]},
}


class SaysLlm:
    """Stands in for the model and always gives the same answer."""

    def __init__(self, text: str) -> None:
        self.text = text

    def generate(self, *_: Any, **__: Any) -> SimpleNamespace:
        return SimpleNamespace(data=ChatAnswer(response=self.text, sources=["medical"]))


def _ask(text: str, lang: str = "en", question: str = "How many are hurt?") -> dict[str, Any]:
    run = {"state": STATE}
    messages = [{"role": "user", "content": question}]
    return run_chat(run, messages, lang, SaysLlm(text))  # type: ignore[arg-type]


def test_grounded_numbers_pass() -> None:
    out = _ask("The plan expects 12 casualties; keep 1.2 km clear.")
    assert out["model"] is True
    assert out["guardian_blocked"] == []
    assert out["response"].startswith("The plan expects 12")


def test_invented_number_is_blocked_and_answered_from_the_plan() -> None:
    out = _ask("The plan expects 47 casualties.")
    assert out["guardian_blocked"] == ["47"]
    assert "47" not in out["response"]
    assert out.get("model") is not True


def test_invented_arabic_digits_are_blocked() -> None:
    out = _ask("الخطة تتوقع ٤٧ مصابا.", lang="ar", question="كم مصابا؟")
    assert out["guardian_blocked"] == ["٤٧"]


def test_a_number_the_user_gave_may_be_repeated() -> None:
    out = _ask("If 47 people were hurt, the plan holds.", question="What if 47 are hurt?")
    assert out["guardian_blocked"] == []
