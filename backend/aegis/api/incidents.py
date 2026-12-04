"""Incident endpoints: start a run, read its state and ledger, stream its events."""

from __future__ import annotations

import asyncio
import json
import time
from collections import defaultdict, deque
from collections.abc import AsyncIterator
from datetime import UTC, datetime
from pathlib import Path
from typing import Any, Literal

import yaml
from fastapi import APIRouter, HTTPException, Request
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field

from aegis.api.engine import Engine
from aegis.state.incident import Channel, Lang, Report

FINAL_EVENTS = {"run.finished", "run.failed"}
POLL_S = 0.4
KEEPALIVE_S = 15.0
STREAM_LIMIT_S = 600.0


class ReportIn(BaseModel):
    text: str = Field(min_length=1, max_length=4000)
    lang: Lang = "ar"
    channel: Channel = "call"
    lat: float | None = Field(default=None, ge=-90, le=90)
    lon: float | None = Field(default=None, ge=-180, le=180)
    received_at: datetime | None = None


class IncidentIn(BaseModel):
    reports: list[ReportIn] = Field(min_length=1)
    mode: Literal["live", "replay"] = "live"
    reference_time: datetime | None = None


class RateLimiter:
    """Sliding one-minute window per client address."""

    def __init__(self, per_minute: int) -> None:
        self.per_minute = per_minute
        self._hits: dict[str, deque[float]] = defaultdict(deque)

    def allow(self, client: str) -> bool:
        now = time.monotonic()
        hits = self._hits[client]
        while hits and now - hits[0] > 60:
            hits.popleft()
        if len(hits) >= self.per_minute:
            return False
        hits.append(now)
        return True


def _sse(seq: int, type_: str, payload: dict[str, Any]) -> str:
    return f"id: {seq}\nevent: {type_}\ndata: {json.dumps(payload, ensure_ascii=False)}\n\n"


def incidents_router(engine: Engine) -> APIRouter:
    router = APIRouter()
    limiter = RateLimiter(engine.settings.runs_per_ip_per_minute)
    incidents_dir = engine.settings.data_dir / "incidents"

    @router.post("/incidents", status_code=202)
    def create_incident(body: IncidentIn, request: Request) -> dict[str, str]:
        client = request.client.host if request.client else "unknown"
        if not limiter.allow(client):
            raise HTTPException(429, "Too many new runs. Wait a minute and try again.")
        if len(body.reports) > engine.settings.max_reports_per_run:
            raise HTTPException(422, f"At most {engine.settings.max_reports_per_run} reports.")
        if body.mode == "replay" and body.reference_time is None:
            raise HTTPException(422, "Replay needs reference_time.")
        now = datetime.now(UTC)
        reports = [
            Report(
                text=r.text,
                lang=r.lang,
                channel=r.channel,
                lat=r.lat,
                lon=r.lon,
                received_at=r.received_at or body.reference_time or now,
            )
            for r in body.reports
        ]
        run_id = engine.submit(reports, mode=body.mode, reference_time=body.reference_time)
        return {"id": run_id, "events": f"/api/v1/incidents/{run_id}/events"}

    @router.get("/incidents/{run_id}")
    def get_incident(run_id: str) -> dict[str, Any]:
        run = engine.store.run(run_id)
        if run is None:
            raise HTTPException(404, "Run not found.")
        return run

    @router.get("/incidents/{run_id}/ledger")
    def get_ledger(run_id: str) -> list[dict[str, Any]]:
        if engine.store.run(run_id) is None:
            raise HTTPException(404, "Run not found.")
        return [e.model_dump(mode="json") for e in engine.store.ledger_entries(run_id)]

    @router.get("/incidents/{run_id}/events")
    async def stream_events(run_id: str, request: Request) -> StreamingResponse:
        if engine.store.run(run_id) is None:
            raise HTTPException(404, "Run not found.")
        header = request.headers.get("last-event-id", "0")
        start = int(header) if header.isdigit() else 0

        async def generate() -> AsyncIterator[str]:
            seq = start
            began = last_sent = time.monotonic()
            yield "retry: 2000\n\n"
            while time.monotonic() - began < STREAM_LIMIT_S:
                if await request.is_disconnected():
                    return
                events = await asyncio.to_thread(engine.store.events_since, run_id, seq)
                for event in events:
                    seq = event.seq
                    yield _sse(event.seq, event.type, event.payload)
                    last_sent = time.monotonic()
                    if event.type in FINAL_EVENTS:
                        return
                if time.monotonic() - last_sent > KEEPALIVE_S:
                    yield ": keep-alive\n\n"
                    last_sent = time.monotonic()
                await asyncio.sleep(POLL_S)

        return StreamingResponse(
            generate(),
            media_type="text/event-stream",
            headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"},
        )

    @router.get("/reference-incidents")
    def list_reference_incidents() -> list[dict[str, Any]]:
        out = []
        for path in sorted(incidents_dir.glob("*.yaml")):
            data = _load_yaml(path)
            out.append(
                {
                    "id": data["id"],
                    "title": data["title"],
                    "date": str(data["date"]),
                    "class": data["class"],
                    "location": {
                        "lat": data["location"]["lat"],
                        "lon": data["location"]["lon"],
                        "description": data["location"].get("description"),
                    },
                }
            )
        return out

    @router.get("/reference-incidents/{incident_id}")
    def get_reference_incident(incident_id: str) -> dict[str, Any]:
        path = incidents_dir / f"{incident_id}.yaml"
        if not incident_id.replace("-", "").isalnum() or not path.is_file():
            raise HTTPException(404, "Reference incident not found.")
        return _load_yaml(path)

    return router


def _load_yaml(path: Path) -> dict[str, Any]:
    data = yaml.safe_load(path.read_text(encoding="utf-8"))
    assert isinstance(data, dict)
    return data
