"""Agent 4, Hazard: runs the physics models for the incident and draws the zones."""

from __future__ import annotations

from typing import Any

from shapely.geometry import MultiPolygon, Polygon

from aegis.agents.context import RunContext
from aegis.physics.dispersion import GASES, gaussian_plume
from aegis.physics.explosion import HEAT_OF_COMBUSTION_KJ_KG, tnt_explosion
from aegis.physics.fireball import fireball
from aegis.physics.jet_fire import jet_fire
from aegis.physics.pool_fire import FUELS, burning_rate, pool_fire
from aegis.physics.smoke import smoke_plume
from aegis.physics.substances import BY_KEY
from aegis.physics.types import HazardResult
from aegis.state.incident import Conditions, GeoZone, HazardAssessment, IncidentRecord, LatLon
from aegis.twin.query import zone_polygon

PRODUCER = "hazard"
# Planning defaults when no report states the amount. Each is labelled in the result.
DEFAULT_LIQUID_M3 = (30.0, "planning estimate for a loaded fuel road tanker (not sourced)")
DEFAULT_GAS_KG = (
    19_775.0,
    "road tanker of the TNO Yellow Book fireball example (45 m3, 85 % full of propane)",
)
DEFAULT_TOXIC_KG = (
    20_000.0,
    "ERG2024 lower size of a highway tank truck (20,000-25,000 kg)",
)
TOXIC_RELEASE_S = 600.0  # US EPA OCA worst case: gas released over 10 minutes
DEFAULT_SMOKE_KG_S = (10.0, "planning estimate for a large fire (not sourced)")


def _quantity(fact_value: float | None, default: tuple[float, str], notes: list[str]) -> float:
    if fact_value is not None:
        return float(fact_value)
    notes.append(f"Amount not reported: planned with {default[0]:g} ({default[1]}).")
    return default[0]


def _models(record: IncidentRecord, cond: Conditions, notes: list[str]) -> list[HazardResult]:
    substance = record.substance.effective
    klass = record.incident_class.effective
    row = BY_KEY.get(substance) if substance else None
    if klass is None and row is not None:
        klass = row.hazard_class
        notes.append(f"Incident class not reported: taken from the substance ({row.name_en}).")
    temp_k = cond.temperature_c + 273.15
    rh = cond.relative_humidity_pct
    wind = cond.wind_speed_m_s
    urban = True
    results: list[HazardResult] = []

    if klass == "flammable_liquid_fire" or (row and row.hazard_class == "flammable_liquid_fire"):
        fuel = substance if substance in FUELS else "gasoline"
        if substance not in FUELS:
            notes.append("Fuel not identified: modelled as gasoline (higher burning rate).")
        volume = _quantity(record.quantity_m3.effective, DEFAULT_LIQUID_M3, notes)
        pool = pool_fire(
            fuel,
            volume_m3=volume,
            confinement_width_m=None,
            wind_speed_m_s=wind,
            ambient_temp_k=temp_k,
            rel_humidity_pct=rh,
        )
        results.append(pool)
        area = float(pool.outputs["pool_area_m2"])
        rate = burning_rate(fuel, float(pool.outputs["pool_diameter_m"])) * area
        results.append(
            smoke_plume(
                fuel_burning_rate_kg_s=rate,
                wind_speed_m_s=wind,
                wind_from_deg=cond.wind_from_deg,
                stability=cond.stability,
                urban=urban,
                ambient_temp_k=temp_k,
            )
        )
    elif klass in ("pressurised_gas", "explosion"):
        gas = substance if substance in HEAT_OF_COMBUSTION_KJ_KG else "lpg"
        if substance not in HEAT_OF_COMBUSTION_KJ_KG:
            notes.append("Gas not identified: modelled as LPG.")
        mass = _quantity(record.quantity_kg.effective, DEFAULT_GAS_KG, notes)
        results.append(tnt_explosion(gas, mass_kg=mass))
        if gas in ("lpg", "propane"):
            results.append(fireball(gas, mass_kg=mass, ambient_temp_k=temp_k, rel_humidity_pct=rh))
            results.append(
                jet_fire(
                    gas,
                    release_rate_kg_s=mass / TOXIC_RELEASE_S,
                    exit_velocity_m_s=None,
                    ambient_temp_k=temp_k,
                    rel_humidity_pct=rh,
                )
            )
    elif klass == "toxic_release":
        gas = substance if substance in GASES else "chlorine"
        if substance not in GASES:
            notes.append("Gas not identified: modelled as chlorine (lowest AEGL values).")
        mass = _quantity(record.quantity_kg.effective, DEFAULT_TOXIC_KG, notes)
        notes.append("Whole amount released over 10 minutes (US EPA OCA worst case).")
        results.append(
            gaussian_plume(
                gas,
                release_rate_kg_s=mass / TOXIC_RELEASE_S,
                wind_speed_m_s=wind,
                wind_from_deg=cond.wind_from_deg,
                stability=cond.stability,
                urban=urban,
            )
        )
    elif klass == "large_fire_smoke":
        rate = DEFAULT_SMOKE_KG_S[0]
        notes.append(f"Burning rate {rate:g} kg/s ({DEFAULT_SMOKE_KG_S[1]}).")
        results.append(
            smoke_plume(
                fuel_burning_rate_kg_s=rate,
                wind_speed_m_s=wind,
                wind_from_deg=cond.wind_from_deg,
                stability=cond.stability,
                urban=urban,
                ambient_temp_k=temp_k,
            )
        )
    else:
        notes.append("No physical hazard model applies; no hazard zones drawn.")
    return results


ADVISORY_MODELS = {"smoke_pm25_gaussian_plume"}


def _ring(geom: Polygon | MultiPolygon) -> list[tuple[float, float]]:
    poly = geom if isinstance(geom, Polygon) else geom.convex_hull
    assert isinstance(poly, Polygon)
    return [(round(x, 6), round(y, 6)) for x, y in poly.exterior.coords[:-1]]


def _geo_zones(
    source: LatLon, results: list[HazardResult], *, direction_known: bool
) -> list[GeoZone]:
    zones: list[GeoZone] = []
    for result in results:
        for ring in result.zones:
            if not direction_known and ring.polygon_local:
                ring = ring.model_copy(update={"polygon_local": None})
            poly = zone_polygon(source.lat, source.lon, ring)
            if poly is None:
                continue
            zones.append(
                GeoZone(
                    model=result.model,
                    hazard_class=result.hazard_class,
                    kind="advisory" if result.model in ADVISORY_MODELS else "cordon",
                    level=ring.level,
                    threshold=ring.threshold,
                    threshold_unit=ring.threshold_unit,
                    distance_m=ring.distance_m,
                    polygon=_ring(poly),
                )
            )
    return zones


def run_hazard(ctx: RunContext, record: IncidentRecord, cond: Conditions) -> HazardAssessment:
    source = record.location.effective
    if source is None:
        raise ValueError("hazard needs a location")
    notes: list[str] = []
    results = _models(record, cond, notes)
    direction_known = cond.source != "fallback"
    if not direction_known:
        notes.append("Wind direction unknown: gas and smoke zones drawn as full circles.")
    ids: list[str] = []
    for result in results:
        payload: dict[str, Any] = result.model_dump(mode="json")
        for z in payload["zones"]:
            z.pop("polygon_local", None)
        entry = ctx.ledger.append("tool", producer=PRODUCER, payload=payload, version=result.model)
        ids.append(entry.id)
    return HazardAssessment(
        source=source,
        results=results,
        zones=_geo_zones(source, results, direction_known=direction_known),
        ledger_ids=[cond.ledger_id, *ids],
        notes=notes,
    )
