import json
from collections.abc import Iterator
from pathlib import Path
from typing import Any

import pytest
from fastapi.testclient import TestClient

from aegis.api.app import create_app
from aegis.config import Settings
from aegis.llm.client import TransportError

WAV = b"RIFF\x24\x00\x00\x00WAVEfmt " + bytes(28)
SPOKEN = "في حريقة في عمارة جنب محطة مترو السادات"


class FakeGemini:
    def __init__(
        self, failing: set[str] | None = None, empty: set[str] | None = None, code: int = 503
    ) -> None:
        self.failing = failing or set()
        self.code = code
        self.empty = empty or set()
        self.calls: list[dict[str, Any]] = []

    def transcribe(self, **kwargs: Any) -> str:
        self.calls.append(kwargs)
        if kwargs["model"] in self.failing:
            raise TransportError(self.code, "RESOURCE_EXHAUSTED quota details")
        if kwargs["model"] in self.empty:
            return json.dumps({"transcript": "", "language": "en"})
        return json.dumps({"transcript": f" {SPOKEN} ", "language": "ar-EG"})


def _settings(tmp_path: Path) -> Settings:
    static = tmp_path / "static"
    static.mkdir(exist_ok=True)
    (static / "index.html").write_text("<!doctype html>", encoding="utf-8")
    return Settings(
        static_dir=static,
        runtime_dir=tmp_path / "runs",
        max_media_bytes=4096,
        llm_strong_models=["fast-a", "fast-b"],
    )


@pytest.fixture
def make_api(tmp_path: Path) -> Iterator[Any]:
    clients: list[TestClient] = []

    def build(gemini: FakeGemini | None) -> TestClient:
        app = create_app(_settings(tmp_path))
        client = TestClient(app)
        client.__enter__()
        clients.append(client)
        app.state.engine.gemini = gemini
        return client

    yield build
    for client in clients:
        client.__exit__(None, None, None)


def _post(api: TestClient, body: bytes = WAV, kind: str = "audio/wav") -> Any:
    return api.post("/api/v1/voice", content=body, headers={"content-type": kind})


def test_transcribes_egyptian_arabic_verbatim(make_api: Any) -> None:
    gemini = FakeGemini()
    res = _post(make_api(gemini))
    assert res.status_code == 200
    assert res.json() == {"transcript": SPOKEN, "language": "ar-EG", "model": "fast-a"}
    call = gemini.calls[0]
    assert call["mime"] == "audio/wav"
    assert call["audio"] == WAV
    assert "Egyptian Arabic" in call["system"]


def test_falls_back_to_the_next_model(make_api: Any) -> None:
    gemini = FakeGemini(failing={"fast-a"})
    res = _post(make_api(gemini))
    assert res.status_code == 200
    assert res.json()["model"] == "fast-b"


def test_empty_transcript_tries_the_next_model(make_api: Any) -> None:
    res = _post(make_api(FakeGemini(empty={"fast-a"})))
    assert res.status_code == 200
    assert res.json()["model"] == "fast-b"
    assert res.json()["transcript"] == SPOKEN


def test_silence_is_reported_once_every_model_hears_nothing(make_api: Any) -> None:
    res = _post(make_api(FakeGemini(empty={"fast-a", "fast-b"})))
    assert res.status_code == 200
    assert res.json() == {"transcript": "", "language": "en", "model": "fast-a"}


def test_reports_failure_when_every_model_fails(make_api: Any) -> None:
    res = _post(make_api(FakeGemini(failing={"fast-a", "fast-b"})))
    assert res.status_code == 502
    assert res.json()["detail"] == "Transcription failed."


def test_quota_exhaustion_reads_as_busy_without_provider_text(make_api: Any) -> None:
    res = _post(make_api(FakeGemini(failing={"fast-a", "fast-b"}, code=429)))
    assert res.status_code == 429
    assert "quota" not in res.json()["detail"].lower()


def test_offline_server_says_so(make_api: Any) -> None:
    assert _post(make_api(None)).status_code == 503


def test_rejects_wrong_type_and_size(make_api: Any) -> None:
    api = make_api(FakeGemini())
    assert _post(api, kind="text/plain").status_code == 415
    assert _post(api, body=b"").status_code == 413
    assert _post(api, body=WAV + bytes(5000)).status_code == 413


def test_mp3_is_sent_with_the_gemini_mime_type(make_api: Any) -> None:
    gemini = FakeGemini()
    assert _post(make_api(gemini), kind="audio/mpeg").status_code == 200
    assert gemini.calls[0]["mime"] == "audio/mp3"
