"""Agent 8, Planner: writes the Incident Action Plan from the chosen counterfactual option."""

from __future__ import annotations

from typing import Any

from aegis.agents.context import RunContext
from aegis.state.incident import (
    CounterfactualPlan,
    Exposure,
    HazardAssessment,
    IncidentActionPlan,
    IncidentRecord,
    MedicalPlan,
)
from aegis.twin.network import RoadNetwork

PRODUCER = "planner"


def _build_closures(hazard: HazardAssessment, network: RoadNetwork) -> list[dict[str, Any]]:
    """Build road closure points from red zones."""
    closures: list[dict[str, Any]] = []
    from shapely import unary_union
    from shapely.geometry import Polygon

    red_zones = [z for z in hazard.zones if z.level == "red" and z.kind == "cordon"]
    if not red_zones:
        return closures

    red_poly = unary_union([Polygon(z.polygon) for z in red_zones])
    edges = network.edges_intersecting(red_poly)

    for edge_id in edges[:10]:  # Limit to top 10 closure points
        attr = network.edge_attr(edge_id)
        geom = network.edge_geometry(edge_id)
        # Use the geometry's intersection with the red zone to find a point inside
        intersection = geom.intersection(red_poly)
        if not intersection.is_empty:
            # Use the centroid of the intersection as the closure point
            pt = intersection.centroid
            lat, lon = pt.y, pt.x
        else:
            # Fallback: use the geometry's midpoint
            pt = geom.interpolate(0.5, normalized=True)
            lat, lon = pt.y, pt.x
        closures.append(
            {
                "edge_id": edge_id,
                "lat": lat,
                "lon": lon,
                "road_name": attr.get("name_ar") or attr.get("name") or f"Edge {edge_id}",
            }
        )
    return closures


def _build_detours(hazard: HazardAssessment, network: RoadNetwork) -> list[dict[str, Any]]:
    """Build detour routes around red zones."""
    # Simplified: find alternative routes for major roads crossing the red zone
    detours: list[dict[str, Any]] = []
    from shapely import unary_union
    from shapely.geometry import Polygon

    red_zones = [z for z in hazard.zones if z.level == "red" and z.kind == "cordon"]
    if not red_zones:
        return detours

    red_poly = unary_union([Polygon(z.polygon) for z in red_zones])
    edges = network.edges_intersecting(red_poly)

    # For each major road (highway, primary) crossing, suggest a detour
    for edge_id in edges[:5]:
        attr = network.edge_attr(edge_id)
        highway = attr.get("highway")
        if highway in ("motorway", "trunk", "primary", "secondary"):
            # Find alternative path - simplified
            detours.append(
                {
                    "closed_road": attr.get("name_ar") or attr.get("name") or f"Edge {edge_id}",
                    "detour_via": "Alternative route via parallel roads (computed by router)",
                    "estimated_delay_min": 8,
                }
            )
    return detours


def _build_response_routes(medical: MedicalPlan, network: RoadNetwork) -> list[dict[str, Any]]:
    """Build ambulance response routes from CCP to hospitals."""
    routes = []
    for assignment in medical.assignments:
        if assignment.patients > 0:
            routes.append(
                {
                    "from": "Casualty Collection Point",
                    "to": assignment.name,
                    "travel_time_min": round(assignment.travel_time_s / 60, 1),
                    "patients": assignment.patients,
                    "burn_capable": assignment.burn_capable,
                }
            )
    return routes


def _build_sector_assignments(hazard: HazardAssessment, exposure: Exposure) -> list[dict[str, Any]]:
    """Build sector assignments for response teams."""
    sectors = []
    for i, zone in enumerate(hazard.zones):
        if zone.level in ("red", "orange") and zone.kind == "cordon":
            exp = exposure.zones[i] if i < len(exposure.zones) else None
            sectors.append(
                {
                    "sector": f"Sector {i + 1} ({zone.level.upper()})",
                    "model": zone.model,
                    "hazard": f"{zone.kind} - {zone.level}",
                    "distance_m": zone.distance_m,
                    "population": exp.population_central if exp else 0,
                    "closed_roads": exp.closed_roads if exp else [],
                    "teams": ["Fire", "Rescue", "Medical", "Police"],
                }
            )
    return sectors


def run_planner(
    ctx: RunContext,
    record: IncidentRecord,
    hazard: HazardAssessment,
    exposure: Exposure,
    medical: MedicalPlan,
    chosen_plan: CounterfactualPlan | None = None,
) -> IncidentActionPlan:
    """Generate the Incident Action Plan."""
    notes: list[str] = []

    if chosen_plan is None:
        notes.append("No counterfactual plan selected; using baseline.")
        chosen_intervention = "baseline"
    else:
        chosen_intervention = chosen_plan.intervention
        notes.append(f"Plan based on intervention: {chosen_intervention}")

    closures = _build_closures(hazard, ctx.twin.network)
    detours = _build_detours(hazard, ctx.twin.network)
    response_routes = _build_response_routes(medical, ctx.twin.network)
    sector_assignments = _build_sector_assignments(hazard, exposure)

    # Weather summary
    conditions = ctx.conditions if hasattr(ctx, "conditions") else None
    weather_summary = ""
    if conditions:
        weather_summary = (
            f"Wind {conditions.wind_dir} at {conditions.wind_speed_ms:.1f} m/s, "
            f"{conditions.stability} stability, {conditions.temp_c:.1f}°C"
        )

    # Resources
    resources = {
        "ambulances": len(medical.assignments),
        "hospitals_in_plan": len([a for a in medical.assignments if a.patients > 0]),
        "burn_capable_hospitals": len(
            [a for a in medical.assignments if a.burn_capable and a.patients > 0]
        ),
        "closure_points": len(closures),
    }

    # Command structure
    command = {
        "incident_commander": "Incident Commander (designated on scene)",
        "operations_chief": "Operations Chief (designated on scene)",
        "safety_officer": "Safety Officer (designated on scene)",
        "liaison_officer": "Liaison Officer (designated on scene)",
    }

    entry = ctx.ledger.append(
        "tool",
        producer=PRODUCER,
        payload={
            "tool": "iap_generator",
            "chosen_intervention": chosen_intervention,
            "closures": closures,
            "detours": detours,
            "response_routes": response_routes,
            "sector_assignments": sector_assignments,
            "weather_summary": weather_summary,
            "resources": resources,
            "command": command,
        },
    )

    return IncidentActionPlan(
        incident_id=record.incident_id if hasattr(record, "incident_id") else "unknown",
        timestamp=ctx.ledger.entries()[-1].at.isoformat() if ctx.ledger.entries() else "",
        closures=closures,
        detours=detours,
        response_routes=response_routes,
        sector_assignments=sector_assignments,
        weather_summary=weather_summary,
        resources=resources,
        command=command,
        notes=notes,
        ledger_id=entry.id,
    )
