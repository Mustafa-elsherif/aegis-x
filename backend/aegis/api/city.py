"""Profile of the digital twin around a point: the landing page's "run it on your city" tile."""

from __future__ import annotations

import math

from pydantic import BaseModel
from shapely.geometry import Polygon

from aegis.agents.medical import Capability
from aegis.twin.query import Twin, local_to_lonlat

CITY_RADIUS_M = 1000.0
EARTH_RADIUS_M = 6_371_000.0
MAX_HOSPITALS = 5


class CityHospital(BaseModel):
    id: str
    name: str
    lat: float
    lon: float
    distance_m: float
    burn_capable: bool


class CityProfile(BaseModel):
    lat: float
    lon: float
    twin_id: str
    radius_m: float
    road_segments: int
    residents: int
    hospital_count: int
    hospitals: list[CityHospital]


def haversine_m(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dp, dl = p2 - p1, math.radians(lon2 - lon1)
    a = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * EARTH_RADIUS_M * math.asin(math.sqrt(a))


def _circle(lat: float, lon: float, radius_m: float, segments: int = 64) -> Polygon:
    ring = [
        local_to_lonlat(
            lat,
            lon,
            radius_m * math.cos(2 * math.pi * i / segments),
            radius_m * math.sin(2 * math.pi * i / segments),
        )
        for i in range(segments)
    ]
    return Polygon(ring)


def city_profile(
    twin: Twin, capabilities: dict[str, Capability], lat: float, lon: float
) -> CityProfile:
    """Road segments in the whole twin, central resident estimate within CITY_RADIUS_M of the
    point, and the nearest hospitals with their recorded burn capability."""
    population = twin.population_within(_circle(lat, lon, CITY_RADIUS_M))
    hospitals: list[CityHospital] = []
    for f in twin.facilities:
        if f.kind != "hospital":
            continue
        keys = (f.fac_id, f.name, f.name_ar, f.name_en)
        cap = next((capabilities[k] for k in keys if k and k in capabilities), None)
        hospitals.append(
            CityHospital(
                id=f.fac_id,
                name=f.name or f.name_en or f.name_ar or f.fac_id,
                lat=f.lat,
                lon=f.lon,
                distance_m=round(haversine_m(lat, lon, f.lat, f.lon), 1),
                burn_capable=bool(cap and cap.burn_unit),
            )
        )
    hospitals.sort(key=lambda h: h.distance_m)
    return CityProfile(
        lat=lat,
        lon=lon,
        twin_id=twin.network.manifest.twin_id,
        radius_m=CITY_RADIUS_M,
        road_segments=twin.network.segment_count,
        residents=round(population.central),
        hospital_count=len(hospitals),
        hospitals=hospitals[:MAX_HOSPITALS],
    )
