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


class SequenceLlm:
    """Stands in for the model and gives its answers in turn, keeping the last."""

    def __init__(self, *texts: str) -> None:
        self.texts = list(texts)
        self.users: list[str] = []

    def generate(self, *_: Any, user: str = "", **__: Any) -> SimpleNamespace:
        self.users.append(user)
        text = self.texts.pop(0) if len(self.texts) > 1 else self.texts[0]
        return SimpleNamespace(data=ChatAnswer(response=text, sources=["medical"]))


def _ask_seq(llm: SequenceLlm, lang: str = "en", question: str = "How many?") -> dict[str, Any]:
    return run_chat({"state": STATE}, [{"role": "user", "content": question}], lang, llm)  # type: ignore[arg-type]


def test_a_number_in_words_is_asked_again_in_digits() -> None:
    llm = SequenceLlm("The plan expects twelve casualties.", "The plan expects 12 casualties.")
    out = _ask_seq(llm)
    assert out["model"] is True
    assert out["response"] == "The plan expects 12 casualties."
    assert "digits" in llm.users[1]


def test_a_number_still_in_words_is_withheld() -> None:
    out = _ask_seq(SequenceLlm("Hospital node six hundred eighty-seven thousand is ready."))
    assert out.get("model") is not True
    assert "six" in out["guardian_blocked"]
    assert "thousand" not in out["response"]


def test_an_arabic_number_in_words_is_withheld() -> None:
    llm = SequenceLlm("المستشفى رقم ستمائة وسبعة جاهز.")
    out = _ask_seq(llm, lang="ar", question="أي مستشفى جاهز؟")
    assert "ستمائة" in out["guardian_blocked"]
    assert "ستمائة" not in out["response"]


def test_the_context_never_shows_a_map_node_id() -> None:
    from aegis.api.chat import build_context

    state = {"medical": {"assignments": [{"name": "OSM node 687000", "role": "primary"}]}}
    en, _ = build_context(state, "en")
    ar, _ = build_context(state, "ar")
    assert not any("OSM" in line or "687000" in line for line in en + ar)
    assert any("Unnamed hospital" in line for line in en)
    assert any("مستشفى بدون اسم" in line for line in ar)


def test_service_numbers_do_not_depend_on_model_or_report() -> None:
    out = _ask("Call 999", question="What is the emergency number?")
    assert out["model"] is False
    assert all(n in out["response"] for n in ("122", "123", "180"))
    assert "999" not in out["response"]
    assert "on their way" not in _ask("Responders are on their way.")["response"]
