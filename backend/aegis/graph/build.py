"""The incident graph: sense (intake, vision, context in parallel), Gate 1, hazard,
exposure, medical, Gate 2, counterfactual, planner, Gate 3, communications.
Gates send work back to the producer at most twice, then record the problem as unresolved
and continue."""

from __future__ import annotations

import operator
import time
from collections.abc import Callable
from typing import Annotated, Any, Literal, TypedDict

from langgraph.graph import END, START, StateGraph
from pydantic import BaseModel

from aegis.agents.communications import run_communications
from aegis.agents.context import RunContext
from aegis.agents.context_agent import run_context
from aegis.agents.counterfactual import run_counterfactual
from aegis.agents.exposure import run_exposure
from aegis.agents.hazard import run_hazard
from aegis.agents.intake import run_intake
from aegis.agents.medical import Capability, run_medical
from aegis.agents.planner import run_planner
from aegis.agents.vision import run_vision
from aegis.guardian.rules import gate1, gate2, gate3
from aegis.state.incident import (
    Conditions,
    CounterfactualPlan,
    Exposure,
    HazardAssessment,
    IncidentActionPlan,
    IncidentRecord,
    LatLon,
    MedicalPlan,
    Report,
    Verdict,
)

MAX_RETURNS = 2


class GraphState(TypedDict, total=False):
    reports: list[Report]
    report_ids: list[str]
    record: IncidentRecord
    conditions: Conditions
    hazard: HazardAssessment
    exposure: Exposure
    medical: MedicalPlan
    counterfactual_plans: list[CounterfactualPlan]
    chosen_plan: CounterfactualPlan | None
    iap: IncidentActionPlan
    communications: Any
    vision: Any
    verdicts: Annotated[list[Verdict], operator.add]
    unresolved: Annotated[list[str], operator.add]
    gate1_attempt: int
    gate1_drop: list[str]
    gate2_attempt: int
    gate3_attempt: int
    halted: bool


def _dump(value: Any) -> Any:
    if isinstance(value, BaseModel):
        return value.model_dump(mode="json")
    if isinstance(value, list):
        return [_dump(v) for v in value]
    return value


def _node(
    ctx: RunContext, name: str, fn: Callable[[GraphState], dict[str, Any]]
) -> Callable[[GraphState], dict[str, Any]]:
    def wrapped(state: GraphState) -> dict[str, Any]:
        ctx.emit("node.started", {"node": name})
        started = time.perf_counter()
        try:
            update = fn(state)
        except Exception as exc:
            ctx.emit("node.failed", {"node": name, "error": type(exc).__name__})
            raise
        ctx.emit(
            "node.finished",
            {
                "node": name,
                "seconds": round(time.perf_counter() - started, 3),
                "update": {k: _dump(v) for k, v in update.items()},
            },
        )
        return update

    return wrapped


def _first_pin(reports: list[Report]) -> LatLon | None:
    for r in reports:
        if r.lat is not None and r.lon is not None:
            return LatLon(lat=r.lat, lon=r.lon)
    return None


def build_graph(ctx: RunContext, capabilities: dict[str, Capability]) -> Any:
    def intake(state: GraphState) -> dict[str, Any]:
        drop = frozenset(state.get("gate1_drop", []))
        record = run_intake(ctx, state["reports"], state["report_ids"], drop_fields=drop)
        return {"record": record}

    def vision(state: GraphState) -> dict[str, Any]:
        summary = run_vision(ctx, state["reports"], state["report_ids"])
        return {"vision": summary} if summary else {}

    def context(state: GraphState) -> dict[str, Any]:
        pin = _first_pin(state["reports"])
        return {"conditions": run_context(ctx, pin)} if pin else {}

    def g1(state: GraphState) -> dict[str, Any]:
        attempt = state.get("gate1_attempt", 0)
        verdict, drop = gate1(
            state["record"], ctx.ledger, ctx.twin.network, set(state["report_ids"]), attempt
        )
        ctx.ledger.append("verdict", producer="guardian", payload=verdict.model_dump(mode="json"))
        update: dict[str, Any] = {
            "verdicts": [verdict],
            "gate1_attempt": attempt + 1,
            "gate1_drop": sorted(drop | set(state.get("gate1_drop", []))),
        }
        if verdict.status == "block":
            update["halted"] = True
            update["unresolved"] = verdict.reasons
        elif verdict.status == "return" and attempt + 1 > MAX_RETURNS:
            update["unresolved"] = verdict.reasons
        return update

    def after_g1(state: GraphState) -> Literal["intake_retry", "hazard", "__end__"]:
        last = state["verdicts"][-1]
        if last.status == "block":
            return "__end__"
        if last.status == "return" and state["gate1_attempt"] <= MAX_RETURNS:
            return "intake_retry"
        return "hazard"

    def hazard(state: GraphState) -> dict[str, Any]:
        record = state["record"]
        update: dict[str, Any] = {}
        conditions = state.get("conditions")
        location = record.location.effective
        assert location is not None
        if conditions is None or _first_pin(state["reports"]) != location:
            conditions = run_context(ctx, location)
            update["conditions"] = conditions
        update["hazard"] = run_hazard(ctx, record, conditions)
        return update

    def exposure(state: GraphState) -> dict[str, Any]:
        return {"exposure": run_exposure(ctx, state["hazard"])}

    def medical(state: GraphState) -> dict[str, Any]:
        plan = run_medical(ctx, state["record"], state["hazard"], state["exposure"], capabilities)
        update: dict[str, Any] = {"medical": plan}
        if plan.unassigned:
            update["unresolved"] = [f"{plan.unassigned} casualties without a hospital place"]
        return update

    def g2(state: GraphState) -> dict[str, Any]:
        attempt = state.get("gate2_attempt", 0)
        verdict = gate2(state["hazard"], state["exposure"], state["medical"], attempt)
        ctx.ledger.append("verdict", producer="guardian", payload=verdict.model_dump(mode="json"))
        update: dict[str, Any] = {"verdicts": [verdict], "gate2_attempt": attempt + 1}
        if verdict.status != "pass" and attempt + 1 > MAX_RETURNS:
            update["unresolved"] = verdict.reasons
        return update

    def after_g2(state: GraphState) -> Literal["medical", "counterfactual", "__end__"]:
        last = state["verdicts"][-1]
        if last.status == "return" and state["gate2_attempt"] <= MAX_RETURNS:
            return "medical"
        return "counterfactual"

    def counterfactual(state: GraphState) -> dict[str, Any]:
        plans = run_counterfactual(
            ctx, state["record"], state["hazard"], state["exposure"], state["medical"]
        )
        return {"counterfactual_plans": plans}

    def planner(state: GraphState) -> dict[str, Any]:
        # The plan is drafted on the alternative the counterfactual agent ranked first.
        chosen = state["counterfactual_plans"][0] if state["counterfactual_plans"] else None
        iap = run_planner(
            ctx,
            state["record"],
            state["hazard"],
            state["exposure"],
            state["medical"],
            chosen,
            conditions=state.get("conditions"),
        )
        return {"iap": iap, "chosen_plan": chosen}

    def g3(state: GraphState) -> dict[str, Any]:
        attempt = state.get("gate3_attempt", 0)
        verdict = gate3(state["iap"], state["record"], state["hazard"], attempt)
        ctx.ledger.append("verdict", producer="guardian", payload=verdict.model_dump(mode="json"))
        update: dict[str, Any] = {"verdicts": [verdict], "gate3_attempt": attempt + 1}
        if verdict.status != "pass" and attempt + 1 > MAX_RETURNS:
            update["unresolved"] = verdict.reasons
        return update

    def after_g3(state: GraphState) -> Literal["planner", "communications", "__end__"]:
        last = state["verdicts"][-1]
        if last.status == "return" and state["gate3_attempt"] <= MAX_RETURNS:
            return "planner"
        return "communications"

    def communications(state: GraphState) -> dict[str, Any]:
        comms = run_communications(
            ctx,
            state["record"],
            state["hazard"],
            state["exposure"],
            state["medical"],
            state["iap"],
            state["chosen_plan"],
            conditions=state.get("conditions"),
        )
        return {"communications": comms}

    g = StateGraph(GraphState)
    for name, fn in (
        ("intake", intake),
        ("intake_retry", intake),
        ("vision", vision),
        ("context", context),
        ("gate1", g1),
        ("hazard", hazard),
        ("exposure", exposure),
        ("medical", medical),
        ("gate2", g2),
        ("counterfactual", counterfactual),
        ("planner", planner),
        ("gate3", g3),
        ("communications", communications),
    ):
        g.add_node(name, _node(ctx, name, fn))  # type: ignore[call-overload]  # stub expects a protocol, plain callable works
    for name in ("intake", "vision", "context"):
        g.add_edge(START, name)
    g.add_edge(["intake", "vision", "context"], "gate1")
    g.add_conditional_edges(
        "gate1", after_g1, {"intake_retry": "intake_retry", "hazard": "hazard", "__end__": END}
    )
    g.add_edge("intake_retry", "gate1")
    g.add_edge("hazard", "exposure")
    g.add_edge("exposure", "medical")
    g.add_edge("medical", "gate2")
    g.add_conditional_edges(
        "gate2",
        after_g2,
        {"medical": "medical", "counterfactual": "counterfactual", "__end__": END},
    )
    g.add_edge("counterfactual", "planner")
    g.add_edge("planner", "gate3")
    g.add_conditional_edges(
        "gate3",
        after_g3,
        {"planner": "planner", "communications": "communications", "__end__": END},
    )
    g.add_edge("communications", END)
    return g.compile()
