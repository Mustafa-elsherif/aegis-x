"""Incident endpoints: start a run, read its state and ledger, stream its events."""

from __future__ import annotations

import asyncio
import json
import threading
import time
from collections import defaultdict, deque
from collections.abc import AsyncIterator
from datetime import UTC, datetime
from pathlib import Path
from typing import Any, Literal

import yaml
from fastapi import APIRouter, HTTPException, Query, Request, Response
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field

from aegis.agents.counterfactual import sensitivity
from aegis.api.chat import run_chat
from aegis.api.engine import Engine
from aegis.api.iap_pdf import generate_iap_pdf
from aegis.api.iap_text import normalise_lang
from aegis.api.ownership import grant, owns
from aegis.state.incident import Channel, CounterfactualPlan, Lang, Report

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
    photo_id: str | None = Field(default=None, pattern=r"^[0-9a-f]{32}$")


class DecisionIn(BaseModel):
    decision: Literal["approve", "edit", "reject"]
    note: str = Field(default="", max_length=160)
    revision: int = Field(default=0, ge=0)


class DecisionEntry(DecisionIn):
    ledger_id: str
    timestamp: datetime


class IncidentIn(BaseModel):
    reports: list[ReportIn] = Field(min_length=1)
    mode: Literal["live", "replay"] = "live"
    reference_time: datetime | None = None


class ChatMessageIn(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(max_length=4000)


class ChatIn(BaseModel):
    messages: list[ChatMessageIn] = Field(default_factory=list, max_length=50)
    lang: str = Field(default="ar", max_length=8)


class RateLimiter:
    """Sliding one-minute window per client address."""

    def __init__(self, per_minute: int) -> None:
        self.per_minute = per_minute
        self._lock = threading.Lock()
        self._hits: dict[str, deque[float]] = defaultdict(deque)

    def allow(self, client: str) -> bool:
        with self._lock:
            return self._admit(client)

    def _admit(self, client: str) -> bool:
        now = time.monotonic()
        if len(self._hits) >= 4096 and client not in self._hits:
            self._hits = defaultdict(
                deque, {ip: q for ip, q in self._hits.items() if q and now - q[-1] < 60}
            )
            if len(self._hits) >= 4096:
                return False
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
    chat_limit = RateLimiter(12)
    incidents_dir = engine.settings.data_dir / "incidents"

    @router.post("/incidents", status_code=202)
    def create_incident(body: IncidentIn, request: Request, response: Response) -> dict[str, str]:
        client = request.client.host if request.client else "unknown"
        if not limiter.allow(client):
            raise HTTPException(429, "Too many new runs. Wait a minute and try again.")
        if len(body.reports) > engine.settings.max_reports_per_run:
            raise HTTPException(422, f"At most {engine.settings.max_reports_per_run} reports.")
        if body.mode == "replay" and body.reference_time is None:
            raise HTTPException(422, "Replay needs reference_time.")
        if any(r.photo_id and not owns(request, r.photo_id) for r in body.reports):
            raise HTTPException(404, "No such photo.")
        now = datetime.now(UTC)
        reports = [
            Report(
                text=r.text,
                lang=r.lang,
                channel=r.channel,
                lat=r.lat,
                lon=r.lon,
                photo_id=r.photo_id,
                received_at=r.received_at or body.reference_time or now,
            )
            for r in body.reports
        ]
        try:
            run_id = engine.submit(reports, mode=body.mode, reference_time=body.reference_time)
        except OverflowError as exc:
            raise HTTPException(503, "Analysis busy.") from exc
        grant(request, response, run_id)
        return {"id": run_id, "events": f"/api/v1/incidents/{run_id}/events"}

    @router.delete("/incidents/{run_id}", status_code=204)
    def discard(run_id: str, response: Response) -> None:
        if not engine.store.discard(run_id):
            raise HTTPException(409, "Wait for the run to finish.")
        response.delete_cookie("ax-" + run_id, path="/api/v1")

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
        start = int(header) if len(header) < 18 and header.isascii() and header.isdigit() else 0

        async def generate() -> AsyncIterator[str]:
            seq = start
            began = last_sent = time.monotonic()
            yield "retry: 2000\n\n"
            while time.monotonic() - began < STREAM_LIMIT_S:
                if await request.is_disconnected():
                    return
                events = await asyncio.to_thread(engine.store.events_since, run_id, seq)
                if not events:
                    state = await asyncio.to_thread(engine.store.run, run_id)
                    if not state:
                        return
                    if state["status"] != "running":
                        yield _sse(
                            seq + 1,
                            "run.failed" if state["status"] == "failed" else "run.finished",
                            {"status": state["status"]},
                        )
                        return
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

    @router.get("/incidents/{run_id}/decision")
    def current_decision(run_id: str) -> dict[str, Any]:
        if engine.store.run(run_id) is None:
            raise HTTPException(404, "Run not found.")
        records = engine.store.reviews(run_id, 1)
        return records[0] if records else {"revision": 0}

    @router.get("/incidents/{run_id}/decisions")
    def history(run_id: str, limit: int = Query(20, ge=1, le=50)) -> list[DecisionEntry]:
        if engine.store.run(run_id) is None:
            raise HTTPException(404, "Run not found.")
        return [DecisionEntry.model_validate(row) for row in engine.store.reviews(run_id, limit)]

    @router.post("/incidents/{run_id}/decision")
    def record_decision(run_id: str, body: DecisionIn) -> dict[str, Any]:
        run = engine.store.run(run_id)
        if not run or run["status"] != "done":
            raise HTTPException(409, "No complete plan.")
        scenarios = (run.get("state") or {}).get("counterfactual_plans", [])
        if body.note not in {"plan:" + s["intervention"] for s in scenarios}:
            raise HTTPException(422, "Select a computed scenario.")
        saved = engine.store.review(run_id, body.decision, body.note, body.revision)
        if saved is None:
            raise HTTPException(409, "Review changed. Read the current revision.")
        return saved

    @router.get("/incidents/{run_id}/what-if")
    def get_what_if(run_id: str) -> dict[str, Any]:
        run = engine.store.run(run_id)
        if run is None:
            raise HTTPException(404, "Run not found.")
        state = run.get("state") or {}
        scenarios = state.get("counterfactual_plans", [])
        baseline = None
        for s in scenarios:
            if s.get("intervention") == "baseline":
                baseline = s
                break
        if baseline is None and scenarios:
            baseline = scenarios[0]
        return {
            "baseline": baseline,
            "scenarios": scenarios,
            "stress": sensitivity([CounterfactualPlan.model_validate(p) for p in scenarios]),
        }

    @router.get("/incidents/{run_id}/iap.pdf")
    async def get_iap_pdf(
        run_id: str,
        lang: str = Query("ar", max_length=8, pattern=r"^[A-Za-z]{2}(-[A-Za-z]{2,3})?$"),
    ) -> StreamingResponse:
        run = engine.store.run(run_id)
        if run is None:
            raise HTTPException(404, "Run not found.")
        iap = run.get("state", {}).get("iap")
        if not iap:
            raise HTTPException(404, "IAP not generated yet.")
        code = normalise_lang(lang)
        pdf_bytes = await asyncio.to_thread(generate_iap_pdf, iap, run, code)
        return StreamingResponse(
            iter([pdf_bytes]),
            media_type="application/pdf",
            headers={"Content-Disposition": f'inline; filename="iap-{run_id}-{code}.pdf"'},
        )

    @router.post("/incidents/{run_id}/chat")
    async def chat(run_id: str, body: ChatIn, request: Request) -> dict[str, Any]:
        if not chat_limit.allow(request.client.host if request.client else "unknown"):
            raise HTTPException(429, "Wait before another question.")
        run = engine.store.run(run_id)
        if run is None:
            raise HTTPException(404, "Run not found.")
        messages = [m.model_dump() for m in body.messages[-12:]]
        return await asyncio.to_thread(run_chat, run, messages, body.lang, engine.llm)

    @router.get("/incidents/{run_id}/trace")
    def get_trace(run_id: str) -> dict[str, Any]:
        run = engine.store.run(run_id)
        if run is None:
            raise HTTPException(404, "Run not found.")
        return build_trace(run_id, engine)

    return router


def _load_yaml(path: Path) -> dict[str, Any]:
    data = yaml.safe_load(path.read_text(encoding="utf-8"))
    assert isinstance(data, dict)
    return data


def build_trace(run_id: str, engine: Engine) -> dict[str, Any]:
    """Build agent trace from ledger entries and events."""
    # Get ledger entries
    ledger_entries_raw = engine.store.ledger_entries(run_id)
    ledger_entries = []
    for e in ledger_entries_raw:
        ledger_entries.append(
            {
                "id": e.id,
                "type": e.kind,
                "producer": e.producer,
                "timestamp": e.at.isoformat(),
                "payload": e.payload,
            }
        )

    # Get events (for node.started, node.finished, etc.)
    events = engine.store.events_since(run_id, 0)

    # Group by node: node.started and node.finished events give each agent's window.
    node_map: dict[str, dict[str, Any]] = {}
    for event in events:
        if event.type not in ("node.started", "node.finished") or "node" not in event.payload:
            continue
        name = str(event.payload["node"])
        ts = event.at.timestamp()
        node = node_map.setdefault(
            name,
            {
                "name": name,
                "start": ts,
                "end": ts,
                "status": "unknown",
                "event_ids": [],
                "ledger_ids": [],
                "verdicts": [],
            },
        )
        node["event_ids"].append(event.seq)
        node["start"] = min(node["start"], ts)
        node["end"] = max(node["end"], ts)
        node["status"] = "running" if event.type == "node.started" else "done"

    # Ledger entries each agent produced, and the guardian verdicts on its gate.
    for e in ledger_entries_raw:
        if e.producer in node_map:
            node_map[e.producer]["ledger_ids"].append(e.id)
        if e.kind == "verdict" and e.payload.get("gate") in node_map:
            verdict = dict(e.payload)
            verdict.setdefault("reasons", [])
            node_map[str(e.payload["gate"])]["verdicts"].append(verdict)

    nodes = sorted(node_map.values(), key=lambda n: n["start"])

    return {"nodes": nodes, "ledger_entries": ledger_entries}
