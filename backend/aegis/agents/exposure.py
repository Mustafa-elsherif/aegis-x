"""Agent 5, Exposure: people, facilities and roads inside each hazard zone."""

from __future__ import annotations

from shapely.geometry import Polygon

from aegis.agents.context import RunContext
from aegis.state.incident import Exposure, HazardAssessment, ZoneExposure

PRODUCER = "exposure"
FACILITY_KINDS = {"hospital", "fire_station", "ambulance_station"}
MAX_ROAD_NAMES = 12


def run_exposure(ctx: RunContext, hazard: HazardAssessment) -> Exposure:
    twin = ctx.twin
    zones: list[ZoneExposure] = []
    blocked: list[int] = []
    for zone in hazard.zones:
        poly = Polygon(zone.polygon)
        pop = twin.population_within(poly)
        facilities = [
            {
                "id": f.fac_id,
                "kind": f.kind,
                "name": f.name or f.name_ar or f.name_en,
                "lat": f.lat,
                "lon": f.lon,
            }
            for f in twin.facilities_within(poly, FACILITY_KINDS)
        ]
        edges = twin.network.edges_intersecting(poly)
        closes_roads = zone.level == "red" and zone.kind == "cordon"
        if closes_roads:
            blocked = sorted(set(blocked) | set(edges))
        names: list[str] = []
        for row in edges:
            attr = twin.network.edge_attr(row)
            name = attr.get("name_ar") or attr.get("name") or ""
            if name and name not in names:
                names.append(name)
        zones.append(
            ZoneExposure(
                model=zone.model,
                kind=zone.kind,
                level=zone.level,
                population_low=round(pop.low),
                population_central=round(pop.central),
                population_high=round(pop.high),
                facilities=facilities,
                closed_roads=names[:MAX_ROAD_NAMES] if closes_roads else [],
                closed_edge_count=len(edges) if closes_roads else 0,
            )
        )
    entry = ctx.ledger.append(
        "tool",
        producer=PRODUCER,
        payload={
            "tool": "twin_exposure",
            "twin": twin.network.manifest.twin_id,
            "population_source": "WorldPop (H3 r9 cells whose centre lies in the zone)",
            "zones": [z.model_dump(mode="json") for z in zones],
        },
    )
    return Exposure(zones=zones, blocked_edges=blocked, ledger_id=entry.id)
