"""FastAPI application: the API under /api/v1 and the built interface at /, one origin."""

from __future__ import annotations

import asyncio
import json
from collections.abc import AsyncIterator, Awaitable, Callable
from contextlib import asynccontextmanager
from datetime import UTC, datetime
from pathlib import Path
from typing import Any

from fastapi import APIRouter, FastAPI, HTTPException, Request, Response
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field
from starlette.middleware.gzip import GZipMiddleware

from aegis.api.city import CityProfile, city_profile, uncovered
from aegis.api.directory import directory_router
from aegis.api.engine import Engine
from aegis.api.incidents import incidents_router
from aegis.api.media import MEDIA_PATHS, expire_photos, media_router
from aegis.api.ownership import owns
from aegis.api.partners import Capability
from aegis.api.practice import practice_router
from aegis.api.reviews import review_router
from aegis.api.streets import StreetMap, StreetRequest, streets_around
from aegis.config import Settings, get_settings
from aegis.twin.artifacts import MANIFEST_FILE, TwinManifest

API_PREFIX = "/api/v1"
EVALUATION_FILE = Path(__file__).resolve().parents[2] / "evaluation_results.json"
CONTENT_SECURITY_POLICY = "; ".join(
    [
        "default-src 'self'",
        "script-src 'self' 'wasm-unsafe-eval'",
        "style-src 'self' 'unsafe-inline'",
        "img-src 'self' data: blob: https://tiles.openfreemap.org",
        "font-src 'self'",
        "connect-src 'self' https://tiles.openfreemap.org",
        "worker-src 'self' blob:",
        "media-src 'self' blob:",
        "frame-ancestors 'none'",
        "base-uri 'self'",
        "form-action 'self'",
    ]
)
SECURITY_HEADERS = {
    "Content-Security-Policy": CONTENT_SECURITY_POLICY,
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "X-Frame-Options": "DENY",
    "Permissions-Policy": "camera=(self), geolocation=(self), microphone=(self)",
}


class CityPoint(BaseModel):
    lat: float = Field(ge=-90, le=90)
    lon: float = Field(ge=-180, le=180)


def _health_router(settings: Settings, engine: Engine) -> APIRouter:
    router = APIRouter()
    manifest_path = settings.data_dir / "twin" / settings.twin_id / MANIFEST_FILE
    manifest = TwinManifest.model_validate_json(manifest_path.read_text(encoding="utf-8"))

    @router.get("/partners")
    def partners() -> Capability:
        return Capability()

    @router.get("/health")
    def health() -> dict[str, object]:
        configured = engine.gemini is not None
        return {
            "status": "ok",
            "version": settings.version,
            "twin": {
                "id": manifest.twin_id,
                "built_at": manifest.built_at.isoformat(),
                "status": engine.twin_status,
            },
            "models": {
                "configured": configured,
                "mode": "live" if configured else "cached-only",
                "fast": settings.llm_fast_models,
                "strong": settings.llm_strong_models,
            },
        }

    @router.get("/evaluation")
    def evaluation() -> dict[str, Any]:
        """The latest offline run of scripts/run_evaluation.py over the reference incidents."""
        if not EVALUATION_FILE.is_file():
            raise HTTPException(status_code=404, detail="No evaluation has been run yet.")
        data: dict[str, Any] = json.loads(EVALUATION_FILE.read_text(encoding="utf-8"))
        return data

    @router.get("/city")
    def city(lat: float, lon: float) -> CityProfile:
        """Legacy read. Outside installed coverage return an explicit gap."""
        try:
            twin = engine.covering_twin(lat, lon)
        except ValueError as exc:
            raise HTTPException(status_code=422, detail=str(exc)) from exc
        if twin is None:
            return uncovered(lat, lon)
        return city_profile(twin, engine.capabilities, lat, lon)

    @router.post("/city")
    def local_city(point: CityPoint) -> CityProfile:
        return city(point.lat, point.lon)

    @router.post("/streets")
    def streets(request: StreetRequest) -> StreetMap:
        """Street lines from the installed twin. Outside coverage the list is empty."""
        try:
            twin = engine.covering_twin(request.lat, request.lon)
        except ValueError as exc:
            raise HTTPException(status_code=422, detail=str(exc)) from exc
        return streets_around(twin, request)

    return router


def _mount_interface(app: FastAPI, static_dir: Path) -> None:
    index = static_dir / "index.html"
    assets = static_dir / "assets"
    if assets.is_dir():
        # Compress only public bundles. Keep private data and event streams out of this path.
        bundles = GZipMiddleware(StaticFiles(directory=assets), minimum_size=1024, compresslevel=5)
        app.mount("/assets", bundles, name="assets")

    @app.get("/{path:path}", include_in_schema=False)
    def interface(path: str) -> Response:
        if path.startswith(API_PREFIX.lstrip("/")):
            return JSONResponse({"detail": "Not Found"}, status_code=404)
        candidate = (static_dir / path).resolve()
        if path and candidate.is_file() and candidate.is_relative_to(static_dir.resolve()):
            return FileResponse(candidate)
        return FileResponse(index)


def create_app(settings: Settings | None = None, engine: Engine | None = None) -> FastAPI:
    settings = settings or get_settings()
    engine = engine or Engine(settings)

    @asynccontextmanager
    async def lifespan(_app: FastAPI) -> AsyncIterator[None]:
        engine.start()

        async def expire() -> None:
            while True:
                await asyncio.to_thread(engine.store.expire, datetime.now(UTC))
                await asyncio.to_thread(expire_photos, settings.runtime_dir)
                await asyncio.sleep(300)

        cleanup = asyncio.create_task(expire())
        try:
            yield
        finally:
            cleanup.cancel()
            engine.executor.shutdown(wait=False, cancel_futures=True)

    app = FastAPI(
        lifespan=lifespan,
        title="AEGIS X",
        version=settings.version,
        docs_url=f"{API_PREFIX}/docs",
        openapi_url=f"{API_PREFIX}/openapi.json",
        redoc_url=None,
    )

    @app.middleware("http")
    async def security_headers(
        request: Request, call_next: Callable[[Request], Awaitable[Response]]
    ) -> Response:
        parts = request.url.path.split("/")
        if (
            parts[1:3] == ["api", "v1"]
            and len(parts) > 4
            and parts[3] in {"incidents", "photos"}
            and not owns(request, parts[4])
        ):
            return JSONResponse(
                {"detail": "Not Found"},
                status_code=404,
                headers={"Cache-Control": "no-store", **SECURITY_HEADERS},
            )
        if request.method != "GET" and request.headers.get("sec-fetch-site") == "cross-site":
            return JSONResponse({"detail": "Forbidden"}, status_code=403, headers=SECURITY_HEADERS)
        length = request.headers.get("content-length")
        limit = (
            settings.max_media_bytes if request.url.path in MEDIA_PATHS else settings.max_body_bytes
        )
        if request.method in {"PUT", "POST", "PATCH"} and length is None:
            return JSONResponse(
                {"detail": "Length required."}, status_code=411, headers=SECURITY_HEADERS
            )
        if length and (
            len(length) > 12 or not length.isascii() or not length.isdigit() or int(length) > limit
        ):
            response: Response = JSONResponse({"detail": "Request too large."}, status_code=413)
        else:
            response = await call_next(request)
        if request.url.path.startswith(API_PREFIX):
            response.headers["Cache-Control"] = "private, no-store"
        elif request.url.path.startswith("/assets/") and response.status_code == 200:
            response.headers["Cache-Control"] = "public, max-age=31536000, immutable"
        elif request.url.path in {"/", "/index.html", "/help-worker.js", "/help.html"}:
            response.headers["Cache-Control"] = "no-cache"
        for name, value in SECURITY_HEADERS.items():
            response.headers.setdefault(name, value)
        return response

    app.state.engine = engine
    app.include_router(_health_router(settings, engine), prefix=API_PREFIX)
    app.include_router(incidents_router(engine), prefix=API_PREFIX)
    app.include_router(directory_router(engine), prefix=API_PREFIX)
    app.include_router(review_router(), prefix=API_PREFIX)
    app.include_router(practice_router(engine), prefix=API_PREFIX)
    app.include_router(media_router(engine), prefix=API_PREFIX)
    _mount_interface(app, settings.static_dir)
    return app
