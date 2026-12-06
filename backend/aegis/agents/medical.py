"""Agent 6, Medical: sends the reported casualties to hospitals by road travel time.

Patients leave from a casualty collection point: the road node nearest the incident that
lies outside the red zone. Routes avoid every road inside the red zone. Patients are spread
over hospitals by an OR-Tools minimum-cost flow: each hospital is an arc whose cost is the
road travel time (plus a penalty when burns are expected and no burn unit is confirmed) and
whose capacity is its surge capacity.
Only reported casualty counts are planned for; the system never forecasts deaths.
"""

from __future__ import annotations

import logging
from dataclasses import dataclass
from pathlib import Path

import yaml
from ortools.graph.python import min_cost_flow
from shapely import unary_union
from shapely.geometry import Point, Polygon

from aegis.agents.context import RunContext
from aegis.state.incident import (
    Exposure,
    HazardAssessment,
    HospitalAssignment,
    IncidentRecord,
    MedicalPlan,
)
from aegis.twin.network import Snap
from aegis.twin.query import Facility

log = logging.getLogger(__name__)

# Synthetic hospitals have no surveyed capability: assume no burn unit and a small surge.
FALLBACK_CAPABILITY_SOURCE = "fallback-default"
FALLBACK_SURGE_CAPACITY = 10

PRODUCER = "medical"
CANDIDATES = 25
CCP_CANDIDATES = 12
DEFAULT_CAPACITY = 5
DEFAULT_CAPACITY_SOURCE = (
    "estimate: no published surge capacity; confirm by phone before sending patients"
)
NO_BURN_PENALTY_S = 900.0
LIST_WHEN_UNKNOWN = 5
FIRE_CLASSES = {"flammable_liquid_fire", "pressurised_gas", "explosion", "large_fire_smoke"}


@dataclass(frozen=True)
class Capability:
    burn_unit: bool | None
    surge_capacity: int | None
    source: str


def load_capabilities(path: Path) -> dict[str, Capability]:
    if not path.is_file():
        return {}
    data = yaml.safe_load(path.read_text(encoding="utf-8")) or {}
    out: dict[str, Capability] = {}
    for row in data.get("capabilities", []):
        cap = Capability(
            burn_unit=row.get("burn_unit"),
            surge_capacity=row.get("surge_capacity") or row.get("burn_beds"),
            source=str(row.get("capacity_source", "")),
        )
        # Index by hospital_id, name, name_en, name_ar for flexible matching
        hospital_id = str(row["hospital_id"])
        for key in (hospital_id, row.get("name"), row.get("name_en"), row.get("name_ar")):
            if not key:
                continue
            if key in out and out[key] is not cap:
                log.warning(
                    "Duplicate capability key %r (hospital %s); last entry wins", key, hospital_id
                )
            out[key] = cap
    return out


def min_cost_assignment(patients: int, arcs: list[tuple[float, int]]) -> list[int]:
    """Patients per hospital from an OR-Tools min-cost flow.

    ``arcs`` holds (cost in seconds, capacity) per hospital. Node 0 is the casualty
    collection point, nodes 1..n the hospitals, node n+1 the sink. Every patient that fits
    within the total capacity is placed; the rest stay unassigned.
    """
    if patients <= 0 or not arcs:
        return [0] * len(arcs)
    flow = min_cost_flow.SimpleMinCostFlow()
    sink = len(arcs) + 1
    for i, (cost, capacity) in enumerate(arcs, start=1):
        flow.add_arc_with_capacity_and_unit_cost(0, i, max(int(capacity), 0), round(cost))
        flow.add_arc_with_capacity_and_unit_cost(i, sink, max(int(capacity), 0), 0)
    placed = min(patients, sum(max(int(c), 0) for _, c in arcs))
    flow.set_node_supply(0, placed)
    flow.set_node_supply(sink, -placed)
    if flow.solve() != flow.OPTIMAL:
        raise RuntimeError("hospital assignment flow has no optimal solution")
    return [flow.flow(2 * i) for i in range(len(arcs))]


def run_medical(
    ctx: RunContext,
    record: IncidentRecord,
    hazard: HazardAssessment,
    exposure: Exposure,
    capabilities: dict[str, Capability],
) -> MedicalPlan:
    notes: list[str] = []
    count = record.casualties_reported.effective
    basis = record.casualties_reported.status
    if count is None:
        count = 0
        notes.append("No casualty count reported yet; hospitals listed by travel time only.")
    klass = record.incident_class.effective or next((r.hazard_class for r in hazard.results), None)
    burns_expected = klass in FIRE_CLASSES

    net = ctx.twin.network
    reds = [Polygon(z.polygon) for z in hazard.zones if z.level == "red" and z.kind == "cordon"]
    red_poly = unary_union(reds) if reds else Point(hazard.source.lon, hazard.source.lat)
    hospitals = [f for f in ctx.twin.facilities if f.kind == "hospital"]
    src = hazard.source

    # If no hospitals in twin, create fallback entries at nearby major nodes
    if not hospitals:
        notes.append("No hospitals in twin; using fallback entries at nearest road nodes.")
        # Find the nearest arterial nodes to the incident as fallback hospital locations
        nearby_nodes = net.nodes_outside(src.lat, src.lon, red_poly, count=10)
        if nearby_nodes:
            # Marked fallback points at reachable road nodes, labelled as such in the plan
            fallback_hospitals: list[Facility] = []
            for i, node_id in enumerate(nearby_nodes[:5]):  # up to 5 fallback points
                lat, lon = net.node_position(node_id)
                name = f"Fallback Hospital {i + 1}"
                fallback_hospitals.append(
                    Facility(
                        fac_id=f"fallback-{i}",
                        kind="hospital",
                        name=name,
                        name_ar=name,
                        name_en=name,
                        lat=lat,
                        lon=lon,
                    )
                )
            hospitals = fallback_hospitals
            fallback_cap = Capability(
                burn_unit=False,
                surge_capacity=FALLBACK_SURGE_CAPACITY,
                source=FALLBACK_CAPABILITY_SOURCE,
            )
            capabilities = {**capabilities, **{h.fac_id: fallback_cap for h in fallback_hospitals}}

    nearby = sorted(hospitals, key=lambda f: (f.lat - src.lat) ** 2 + (f.lon - src.lon) ** 2)
    nearby = nearby[: CANDIDATES * 2]
    snaps: dict[str, int] = {}
    for f in nearby:
        snap = net.snap(f.lat, f.lon)
        if isinstance(snap, Snap):
            snaps[f.fac_id] = snap.node_id
    targets = list(set(snaps.values()))
    ccp: int | None = None
    times: dict[int, float] = {}
    for candidate in net.nodes_outside(src.lat, src.lon, red_poly, count=CCP_CANDIDATES):
        times = net.travel_times_from(candidate, targets, blocked=exposure.blocked_edges)
        if any(t != float("inf") for t in times.values()):
            ccp = candidate
            break
    if ccp is None:
        notes.append("No road point outside the red zone reaches a hospital; check closures.")
        entry = ctx.ledger.append("tool", producer=PRODUCER, payload={"error": "no ccp"})
        return MedicalPlan(
            casualties_planned=count,
            casualties_basis=basis,
            assignments=[],
            unassigned=count,
            ledger_id=entry.id,
            notes=notes,
        )
    ccp_lat, ccp_lon = net.node_position(ccp)

    options = []
    for f in nearby:
        node = snaps.get(f.fac_id)
        if node is None or times.get(node, float("inf")) == float("inf"):
            continue
        # Match capability by facility ID, name, name_ar, or name_en
        cap = None
        for key in (f.fac_id, f.name, f.name_ar, f.name_en):
            if key and key in capabilities:
                cap = capabilities[key]
                break
        burn = cap.burn_unit if cap else None
        capacity = cap.surge_capacity if cap and cap.surge_capacity else DEFAULT_CAPACITY
        source = cap.source if cap and cap.surge_capacity else DEFAULT_CAPACITY_SOURCE
        cost = times[node] + (NO_BURN_PENALTY_S if burns_expected and burn is not True else 0.0)
        options.append((cost, times[node], f, burn, capacity, source))
    options.sort(key=lambda o: o[0])
    options = options[:CANDIDATES]

    flows = min_cost_assignment(count, [(o[0], o[4]) for o in options])
    assignments: list[HospitalAssignment] = []
    remaining = count
    for (_cost, seconds, f, burn, capacity, source), take in zip(options, flows, strict=True):
        if take <= 0 and len(assignments) >= (LIST_WHEN_UNKNOWN if count == 0 else 1):
            continue
        assignments.append(
            HospitalAssignment(
                hospital_id=f.fac_id,
                name=f.name or f.name_ar or f.name_en or f"OSM {f.fac_id}",
                lat=f.lat,
                lon=f.lon,
                patients=take,
                travel_time_s=round(seconds, 1),
                burn_capable=burn,
                capacity=capacity,
                capacity_source=source,
            )
        )
        remaining -= take
    if burns_expected and not any(a.burn_capable for a in assignments):
        notes.append("No hospital with a confirmed burn unit is in the plan; check burn beds.")
    if remaining > 0:
        notes.append(f"{remaining} reported casualties have no hospital place in the plan.")
    entry = ctx.ledger.append(
        "tool",
        producer=PRODUCER,
        payload={
            "tool": "hospital_allocation",
            "casualty_collection_point": {"node": ccp, "lat": ccp_lat, "lon": ccp_lon},
            "casualties_planned": count,
            "assignments": [a.model_dump(mode="json") for a in assignments],
            "unassigned": remaining,
        },
    )
    return MedicalPlan(
        casualties_planned=count,
        casualties_basis=basis,
        assignments=assignments,
        unassigned=max(remaining, 0),
        ledger_id=entry.id,
        notes=notes,
    )
