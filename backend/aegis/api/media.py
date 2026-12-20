"""Media endpoints: photos for the vision agent, the detector's model card, voice reports."""

from __future__ import annotations

import asyncio
import json
import logging
import time
import uuid
from pathlib import Path
from typing import Any

from fastapi import APIRouter, HTTPException, Request, Response
from fastapi.responses import FileResponse
from starlette.concurrency import run_in_threadpool

from aegis.agents.vision import photos_dir, read_photo_result
from aegis.api.engine import Engine
from aegis.api.incidents import RateLimiter
from aegis.api.ownership import grant
from aegis.llm.client import TransportError
from aegis.tools.vision import get_detector, load_image, model_card

log = logging.getLogger(__name__)

API_PREFIX = "/api/v1"
MEDIA_PATHS = frozenset({f"{API_PREFIX}/photos", f"{API_PREFIX}/voice"})
IMAGE_TYPES = {"image/jpeg", "image/png", "image/webp"}
PHOTO_ID = r"^[0-9a-f]{32}$"
# Request content type -> the MIME type Gemini expects for inline audio.
AUDIO_TYPES = {
    "audio/wav": "audio/wav",
    "audio/x-wav": "audio/wav",
    "audio/wave": "audio/wav",
    "audio/ogg": "audio/ogg",
    "audio/mpeg": "audio/mp3",
    "audio/mp3": "audio/mp3",
    "audio/aac": "audio/aac",
    "audio/flac": "audio/flac",
}
VOICE_LANGUAGES = ["ar-EG", "ar", "en", "fr", "de", "it", "other"]
VOICE_SCHEMA: dict[str, Any] = {
    "type": "object",
    "properties": {
        "transcript": {"type": "string"},
        "language": {"type": "string", "enum": VOICE_LANGUAGES},
    },
    "required": ["transcript", "language"],
}
VOICE_SYSTEM = """You transcribe emergency reports recorded by members of the public.
Callers in Egypt speak Egyptian Arabic, other Arabic, English, French, German or Italian.
Write down exactly what the speaker says, word for word, in the language they actually speak:
English speech gives an English transcript, French speech a French one, and so on. Never
translate. Egyptian Arabic stays Egyptian Arabic in Arabic script: do not turn it into Modern
Standard Arabic. Do not summarise, correct or add anything. Keep street names, landmarks,
numbers and times as spoken. If no speech can be heard, return an empty transcript.
Set language to the language of the speech: ar-EG for Egyptian Arabic, ar for other Arabic,
en, fr, de or it for those languages, and other for anything else."""


def _declared_length(request: Request) -> int:
    """The Content-Length header, so an oversized upload is refused before it is read."""
    try:
        return int(request.headers.get("content-length", "0"))
    except ValueError:
        return 0


def expire_photos(runtime: Path) -> None:
    """Only new uploads marked by this version, never unrelated files."""
    folder = photos_dir(runtime)
    for marker in folder.glob("*.expires"):
        if (
            marker.is_symlink()
            or len(marker.stem) != 32
            or any(c not in "0123456789abcdef" for c in marker.stem)
        ):
            continue
        try:
            if marker.stat().st_mtime < time.time() - 3600:
                for ext in (".jpg", ".json", ".expires"):
                    marker.with_suffix(ext).unlink(missing_ok=True)
        except OSError:
            log.warning("Photo expiry deferred")


def media_router(engine: Engine) -> APIRouter:
    router = APIRouter()
    settings = engine.settings
    inference = asyncio.Semaphore(1)
    limiter = RateLimiter(settings.runs_per_ip_per_minute * 2)

    @router.get("/vision")
    def vision_model() -> dict[str, Any]:
        card = model_card(settings.vision_model)
        return {"available": settings.vision_model.is_file(), "card": card}

    @router.post("/photos", status_code=201)
    async def upload_photo(request: Request, response: Response) -> dict[str, Any]:
        client = request.client.host if request.client else "unknown"
        if not limiter.allow(client):
            raise HTTPException(429, "Too many uploads. Wait a minute and try again.")
        content_type = request.headers.get("content-type", "").split(";")[0].strip()
        if content_type not in IMAGE_TYPES:
            raise HTTPException(415, "Send a JPEG, PNG or WebP image as the request body.")
        if _declared_length(request) > settings.max_media_bytes:
            raise HTTPException(413, "Image missing or too large.")
        body = await request.body()
        if not body or len(body) > settings.max_media_bytes:
            raise HTTPException(413, "Image missing or too large.")
        if inference.locked():
            raise HTTPException(503, "Image analysis busy.")
        async with inference:
            detector = await run_in_threadpool(get_detector, settings.vision_model)
            if detector is None:
                raise HTTPException(503, "Vision model unavailable.")
            try:
                image = await run_in_threadpool(load_image, body)
                result = await run_in_threadpool(detector.detect, body)
            except ValueError as exc:
                raise HTTPException(422, str(exc)) from exc

        photo_id = uuid.uuid4().hex
        folder = photos_dir(settings.runtime_dir)
        folder.mkdir(parents=True, exist_ok=True)
        # Re-encode: strips EXIF (location, device) and anything hidden after the image data.
        (folder / f"{photo_id}.expires").touch()
        image.save(folder / f"{photo_id}.jpg", "JPEG", quality=88)
        payload = {"id": photo_id, **result.model_dump(mode="json")}
        (folder / f"{photo_id}.json").write_text(json.dumps(payload), encoding="utf-8")
        grant(request, response, photo_id)
        return payload

    @router.delete("/photos/{photo_id}", status_code=204)
    def discard_photo(photo_id: str, response: Response) -> None:
        if len(photo_id) != 32 or any(x not in "0123456789abcdef" for x in photo_id):
            raise HTTPException(404, "Unknown photo.")
        for suffix in (".json", ".jpg", ".expires"):
            (photos_dir(settings.runtime_dir) / (photo_id + suffix)).unlink(missing_ok=True)
        response.delete_cookie("ax-" + photo_id, path="/api/v1")

    @router.post("/voice")
    async def voice_report(request: Request) -> dict[str, Any]:
        client = request.client.host if request.client else "unknown"
        if not limiter.allow(client):
            raise HTTPException(429, "Too many recordings. Wait a minute and try again.")
        content_type = request.headers.get("content-type", "").split(";")[0].strip().lower()
        mime = AUDIO_TYPES.get(content_type)
        if mime is None:
            raise HTTPException(415, "Send WAV, OGG, MP3, AAC or FLAC audio as the request body.")
        if _declared_length(request) > settings.max_media_bytes:
            raise HTTPException(413, "Recording missing or too long.")
        body = await request.body()
        if not body or len(body) > settings.max_media_bytes:
            raise HTTPException(413, "Recording missing or too long.")
        transport = engine.gemini
        if transport is None:
            raise HTTPException(503, "Voice reports need the language model, which is offline.")
        busy = False
        heard_nothing: dict[str, Any] | None = None
        # Strong models first: in tests the lite model returned empty transcripts for clear
        # speech, so an empty reply moves on to the next model before it is believed.
        for model in settings.llm_strong_models:
            try:
                raw = await run_in_threadpool(
                    transport.transcribe,
                    model=model,
                    audio=body,
                    mime=mime,
                    system=VOICE_SYSTEM,
                    schema=VOICE_SCHEMA,
                )
                data = json.loads(raw)
            except (TransportError, ValueError) as exc:
                busy = busy or getattr(exc, "code", None) == 429
                log.warning("voice transcription with %s failed: %s", model, type(exc).__name__)
                continue
            transcript = str(data.get("transcript", "")).strip()
            language = data.get("language")
            if language not in VOICE_LANGUAGES:
                language = "other"
            result = {"transcript": transcript, "language": language, "model": model}
            if transcript:
                return result
            heard_nothing = heard_nothing or result
        if heard_nothing is not None:
            return heard_nothing
        # The provider's own error text stays in the log; the caller gets a plain reason.
        if busy:
            raise HTTPException(429, "The language model is busy. Try again later.")
        raise HTTPException(502, "Transcription failed.")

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
