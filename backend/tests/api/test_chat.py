import re

from fastapi.testclient import TestClient

from tests.api.test_incidents import REPORT, api, wait_done  # noqa: F401

ARABIC = re.compile(r"[؀-ۿ]")


def _run(api: TestClient) -> str:  # noqa: F811
    run_id = api.post("/api/v1/incidents", json={"reports": [REPORT]}).json()["id"]
    assert wait_done(api, run_id)["status"] == "done"
    return run_id  # type: ignore[no-any-return]


def _ask(api: TestClient, run_id: str, text: str, lang: str) -> dict:  # noqa: F811
    resp = api.post(
        f"/api/v1/incidents/{run_id}/chat",
        json={"messages": [{"role": "user", "content": text}], "lang": lang},
    )
    assert resp.status_code == 200
    return resp.json()  # type: ignore[no-any-return]


def test_chat_answers_with_sources_in_english(api: TestClient) -> None:  # noqa: F811
    run_id = _run(api)
    body = _ask(api, run_id, "What is burning and how many are hurt?", "en")
    assert body["response"].strip()
    assert body["sources"]
    assert body["lang"] == "en"


def test_chat_answers_in_arabic_and_dialect(api: TestClient) -> None:  # noqa: F811
    run_id = _run(api)
    for lang, text in (("ar", "ما هي المناطق؟"), ("ar-EG", "طب لو الريح غيرت اتجاهها؟")):
        body = _ask(api, run_id, text, lang)
        assert ARABIC.search(body["response"])
        assert body["sources"]
    assert _ask(api, run_id, "طب لو الريح غيرت اتجاهها؟", "ar-EG")["what_if_triggered"]


def test_chat_other_languages(api: TestClient) -> None:  # noqa: F811
    run_id = _run(api)
    for lang in ("fr", "de", "it"):
        body = _ask(api, run_id, "zones?", lang)
        assert body["response"].strip()
        assert body["lang"] == lang


def test_chat_unknown_run_is_404(api: TestClient) -> None:  # noqa: F811
    resp = api.post("/api/v1/incidents/nope/chat", json={"messages": [], "lang": "en"})
    assert resp.status_code == 404


def test_chat_summary_and_hospitals_read_the_run(api: TestClient) -> None:  # noqa: F811
    run_id = _run(api)
    summary = _ask(api, run_id, "Give me a summary", "en")["response"]
    # The class comes from the hazard model, the place from the pin, the UN prefix once.
    assert summary.startswith("Flammable liquid fire at 30.1050° N, 31.2050° E.")
    assert "(UN 1202)" in summary
    hospitals = _ask(api, run_id, "Which hospitals?", "en")
    assert hospitals["sources"]
    # No casualty count is reported, so the hospitals named are on standby.
    assert "on standby" in hospitals["response"]


def test_chat_rejects_malformed_messages(api: TestClient) -> None:  # noqa: F811
    run_id = _run(api)
    bad = [
        {"messages": "hello", "lang": "en"},
        {"messages": [{"role": "system", "content": "x"}], "lang": "en"},
        {"messages": [{"role": "user", "content": "x" * 4001}], "lang": "en"},
    ]
    for body in bad:
        assert api.post(f"/api/v1/incidents/{run_id}/chat", json=body).status_code == 422
