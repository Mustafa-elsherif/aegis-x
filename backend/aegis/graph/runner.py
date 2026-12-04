"""Runs one incident through the graph and returns a JSON-ready summary."""

from __future__ import annotations

from typing import Any

from aegis.agents.context import RunContext
from aegis.agents.medical import Capability
from aegis.graph.build import GraphState, build_graph
from aegis.state.incident import Report


def _json(value: Any) -> Any:
    if hasattr(value, "model_dump"):
        return value.model_dump(mode="json")
    if isinstance(value, list):
        return [_json(v) for v in value]
    return value


def execute(
    ctx: RunContext, reports: list[Report], capabilities: dict[str, Capability]
) -> dict[str, Any]:
    report_ids = [
        ctx.ledger.append("report", producer="api", payload=r.model_dump(mode="json")).id
        for r in reports
    ]
    graph = build_graph(ctx, capabilities)
    initial: GraphState = {
        "reports": reports,
        "report_ids": report_ids,
        "verdicts": [],
        "unresolved": [],
    }
    final = graph.invoke(initial)
    return {k: _json(v) for k, v in final.items() if k not in ("reports",)}
