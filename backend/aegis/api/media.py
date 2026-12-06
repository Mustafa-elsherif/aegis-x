"""Media endpoints: photos for the vision agent, the detector's model card."""

from __future__ import annotations

import json
import uuid
from typing import Any

from fastapi import APIRouter, HTTPException, Request
from fastapi.responses import FileResponse

from aegis.agents.vision import photos_dir, read_photo_result
from aegis.api.engine import Engine
from aegis.api.incidents import RateLimiter
from aegis.tools.vision import get_detector, load_image, model_card

API_PREFIX = "/api/v1"
MEDIA_PATHS = frozenset({f"{API_PREFIX}/photos"})
IMAGE_TYPES = {"image/jpeg", "image/png", "image/webp"}
PHOTO_ID = r"^[0-9a-f]{32}$"


def media_router(engine: Engine) -> APIRouter:
    router = APIRouter()
    settings = engine.settings
    limiter = RateLimiter(settings.runs_per_ip_per_minute * 2)

    @router.get("/vision")
    def vision_model() -> dict[str, Any]:
        card = model_card(settings.vision_model)
        return {"available": get_detector(settings.vision_model) is not None, "card": card}

    @router.post("/photos", status_code=201)
    async def upload_photo(request: Request) -> dict[str, Any]:
        client = request.client.host if request.client else "unknown"
        if not limiter.allow(client):
            raise HTTPException(429, "Too many uploads. Wait a minute and try again.")
        content_type = request.headers.get("content-type", "").split(";")[0].strip()
        if content_type not in IMAGE_TYPES:
            raise HTTPException(415, "Send a JPEG, PNG or WebP image as the request body.")
        body = await request.body()
        if not body or len(body) > settings.max_media_bytes:
            raise HTTPException(413, "Image missing or too large.")
        detector = get_detector(settings.vision_model)
        if detector is None:
            raise HTTPException(503, "The vision model is not installed on this server.")
        try:
            image = load_image(body)
        except ValueError as exc:
            raise HTTPException(422, str(exc)) from exc
        result = detector.detect(body)

        photo_id = uuid.uuid4().hex
        folder = photos_dir(settings.runtime_dir)
        folder.mkdir(parents=True, exist_ok=True)
        # Re-encode: strips EXIF (location, device) and anything hidden after the image data.
        image.save(folder / f"{photo_id}.jpg", "JPEG", quality=88)
        payload = {"id": photo_id, **result.model_dump(mode="json")}
        (folder / f"{photo_id}.json").write_text(json.dumps(payload), encoding="utf-8")
        return payload

    @router.get("/photos/{photo_id}")
    def get_photo(photo_id: str) -> FileResponse:
        if len(photo_id) != 32 or any(c not in "0123456789abcdef" for c in photo_id):
            raise HTTPException(404, "No such photo.")
        path = photos_dir(settings.runtime_dir) / f"{photo_id}.jpg"
        if not path.is_file():
            raise HTTPException(404, "No such photo.")
        return FileResponse(path, media_type="image/jpeg")

    @router.get("/photos/{photo_id}/detections")
    def get_detections(photo_id: str) -> dict[str, Any]:
        if len(photo_id) != 32 or any(c not in "0123456789abcdef" for c in photo_id):
            raise HTTPException(404, "No such photo.")
        data = read_photo_result(settings.runtime_dir, photo_id)
        if data is None:
            raise HTTPException(404, "No such photo.")
        return data

    return router
