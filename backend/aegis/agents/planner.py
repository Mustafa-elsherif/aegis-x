"""Agent 8, Planner: writes the Incident Action Plan from the chosen counterfactual option.

Every road, detour and ambulance route in the plan comes from the twin's road graph:
closures are the edges inside the red cordon, detours are shortest paths that avoid
them, and each hospital route is the path the medical agent's travel time was measured
on, so the third Guardian gate can check it against the cordon.
"""

from __future__ import annotations

from typing import Any

from shapely import unary_union
from shapely.geometry import Point, Polygon
from shapely.geometry.base import BaseGeometry

from aegis.agents.context import RunContext
from aegis.state.incident import (
    Conditions,
    CounterfactualPlan,
    Exposure,
    GeoZone,
    HazardAssessment,
    IncidentActionPlan,
    IncidentRecord,
    MedicalPlan,
    ZoneExposure,
)
from aegis.twin.network import OutsideCoverage, RoadNetwork

PRODUCER = "planner"
MAX_CLOSURES = 10
MAX_DETOURS = 3
# Roads worth a signed detour, most important first.
DETOUR_CLASSES = ("motorway", "trunk", "primary", "secondary", "tertiary")

INTERVENTIONS_AR = {
    "close_early": "إغلاق الطوق الداخلي في أبكر وقت مُبلَّغ عنه",
    "close_late": "إغلاق الطوق الداخلي بعد 15 دقيقة",
    "dispatch_burn": "نقل الحروق الشديدة إلى مستشفيات الحروق أولًا",
    "dispatch_nearest": "نقل جميع المصابين إلى أقرب المستشفيات",
    "alert_early": "إصدار تنبيه الاحتماء للجمهور في أبكر وقت",
    "alert_late": "إصدار تنبيه الاحتماء بعد 10 دقائق",
}
LEVEL_AR = {"red": "الأحمر", "orange": "البرتقالي", "yellow": "الأصفر"}
KIND_AR = {"cordon": "طوق", "advisory": "منطقة توصية"}
MODEL_AR = {
    "pool_fire_solid_flame": "إشعاع حريق البركة",
    "jet_fire_point_source": "إشعاع النفث الناري",
    "fireball_solid_flame": "إشعاع الكرة النارية",
    "tnt_equivalence_kingery_bulmash": "الضغط الزائد للانفجار",
    "gaussian_plume_briggs": "تركيز السحابة السامة",
    "smoke_pm25_gaussian_plume": "دخان PM2.5",
}
# Who works each kind of zone. Red cordons are worked in protective equipment only.
TEAMS_AR = {
    ("cordon", "red"): ["الحماية المدنية (إطفاء وإنقاذ)", "فريق المواد الخطرة"],
    ("cordon", "orange"): ["الحماية المدنية", "الإسعاف", "الشرطة (إخلاء)"],
    ("cordon", "yellow"): ["الشرطة (مرور وتأمين)", "الإسعاف"],
    ("advisory", "red"): ["الشرطة (توجيه الاحتماء)", "الإسعاف"],
    ("advisory", "orange"): ["الشرطة (توجيه الاحتماء)", "الإسعاف"],
    ("advisory", "yellow"): ["الشرطة (توجيه الاحتماء)"],
}
COMPASS_AR = (
    "الشمال",
    "الشمال الشرقي",
    "الشرق",
    "الجنوب الشرقي",
    "الجنوب",
    "الجنوب الغربي",
    "الغرب",
    "الشمال الغربي",
)
STABILITY_AR = {
    "A": "شديد عدم الاستقرار",
    "B": "متوسط عدم الاستقرار",
    "C": "قليل عدم الاستقرار",
    "D": "متعادل",
    "E": "مستقر قليلًا",
    "F": "مستقر",
}
# Incident Command System roles, filled from the agencies on scene. The plan names the
# role and who holds it by rank; it never invents a person.
COMMAND_AR = {
    "incident_commander": "أقدم ضابط حماية مدنية في الموقع",
    "operations_chief": "قائد قطاع العمليات من الحماية المدنية",
    "safety_officer": "ضابط السلامة المكلَّف من الحماية المدنية",
    "liaison_officer": "ضابط الاتصال مع الشرطة والإسعاف والمستشفيات",
}


def _red_area(hazard: HazardAssessment) -> BaseGeometry | None:
    polys = [Polygon(z.polygon) for z in hazard.zones if z.kind == "cordon" and z.level == "red"]
    return unary_union(polys) if polys else None


def _road_name(attr: dict[str, Any]) -> str:
    return str(attr.get("name_ar") or attr.get("name") or "")


def _build_closures(
    network: RoadNetwork, blocked: list[int], red: BaseGeometry
) -> list[dict[str, Any]]:
    """One closure point per named road inside the red cordon; unnamed links by id."""
    closures: list[dict[str, Any]] = []
    seen: set[str] = set()
    for row in blocked:
        attr = network.edge_attr(row)
        name = _road_name(attr) or f"وصلة {row}"
        if name in seen:
            continue
        # A link that only grazes the cordon edge has no stretch to shut: the point picked on
        # it would land on the boundary and drift outside once rounded, so it is passed over.
        inside = network.edge_geometry(row).intersection(red)
        if inside.is_empty or inside.length == 0:
            continue
        point = inside.representative_point()
        lat, lon = round(point.y, 6), round(point.x, 6)
        if not red.intersects(Point(lon, lat)):
            continue
        seen.add(name)
        closures.append({"edge_id": row, "lat": lat, "lon": lon, "road_name": name})
        if len(closures) == MAX_CLOSURES:
            break
    return closures


def _build_detours(
    network: RoadNetwork, blocked: list[int], red: BaseGeometry
) -> list[dict[str, Any]]:
    """Route around each major road the red cordon cuts, between its first nodes outside."""
    by_road: dict[str, list[int]] = {}
    rank: dict[str, int] = {}
    for row in blocked:
        attr = network.edge_attr(row)
        name = _road_name(attr)
        highway = str(attr.get("highway") or "").removesuffix("_link")
        if not name or highway not in DETOUR_CLASSES:
            continue
        by_road.setdefault(name, []).append(row)
        rank[name] = min(rank.get(name, 99), DETOUR_CLASSES.index(highway))

    blocked_set = set(blocked)
    detours: list[dict[str, Any]] = []
    for name in sorted(by_road, key=lambda n: (rank[n], n)):
        rows = by_road[name]
        ends = _outside_ends(network, name, rows, red, blocked_set)
        if ends is None:
            continue
        source, target = ends
        original = network.route(source, target)
        detour = network.route(source, target, blocked=blocked)
        if original is None or detour is None:
            continue
        via: list[str] = []
        for edge in detour.edge_rows:
            road = _road_name(network.edge_attr(edge))
            if road and road != name and road not in via:
                via.append(road)
        detours.append(
            {
                "closed_road": name,
                "detour_via": "، ".join(via[:4]) if via else "شوارع جانبية غير مسماة",
                "estimated_delay_min": max(
                    0, round((detour.travel_time_s - original.travel_time_s) / 60)
                ),
                "detour_length_km": round(detour.length_m / 1000, 1),
            }
        )
        if len(detours) == MAX_DETOURS:
            break
    return detours


def _outside_ends(
    network: RoadNetwork, name: str, rows: list[int], red: BaseGeometry, blocked: set[int]
) -> tuple[int, int] | None:
    """The two nodes of the same road just outside the cordon, farthest apart."""
    nodes = {int(network.edge_attr(row)[end]) for row in rows for end in ("u", "v")}
    outside: set[int] = set()
    frontier = set(nodes)
    # Walk the named road outwards until it leaves the cordon on each side.
    for _ in range(40):
        step: set[int] = set()
        for row in network.edges_at(frontier):
            if row in blocked or _road_name(network.edge_attr(row)) != name:
                continue
            attr = network.edge_attr(row)
            for n in (int(attr["u"]), int(attr["v"])):
                if n in nodes:
                    continue
                nodes.add(n)
                lat, lon = network.node_position(n)
                if red.contains(Point(lon, lat)):
                    step.add(n)
                else:
                    outside.add(n)
        if not step:
            break
        frontier = step
    if len(outside) < 2:
        return None
    pts = {n: network.node_position(n) for n in outside}
    best = max(
        ((a, b) for a in outside for b in outside if a < b),
        key=lambda ab: _dist2(pts[ab[0]], pts[ab[1]]),
    )
    return best


def _dist2(a: tuple[float, float], b: tuple[float, float]) -> float:
    return (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2


def _build_response_routes(
    ctx: RunContext, medical: MedicalPlan, blocked: list[int]
) -> list[dict[str, Any]]:
    """Every hospital in the medical plan, with the road path from the collection point."""
    network = ctx.twin.network
    ccp: dict[str, Any] | None = None
    if medical.ledger_id in ctx.ledger:
        ccp = ctx.ledger.get(medical.ledger_id).payload.get("casualty_collection_point")
    routes: list[dict[str, Any]] = []
    for a in medical.assignments:
        path: list[list[float]] = []
        snap = network.snap(a.lat, a.lon)
        if ccp is not None and not isinstance(snap, OutsideCoverage):
            route = network.route(int(ccp["node"]), snap.node_id, blocked=blocked)
            if route is not None:
                for row in route.edge_rows:
                    for lon, lat in network.edge_geometry(row).coords:
                        point = [round(lon, 6), round(lat, 6)]
                        if not path or path[-1] != point:
                            path.append(point)
        routes.append(
            {
                "from": "نقطة تجميع المصابين",
                "to": a.name,
                "travel_time_min": round(a.travel_time_s / 60, 1),
                "patients": a.patients,
                "burn_capable": a.burn_capable,
                "role": "استقبال" if a.patients > 0 else "احتياط",
                "path": path,
            }
        )
    return routes


def _match_exposure(zone: GeoZone, exposure: Exposure) -> ZoneExposure | None:
    for z in exposure.zones:
        if (z.model, z.kind, z.level) == (zone.model, zone.kind, zone.level):
            return z
    return None


def _build_sectors(hazard: HazardAssessment, exposure: Exposure) -> list[dict[str, Any]]:
    """One sector per red or orange zone, cordons first, with the people and roads inside."""
    zones = [z for z in hazard.zones if z.level in ("red", "orange")]
    zones.sort(key=lambda z: (z.kind != "cordon", z.level != "red"))
    sectors: list[dict[str, Any]] = []
    for i, zone in enumerate(zones, start=1):
        exp = _match_exposure(zone, exposure)
        sectors.append(
            {
                "sector": f"القطاع {i} ({KIND_AR[zone.kind]} {LEVEL_AR[zone.level]})",
                "kind": zone.kind,
                "level": zone.level,
                "model": zone.model,
                "hazard": MODEL_AR.get(zone.model, zone.model),
                "distance_m": zone.distance_m,
                "population": round(exp.population_central) if exp else 0,
                "closed_roads": exp.closed_roads[:MAX_CLOSURES] if exp else [],
                "teams": TEAMS_AR[(zone.kind, zone.level)],
            }
        )
    return sectors


def _weather_summary(conditions: Conditions | None) -> str:
    if conditions is None:
        return "لا تتوفر قراءة طقس لهذا الحادث؛ نماذج الانتشار تعمل بافتراضات محافظة."
    direction = COMPASS_AR[round(conditions.wind_from_deg % 360 / 45) % 8]
    return (
        f"الحرارة {conditions.temperature_c:.0f}°م، الرياح من {direction} "
        f"بسرعة {conditions.wind_speed_m_s:.1f} م/ث، "
        f"الرطوبة {conditions.relative_humidity_pct:.0f}٪، "
        f"استقرار الجو فئة {conditions.stability} ({STABILITY_AR[conditions.stability]})."
    )


def run_planner(
    ctx: RunContext,
    record: IncidentRecord,
    hazard: HazardAssessment,
    exposure: Exposure,
    medical: MedicalPlan,
    chosen_plan: CounterfactualPlan | None = None,
    *,
    conditions: Conditions | None = None,
) -> IncidentActionPlan:
    """Generate the Incident Action Plan."""
    network = ctx.twin.network
    blocked = list(exposure.blocked_edges)
    red = _red_area(hazard)

    notes: list[str] = []
    if chosen_plan is None:
        chosen = "baseline"
        notes.append("لم يُختر بديل من تحليل ماذا لو؛ الخطة مبنية على خط الأساس.")
    else:
        chosen = chosen_plan.intervention
        notes.append(
            f"الخطة مبنية على البديل الأعلى ترتيبًا: {INTERVENTIONS_AR.get(chosen, chosen)}."
        )
    notes.extend(medical.notes)

    closures = _build_closures(network, blocked, red) if red is not None else []
    detours = _build_detours(network, blocked, red) if red is not None else []
    response_routes = _build_response_routes(ctx, medical, blocked)
    sectors = _build_sectors(hazard, exposure)
    weather_summary = _weather_summary(conditions)

    receiving = [a for a in medical.assignments if a.patients > 0]
    resources = {
        "patients_to_transport": sum(a.patients for a in receiving),
        "hospitals_receiving": len(receiving),
        "hospitals_on_standby": len(medical.assignments) - len(receiving),
        "burn_capable_hospitals": sum(1 for a in receiving if a.burn_capable),
        "closure_points": len(closures),
        "detours": len(detours),
        "sectors": len(sectors),
    }
    command = dict(COMMAND_AR)

    entry = ctx.ledger.append(
        "tool",
        producer=PRODUCER,
        payload={
            "tool": "iap_generator",
            "chosen_intervention": chosen,
            "closures": closures,
            "detours": detours,
            "response_routes": [
                {k: v for k, v in r.items() if k != "path"} for r in response_routes
            ],
            "sector_assignments": sectors,
            "weather_summary": weather_summary,
            "conditions_ledger_id": conditions.ledger_id if conditions else None,
            "resources": resources,
            "command": command,
        },
    )
    timestamp = (ctx.reference_time or entry.at).isoformat()

    return IncidentActionPlan(
        incident_id=ctx.run_id,
        timestamp=timestamp,
        closures=closures,
        detours=detours,
        response_routes=response_routes,
        sector_assignments=sectors,
        weather_summary=weather_summary,
        resources=resources,
        command=command,
        notes=notes,
        ledger_id=entry.id,
    )
