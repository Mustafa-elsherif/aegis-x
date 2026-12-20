"""Agent 7, Counterfactual: simulates interventions and ranks plans by harm measures."""

from __future__ import annotations

from dataclasses import dataclass

from aegis.agents.context import RunContext
from aegis.state.incident import (
    CounterfactualPlan,
    Exposure,
    HazardAssessment,
    IncidentRecord,
    MedicalPlan,
)

PRODUCER = "counterfactual"

# The intervention effects below are planning heuristics, not measured or calibrated values.
# They only order the candidate plans relative to the baseline; every simulator entry in the
# ledger carries "heuristic": True so nothing downstream presents them as observations.
HEURISTIC_EFFECTS = {
    "close_early": {"vehicles": 0.3},
    "close_late": {"vehicles": 1.5},
    "dispatch_burn": {"care_minutes": 0.8, "transfers": 0.2},
    "dispatch_nearest": {"care_minutes": 1.2},
    "alert_early": {"population": 0.4},
    "alert_late": {"population": 1.2},
}
# Assumed share of patients at non-burn hospitals who need a secondary transfer (heuristic).
SECONDARY_TRANSFER_SHARE = 0.3

# Interventions that can be simulated
INTERVENTIONS = {
    "close_early": "Close the innermost cordon at the earliest reported time",
    "close_late": "Close the innermost cordon 15 minutes later",
    "dispatch_burn": "Dispatch severe burns to burn-capable hospitals first",
    "dispatch_nearest": "Dispatch all casualties to nearest hospitals",
    "alert_early": "Issue public shelter alert at earliest time",
    "alert_late": "Issue public shelter alert 10 minutes later",
}


@dataclass(frozen=True)
class SimulationResult:
    plan_id: str
    vehicles_entering_red: int
    population_in_orange: tuple[int, int]  # (low, high)
    minutes_to_definitive_care: float
    secondary_transfers: int
    ledger_id: str


def _simulate_plan(
    ctx: RunContext,
    record: IncidentRecord,
    hazard: HazardAssessment,
    exposure: Exposure,
    medical: MedicalPlan,
    intervention: str,
) -> SimulationResult:
    """Run the simulator with a specific intervention."""
    net = ctx.twin.network

    # Vehicles count only against cordons: an advisory zone is not closed to traffic.
    red_zones = [z for z in hazard.zones if z.level == "red" and z.kind == "cordon"]
    from shapely import unary_union
    from shapely.geometry import Polygon

    red_poly = unary_union([Polygon(z.polygon) for z in red_zones]) if red_zones else None

    # Population in the orange zone. Smoke and other far-field hazards only draw advisory
    # zones; the shelter alert applies to those people just the same, so fall back to them.
    orange_zones = [z for z in hazard.zones if z.level == "orange" and z.kind == "cordon"]
    if not orange_zones:
        orange_zones = [z for z in hazard.zones if z.level == "orange" and z.kind == "advisory"]
    pop_orange = 0
    pop_orange_high = 0
    if orange_zones:
        orange_poly = unary_union([Polygon(z.polygon) for z in orange_zones])
        pop = ctx.twin.population_within(orange_poly)
        pop_orange = round(pop.central)
        pop_orange_high = round(pop.high)

    # Calculate vehicle inflow into red zone
    # Simplified: count edges crossing into red zone * typical flow
    vehicles_red = 0
    if red_poly:
        edges_in_red = net.edges_intersecting(red_poly)
        # Typical per-lane flow: ~1800 veh/hr/lane at free flow, ~900 at capacity
        for edge_id in edges_in_red:
            attr = net.edge_attr(edge_id)
            lanes = attr.get("lanes") or 1
            maxspeed = attr.get("speed_kph", 50)
            # Simplified flow model
            flow_per_lane = max(0, 1800 * (1 - maxspeed / 120))  # rough approximation
            vehicles_red += int(lanes * flow_per_lane / 60)  # per minute

    effect = HEURISTIC_EFFECTS.get(intervention, {})
    vehicles_red = int(vehicles_red * effect.get("vehicles", 1.0))

    # Calculate minutes to definitive care
    if medical.assignments:
        travel_times = [a.travel_time_s for a in medical.assignments if a.patients > 0]
        avg_care_min = sum(travel_times) / len(travel_times) / 60 if travel_times else 0
        # Severe casualties (burns) get priority
        severe_times = [
            a.travel_time_s for a in medical.assignments if a.burn_capable and a.patients > 0
        ]
        definitive_min = min(severe_times) / 60 if severe_times else (avg_care_min * 1.5)
    else:
        avg_care_min = 0
        definitive_min = 0

    definitive_min *= effect.get("care_minutes", 1.0)

    # Secondary transfers: patients initially sent to non-burn hospitals who need transfer
    secondary = 0
    for a in medical.assignments:
        if a.patients > 0 and not a.burn_capable:
            secondary += int(a.patients * SECONDARY_TRANSFER_SHARE)
    secondary = int(secondary * effect.get("transfers", 1.0))

    # Population in orange zone (adjust for alert timing)
    pop_factor = effect.get("population", 1.0)
    pop_orange_adj = int(pop_orange * pop_factor)
    pop_orange_high_adj = int(pop_orange_high * pop_factor)

    entry = ctx.ledger.append(
        "tool",
        producer=PRODUCER,
        payload={
            "tool": "simulator",
            "heuristic": True,
            "intervention": intervention,
            "vehicles_entering_red": vehicles_red,
            "population_in_orange_low": pop_orange_adj,
            "population_in_orange_high": pop_orange_high_adj,
            "minutes_to_definitive_care": round(definitive_min, 1),
            "secondary_transfers": secondary,
        },
    )

    return SimulationResult(
        plan_id=intervention,
        vehicles_entering_red=vehicles_red,
        population_in_orange=(pop_orange_adj, pop_orange_high_adj),
        minutes_to_definitive_care=round(definitive_min, 1),
        secondary_transfers=secondary,
        ledger_id=entry.id,
    )


def _score_plan(result: SimulationResult) -> float:
    """Score a plan: lower is better. Weighted sum of harm measures."""
    # Weights based on operational priority
    w_vehicles = 1.0
    w_population = 0.01  # per person
    w_minutes = 10.0  # per minute
    w_transfers = 50.0  # per transfer (high cost)

    score = (
        w_vehicles * result.vehicles_entering_red
        + w_population * result.population_in_orange[1]  # use high estimate
        + w_minutes * result.minutes_to_definitive_care
        + w_transfers * result.secondary_transfers
    )
    return score


def run_counterfactual(
    ctx: RunContext,
    record: IncidentRecord,
    hazard: HazardAssessment,
    exposure: Exposure,
    medical: MedicalPlan,
) -> list[CounterfactualPlan]:
    """Run counterfactual simulations and return ranked plans."""
    # Define candidate interventions to simulate
    candidates = [
        "close_early",
        "close_late",
        "dispatch_burn",
        "dispatch_nearest",
        "alert_early",
        "alert_late",
    ]

    # Also simulate baseline (no intervention)
    baseline = _simulate_plan(ctx, record, hazard, exposure, medical, "baseline")

    results = [baseline]
    for intervention in candidates:
        result = _simulate_plan(ctx, record, hazard, exposure, medical, intervention)
        results.append(result)

    # Rank by score (lower is better)
    ranked = sorted(results, key=_score_plan)

    plans = []
    for i, result in enumerate(ranked):
        plans.append(
            CounterfactualPlan(
                rank=i + 1,
                intervention=result.plan_id,
                description=INTERVENTIONS.get(result.plan_id, "Baseline (no intervention)"),
                vehicles_entering_red=result.vehicles_entering_red,
                population_in_orange_low=result.population_in_orange[0],
                population_in_orange_high=result.population_in_orange[1],
                minutes_to_definitive_care=result.minutes_to_definitive_care,
                secondary_transfers=result.secondary_transfers,
                score=round(_score_plan(result), 1),
                ledger_id=result.ledger_id,
            )
        )

    ctx.ledger.append(
        "fact",
        producer=PRODUCER,
        payload={"plans": [p.model_dump(mode="json") for p in plans]},
    )

    return plans


def sensitivity(plans: list[CounterfactualPlan]) -> list[dict[str, object]]:
    """Remove one assumed intervention benefit at a time, keeping other metrics fixed."""
    baseline = next((p for p in plans if p.intervention == "baseline"), None)
    if baseline is None:
        return []
    result: list[dict[str, object]] = []
    for key in ("baseline", "close_early", "alert_early", "dispatch_burn"):
        scores = {}
        for p in plans:
            item = baseline if p.intervention == key else p
            scores[p.intervention] = round(
                _score_plan(
                    SimulationResult(
                        plan_id=p.intervention,
                        vehicles_entering_red=item.vehicles_entering_red,
                        population_in_orange=(
                            item.population_in_orange_low,
                            item.population_in_orange_high,
                        ),
                        minutes_to_definitive_care=item.minutes_to_definitive_care,
                        secondary_transfers=item.secondary_transfers,
                        ledger_id=item.ledger_id,
                    )
                ),
                1,
            )
        if key != "baseline" and key not in scores:
            continue
        result.append(
            {
                "removed": key,
                "scores": scores,
                "first": sorted(k for k, v in scores.items() if v == min(scores.values())),
            }
        )
    return result
