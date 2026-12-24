from collections.abc import Callable
from datetime import UTC, datetime
from typing import Any

from aegis.agents.context import RunContext
from aegis.graph.runner import execute
from aegis.state.incident import Report

WHEN = datetime(2026, 11, 25, 16, 10, tzinfo=UTC)


def collect(ctx: RunContext) -> list[tuple[str, dict[str, Any]]]:
    events: list[tuple[str, dict[str, Any]]] = []
    ctx.emit = lambda t, p: events.append((t, p))
    return events


def test_offline_run_reaches_gate2_with_zones_and_hospital(
    make_ctx: Callable[..., RunContext],
) -> None:
    ctx = make_ctx(None, offline=True)
    events = collect(ctx)
    report = Report(
        text="Diesel tanker fire, 12 injured", lang="en", received_at=WHEN, lat=30.105, lon=31.205
    )
    final = execute(ctx, [report], {})
    assert final["record"]["substance"]["value"] == "diesel"
    # Graph runs through gate3 (3 attempts max) then communications
    # Check that all three gates were reached and passed/returned
    gates = [v["gate"] for v in final["verdicts"]]
    assert "gate1" in gates
    assert "gate2" in gates
    assert "gate3" in gates
    assert final["verdicts"][0]["status"] == "pass"
    assert {z["level"] for z in final["hazard"]["zones"]} == {"red", "orange", "yellow"}
    assert final["conditions"]["source"] == "fallback"  # weather service mocked as down
    assert final["medical"]["casualties_planned"] == 12  # read by rules when no model answers
    nodes = [p["node"] for t, p in events if t == "node.finished"]
    assert set(nodes[:3]) == {"intake", "vision", "context"}  # parallel, any order
    # Final node should be communications
    assert nodes[-1] == "communications"


def test_run_without_location_is_blocked(make_ctx: Callable[..., RunContext]) -> None:
    ctx = make_ctx(None, offline=True)
    final = execute(ctx, [Report(text="fire", lang="en", received_at=WHEN)], {})
    assert final["verdicts"][-1]["status"] == "block"
    assert final.get("halted") is True
    assert "hazard" not in final


def test_location_outside_twin_is_blocked_with_distance(
    make_ctx: Callable[..., RunContext],
) -> None:
    ctx = make_ctx(None, offline=True)
    far = Report(text="fire", lang="en", received_at=WHEN, lat=31.2, lon=29.9)
    final = execute(ctx, [far], {})
    assert final["verdicts"][-1]["status"] == "block"
    assert "km away" in final["unresolved"][0]
