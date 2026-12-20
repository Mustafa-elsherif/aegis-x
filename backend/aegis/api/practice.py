"""Isolated exercises. No incident IDs, submitted prose, uploads, network or live caches."""

from __future__ import annotations

import itertools
import threading
import uuid
from datetime import UTC, datetime
from typing import Any, Literal

import httpx
import networkx as nx
from fastapi import APIRouter, HTTPException, Request
from pydantic import BaseModel, ConfigDict, Field

from aegis.agents.context import RunContext
from aegis.api.engine import Engine
from aegis.api.incidents import RateLimiter, _load_yaml
from aegis.graph.runner import execute
from aegis.ledger.ledger import Ledger
from aegis.llm.cache import ResponseCache
from aegis.llm.client import LlmClient
from aegis.state.incident import Report
from aegis.tools.vision import VisionResult, get_detector

EDGES = (
    ("A", "W", 600),
    ("W", "E", 300),
    ("W", "S", 600),
    ("S", "T", 520),
    ("T", "E", 680),
    ("B", "T", 1100),
    ("B", "E", 1300),
)
Entrance = Literal["E", "W", "?"]
Crossing = Literal["open", "closed", "?"]


class Exercise(BaseModel):
    model_config = ConfigDict(extra="forbid")
    revision: int = Field(ge=0, le=1_000_000)
    entrance: Entrance = "?"
    second: Entrance = "?"
    crossing: Crossing = "?"
    observation: Literal["smoke", "fire", "injury", "other", "?"] = "?"
    alternative: Crossing | None = None
    blocked: Literal["AW", "WS", "ST", "TE", "BT", "BE"] | None = None


class PathResult(BaseModel):
    metres: int | None
    nodes: list[str]


class Scenario(BaseModel):
    entrance: Entrance
    crossing: Crossing
    paths: dict[str, PathResult]
    first: list[str]


def rank(
    graph: nx.Graph, bases: tuple[str, ...], target: str
) -> tuple[dict[str, PathResult], list[str]]:
    """Respect edge direction. Nodes at different levels must have distinct IDs."""
    paths: dict[str, PathResult] = {}
    for base in sorted(bases):
        try:
            metres, nodes = nx.single_source_dijkstra(graph, base, target, weight="metres")
            paths[base] = PathResult(metres=metres, nodes=nodes)
        except (nx.NetworkXNoPath, nx.NodeNotFound):
            paths[base] = PathResult(metres=None, nodes=[])
    best = min((p.metres for p in paths.values() if p.metres is not None), default=None)
    return paths, [b for b, p in paths.items() if best is not None and p.metres == best]


class Outcome(BaseModel):
    scenarios: list[Scenario]
    stable: str | None
    question: Literal["entrance", "crossing"] | None
    separated: dict[str, int]


def solve(entrance: Entrance, crossing: Crossing, blocked: str | None = None) -> Outcome:
    rows: list[Scenario] = []
    entrances: list[Entrance] = ["E", "W"] if entrance == "?" else [entrance]
    crossings: list[Crossing] = ["open", "closed"] if crossing == "?" else [crossing]
    for end, road in itertools.product(entrances, crossings):
        graph = nx.Graph()
        graph.add_weighted_edges_from(EDGES, weight="metres")
        if road == "closed":
            graph.remove_edge("W", "E")
        if blocked:
            graph.remove_edge(*blocked)
        paths, first = rank(graph, ("A", "B"), end)
        rows.append(Scenario(entrance=end, crossing=road, paths=paths, first=first))
    # Count pairs with different rankings that an answer would separate.
    # A tie goes to the directly observable entrance, never a request to investigate.
    pairs = [(a, b) for a, b in itertools.combinations(rows, 2) if a.first != b.first]
    scores = {
        key: sum(getattr(a, key) != getattr(b, key) for a, b in pairs)
        for key in ("entrance", "crossing")
    }
    unique = rows[0].first
    return Outcome(
        scenarios=rows,
        stable=unique[0] if not pairs and len(unique) == 1 else None,
        question=None
        if not pairs
        else "entrance"
        if scores["entrance"] >= scores["crossing"]
        else "crossing",
        separated=scores,
    )


def review(body: Exercise) -> dict[str, Any]:
    ledger = Ledger(uuid.uuid4().hex)
    dispute = body.entrance != "?" and body.second != "?" and body.entrance != body.second
    target: Entrance = "?" if dispute else body.entrance if body.entrance != "?" else body.second
    source_ids = [
        ledger.append(
            "report", producer=producer, payload={"entrance": value, "revision": body.revision}
        ).id
        for producer, value in [("witness-1", body.entrance), ("witness-2", body.second)]
        if value != "?"
    ]
    source_ids.append(
        ledger.append(
            "fact", producer="exercise", payload={"crossing": body.crossing}, version="bridge-1"
        ).id
    )
    base = solve(target, body.crossing)
    alternative = solve(target, body.alternative, body.blocked) if body.alternative else None
    ledger.append(
        "tool",
        producer="dijkstra",
        payload={"depends_on": source_ids, "stable": base.stable, "revision": body.revision},
        version="bridge-1",
    )
    if alternative:
        ledger.append(
            "tool",
            producer="what-if",
            payload={
                "depends_on": source_ids,
                "revision": body.revision,
                "crossing": body.alternative,
                "blocked": body.blocked,
                "stable": alternative.stable,
            },
            version="bridge-1",
        )
    return {
        "revision": body.revision,
        "kind": "synthetic",
        "dispute": dispute,
        "target": target,
        "baseline": base,
        "alternative": alternative,
        "ledger": ledger.entries(),
        "edges": EDGES,
    }


def trace(engine: Engine, report: Report, *, historical: bool) -> dict[str, Any]:
    """Run the actual graph in memory. A bridge label isn't a real GIS point."""
    run_id = uuid.uuid4().hex
    ledger = Ledger(run_id)
    nodes: list[dict[str, Any]] = []

    def event(kind: str, payload: dict[str, Any]) -> None:
        if kind == "node.finished":
            nodes.append({"name": payload["node"], "seconds": payload["seconds"]})

    settings = engine.settings
    empty = settings.runtime_dir / "practice-empty"
    llm = LlmClient(
        transport=None,
        offline=True,
        cache=ResponseCache(
            recorded_dir=settings.data_dir / "llm_cache" if historical else empty, runtime_dir=empty
        ),
        tiers={"fast": settings.llm_fast_models, "strong": settings.llm_strong_models},
    )
    twin = (
        engine.twin_for_location(report.lat, report.lon)
        if report.lat is not None and report.lon is not None
        else engine.twin()
    )
    with httpx.Client(transport=httpx.MockTransport(lambda _: httpx.Response(503))) as http:
        ctx = RunContext(run_id, "replay", report.received_at, ledger, llm, twin, http, event)
        result = execute(ctx, [report], engine.capabilities)
    return {
        "kind": "historical" if historical else "synthetic",
        "nodes": nodes,
        "verdicts": result["verdicts"],
        "ledger": [
            {"id": e.id, "producer": e.producer, "kind": e.kind, "at": e.at}
            for e in ledger.entries()
        ],
    }


def practice_router(engine: Engine) -> APIRouter:
    router = APIRouter(prefix="/practice")
    limit = RateLimiter(30)
    comparisons = RateLimiter(100)
    slot = threading.BoundedSemaphore(1)

    def guard(request: Request) -> None:
        if not limit.allow(request.client.host if request.client else "unknown"):
            raise HTTPException(429, "Please wait before another exercise.")
        if not slot.acquire(blocking=False):
            raise HTTPException(503, "Exercise busy.")

    @router.post("/review")
    def compare(body: Exercise, request: Request) -> dict[str, Any]:
        if not comparisons.allow(request.client.host if request.client else "unknown"):
            raise HTTPException(429, "Wait before comparing again.")
        return review(body)

    @router.post("/trace")
    def inspect(body: Exercise, request: Request) -> dict[str, Any]:
        guard(request)
        try:
            report = Report(
                text=f"Exercise observation: {body.observation}. Entrance: {body.entrance}. "
                f"Second account: {body.second}.",
                lang="en",
                received_at=datetime.now(UTC),
            )
            return trace(engine, report, historical=False)
        finally:
            slot.release()

    @router.post("/history/{case}")
    def history(case: str, request: Request) -> dict[str, Any]:
        path = engine.settings.data_dir / "incidents" / f"{case}.yaml"
        if not case.replace("-", "").isalnum() or not path.is_file():
            raise HTTPException(404, "Unknown case.")
        guard(request)
        try:
            data = _load_yaml(path)
            first = data["timeline"][data.get("first_report", 0)]
            report = Report(
                text=first["fact"]["en"],
                lang="en",
                lat=data["location"]["lat"],
                lon=data["location"]["lon"],
                received_at=datetime.fromisoformat(str(data["date"])).replace(tzinfo=UTC),
            )
            return trace(engine, report, historical=True)
        finally:
            slot.release()

    @router.post("/sample")
    def sample(request: Request) -> VisionResult:
        guard(request)
        try:
            path = engine.settings.static_dir / "samples" / "fire-sample.jpg"
            detector = get_detector(engine.settings.vision_model)
            if detector is None or not path.is_file():
                raise HTTPException(503, "Sample unavailable.")
            return detector.detect(path.read_bytes())
        finally:
            slot.release()

    return router
