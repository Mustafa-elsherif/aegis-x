import io
from collections.abc import Iterator
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from PIL import Image

from aegis.api import media
from aegis.api.app import create_app
from aegis.config import Settings
from aegis.tools.vision import Detection, VisionResult


class FakeDetector:
    def detect(self, image_bytes: bytes) -> VisionResult:
        return VisionResult(
            model="dfire",
            width=32,
            height=24,
            detections=[Detection(label="fire", confidence=0.8, box=(0.1, 0.2, 0.5, 0.6))],
        )


def _png() -> bytes:
    buf = io.BytesIO()
    Image.new("RGB", (32, 24), (220, 90, 10)).save(buf, "PNG")
    return buf.getvalue()


def _client(tmp_path: Path) -> TestClient:
    static = tmp_path / "static"
    static.mkdir(exist_ok=True)
    (static / "index.html").write_text("<!doctype html>", encoding="utf-8")
    settings = Settings(
        static_dir=static,
        runtime_dir=tmp_path / "runs",
        vision_model=tmp_path / "models" / "dfire.onnx",
        max_media_bytes=4096,
    )
    return TestClient(create_app(settings))


@pytest.fixture
def api(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> Iterator[TestClient]:
    monkeypatch.setattr(media, "get_detector", lambda path: FakeDetector())
    with _client(tmp_path) as client:
        yield client


def test_upload_scores_stores_and_serves_the_photo(api: TestClient) -> None:
    res = api.post("/api/v1/photos", content=_png(), headers={"content-type": "image/png"})
    assert res.status_code == 201
    body = res.json()
    assert body["detections"][0]["label"] == "fire"
    photo = api.get(f"/api/v1/photos/{body['id']}")
    assert photo.status_code == 200
    assert photo.headers["content-type"] == "image/jpeg"
    assert api.get(f"/api/v1/photos/{body['id']}/detections").json() == body


def test_upload_rejects_bad_input(api: TestClient) -> None:
    assert (
        api.post("/api/v1/photos", content=b"x", headers={"content-type": "text/plain"}).status_code
        == 415
    )
    big = b"\xff" * 5000
    assert (
        api.post("/api/v1/photos", content=big, headers={"content-type": "image/png"}).status_code
        == 413
    )
    assert (
        api.post(
            "/api/v1/photos", content=b"junk", headers={"content-type": "image/png"}
        ).status_code
        == 422
    )


def test_unknown_photo_ids_are_404(api: TestClient) -> None:
    assert api.get("/api/v1/photos/NOT-A-PHOTO-ID").status_code == 404
    assert api.get(f"/api/v1/photos/{'d' * 32}").status_code == 404
    assert api.get(f"/api/v1/photos/{'d' * 32}/detections").status_code == 404


def test_without_a_model_upload_is_503(tmp_path: Path) -> None:
    with _client(tmp_path) as client:
        assert client.get("/api/v1/vision").json() == {"available": False, "card": None}
        res = client.post("/api/v1/photos", content=_png(), headers={"content-type": "image/png"})
        assert res.status_code == 503
