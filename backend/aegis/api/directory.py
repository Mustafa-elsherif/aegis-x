"""Private lookup against installed OSM snapshots. Never query a tile or geocoding service."""

from datetime import datetime
from typing import Any, Literal

from fastapi import APIRouter, HTTPException, Request
from pydantic import BaseModel, ConfigDict, Field

from aegis.api.city import haversine_m
from aegis.api.engine import Engine
from aegis.api.incidents import RateLimiter
from aegis.twin.network import Snap
from aegis.twin.query import Twin


class Coverage(BaseModel):
    id: str
    built: datetime
    counts: dict[str, int]


class Availability(BaseModel):
    loading: bool
    partial: bool
    vision_installed: bool
    provider_configured: bool
    snapshots: list[Coverage]
    dispatch: Literal[False] = False


class Origin(BaseModel):
    model_config = ConfigDict(extra="forbid", allow_inf_nan=False)
    lat: float = Field(ge=-90, le=90)
    lon: float = Field(ge=-180, le=180)
    category: Literal["hospital", "fire_station", "ambulance_station", "police"]
    network: bool = False


def nearby(twin: Twin, origin: Origin) -> list[dict[str, Any]]:
    entries: dict[str, dict[str, Any]] = {}
    for f in twin.facilities:
        if f.kind != origin.category or not (-90 <= f.lat <= 90 and -180 <= f.lon <= 180):
            continue
        metres = haversine_m(origin.lat, origin.lon, f.lat, f.lon)
        entries[f.fac_id] = {
            "id": f.fac_id,
            "lat": f.lat,
            "lon": f.lon,
            "name": f.name_en or f.name,
            "ar": f.name_ar or f.name,
            "distance": round(metres, 1),
            "road": None,
        }
    rows = sorted(entries.values(), key=lambda x: (x["distance"], x["id"]))[:5]
    if origin.network:
        network = twin.network
        end = network.snap(origin.lat, origin.lon, max_snap_m=250)
        for row in rows:
            start = network.snap(row["lat"], row["lon"], max_snap_m=250)
            if isinstance(start, Snap) and isinstance(end, Snap):
                route = network.route(start.node_id, end.node_id)
                if route and route.length_m > 0:
                    row["road"] = round(route.length_m)
    return rows


def directory_router(engine: Engine) -> APIRouter:
    router = APIRouter()
    limiter = RateLimiter(30)

    @router.get("/capabilities")
    def capabilities() -> Availability:
        """Aggregate coverage without access to incidents, media, or a device point."""
        status = engine.twin_status
        snapshots = []
        for twin in engine.installed():
            manifest = twin.network.manifest
            counts = {
                kind: len(
                    {
                        f.fac_id
                        for f in twin.facilities
                        if f.kind == kind and -90 <= f.lat <= 90 and -180 <= f.lon <= 180
                    }
                )
                for kind in ("hospital", "fire_station", "ambulance_station", "police")
            }
            snapshots.append(Coverage(id=manifest.twin_id, built=manifest.built_at, counts=counts))
        settings = engine.settings
        return Availability(
            loading=status == "loading",
            partial=status not in ("loading", "ready"),
            provider_configured=engine.gemini is not None,
            vision_installed=settings.vision_model.is_file(),
            snapshots=snapshots,
        )

    @router.post("/directory")
    def directory(body: Origin, request: Request) -> dict[str, Any]:
        if not limiter.allow(request.client.host if request.client else "unknown"):
            raise HTTPException(429, "Wait before another lookup.")
        if not engine.twin_status.startswith("ready"):
            raise HTTPException(503, "Directory loading.")
        twin = engine.covering_twin(body.lat, body.lon)
        if twin is None:
            return {"source": None, "rows": []}
        return {
            "source": "OpenStreetMap",
            "built": twin.network.manifest.built_at,
            "rows": nearby(twin, body),
        }

    return router
