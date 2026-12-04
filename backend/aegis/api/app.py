"""FastAPI application: the API under /api/v1 and the built interface at /, one origin."""

from __future__ import annotations

from collections.abc import Awaitable, Callable
from pathlib import Path

from fastapi import APIRouter, FastAPI, Request, Response
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles

from aegis.config import Settings, get_settings
from aegis.twin.artifacts import MANIFEST_FILE, TwinManifest

API_PREFIX = "/api/v1"
CONTENT_SECURITY_POLICY = "; ".join(
    [
        "default-src 'self'",
        "script-src 'self'",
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
    "Permissions-Policy": "camera=(), geolocation=(), microphone=(self)",
}


def _health_router(settings: Settings) -> APIRouter:
    router = APIRouter()
    manifest_path = settings.data_dir / "twin" / settings.twin_id / MANIFEST_FILE
    manifest = TwinManifest.model_validate_json(manifest_path.read_text(encoding="utf-8"))

    @router.get("/health")
    def health() -> dict[str, object]:
        configured = settings.gemini_api_key is not None and not settings.llm_offline
        return {
            "status": "ok",
            "version": settings.version,
            "twin": {"id": manifest.twin_id, "built_at": manifest.built_at.isoformat()},
            "models": {
                "configured": configured,
                "mode": "live" if configured else "cached-only",
                "fast": settings.llm_fast_models,
                "strong": settings.llm_strong_models,
            },
        }

    return router


def _mount_interface(app: FastAPI, static_dir: Path) -> None:
    index = static_dir / "index.html"
    assets = static_dir / "assets"
    if assets.is_dir():
        app.mount("/assets", StaticFiles(directory=assets), name="assets")

    @app.get("/{path:path}", include_in_schema=False)
    def interface(path: str) -> Response:
        if path.startswith(API_PREFIX.lstrip("/")):
            return JSONResponse({"detail": "Not Found"}, status_code=404)
        candidate = (static_dir / path).resolve()
        if path and candidate.is_file() and candidate.is_relative_to(static_dir.resolve()):
            return FileResponse(candidate)
        return FileResponse(index)


def create_app(settings: Settings | None = None) -> FastAPI:
    settings = settings or get_settings()
    app = FastAPI(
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
        response = await call_next(request)
        for name, value in SECURITY_HEADERS.items():
            response.headers.setdefault(name, value)
        return response

    app.include_router(_health_router(settings), prefix=API_PREFIX)
    _mount_interface(app, settings.static_dir)
    return app
