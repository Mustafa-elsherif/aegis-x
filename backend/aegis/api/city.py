"""Profile of the area around a point: the console's "your city" view.

Inside a built twin the figures come from the twin. Anywhere else they come live from
OpenStreetMap through the Overpass API, and the profile says so: no resident estimate is
given there, because the population layer exists only for the built twins."""

from __future__ import annotations

import logging
import math
from collections import OrderedDict
from threading import Lock
from typing import Any, Literal

import httpx
from pydantic import BaseModel
from shapely.geometry import Polygon

from aegis.agents.medical import Capability
from aegis.twin.coverage import ROAD_CLASSES, TWINS
from aegis.twin.query import Twin, local_to_lonlat

log = logging.getLogger(__name__)

CITY_RADIUS_M = 1000.0
EARTH_RADIUS_M = 6_371_000.0
MAX_HOSPITALS = 5
# The main public Overpass server first, then a mirror: the main one turns queries away when busy.
OVERPASS_URLS = (
    "https://overpass-api.de/api/interpreter",
    "https://maps.mail.ru/osm/tools/overpass/api/interpreter",
)
OVERPASS_TIMEOUT_S = 20.0
OSM_HOSPITAL_RADIUS_M = 10_000.0
# Lookups are cached per ~100 m cell so repeated clicks do not hit the public Overpass server.
_OSM_CACHE: OrderedDict[tuple[float, float], CityProfile] = OrderedDict()
_OSM_CACHE_SIZE = 256
_OSM_LOCK = Lock()


class CityHospital(BaseModel):
    id: str
    name: str
    lat: float
    lon: float
    distance_m: float
    burn_capable: bool


class CoveredArea(BaseModel):
    twin_id: str
    label_en: str
    label_ar: str


class CityProfile(BaseModel):
    lat: float
    lon: float
    # "twin": inside a built twin. "openstreetmap": live OpenStreetMap figures, no twin.
    # "none": outside every twin and OpenStreetMap could not be reached.
    source: Literal["twin", "openstreetmap", "none"]
    covered: bool
    twin_id: str | None
    radius_m: float
    # Inside a twin: arterial segments in the whole twin. Outside: arterial ways within radius_m.
    road_segments: int
    # Central WorldPop estimate within radius_m; None where there is no population layer.
    residents: int | None
    hospital_radius_m: float | None
    hospital_count: int
    hospitals: list[CityHospital]
    covered_areas: list[CoveredArea]


def covered_areas() -> list[CoveredArea]:
    return [
        CoveredArea(twin_id=c.twin_id, label_en=c.label_en, label_ar=c.label_ar)
        for c in TWINS.values()
    ]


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
        source="twin",
        covered=True,
        twin_id=twin.network.manifest.twin_id,
        radius_m=CITY_RADIUS_M,
        road_segments=twin.network.segment_count,
        residents=round(population.central),
        hospital_radius_m=None,
        hospital_count=len(hospitals),
        hospitals=hospitals[:MAX_HOSPITALS],
        covered_areas=covered_areas(),
    )


def _overpass_query(lat: float, lon: float) -> str:
    roads = "|".join(ROAD_CLASSES)
    return (
        f"[out:json][timeout:{int(OVERPASS_TIMEOUT_S) - 5}];"
        f'way(around:{CITY_RADIUS_M:.0f},{lat},{lon})[highway~"^({roads})$"];out count;'
        f"nwr(around:{OSM_HOSPITAL_RADIUS_M:.0f},{lat},{lon})[amenity=hospital];out center tags;"
    )


def parse_overpass(lat: float, lon: float, data: dict[str, Any]) -> CityProfile:
    """Arterial way count and hospitals from an Overpass answer to _overpass_query."""
    roads = 0
    hospitals: list[CityHospital] = []
    for el in data.get("elements", []):
        if el.get("type") == "count":
            roads = int(el.get("tags", {}).get("ways", 0))
            continue
        point = el if "lat" in el else el.get("center")
        if not point:
            continue
        tags = el.get("tags", {})
        h_lat, h_lon = float(point["lat"]), float(point["lon"])
        hospitals.append(
            CityHospital(
                id=f"osm-{el['type']}-{el['id']}",
                name=tags.get("name") or tags.get("name:en") or f"OSM {el['type']} {el['id']}",
                lat=h_lat,
                lon=h_lon,
                distance_m=round(haversine_m(lat, lon, h_lat, h_lon), 1),
                # OpenStreetMap does not record burn units; only the curated list does.
                burn_capable=False,
            )
        )
    hospitals.sort(key=lambda h: h.distance_m)
    return CityProfile(
        lat=lat,
        lon=lon,
        source="openstreetmap",
        covered=False,
        twin_id=None,
        radius_m=CITY_RADIUS_M,
        road_segments=roads,
        residents=None,
        hospital_radius_m=OSM_HOSPITAL_RADIUS_M,
        hospital_count=len(hospitals),
        hospitals=hospitals[:MAX_HOSPITALS],
        covered_areas=covered_areas(),
    )


def _query_overpass(http: httpx.Client, lat: float, lon: float) -> CityProfile | None:
    query = _overpass_query(lat, lon)
    for url in OVERPASS_URLS:
        try:
            resp = http.post(url, data={"data": query}, timeout=OVERPASS_TIMEOUT_S)
            resp.raise_for_status()
            return parse_overpass(lat, lon, resp.json())
        except (httpx.HTTPError, ValueError, KeyError, TypeError) as exc:
            log.warning("overpass lookup failed at %s: %s", httpx.URL(url).host, type(exc).__name__)
    return None


def osm_profile(http: httpx.Client, lat: float, lon: float) -> CityProfile:
    """Live OpenStreetMap profile of a point outside every twin. Never raises: when Overpass
    cannot be reached the profile has source "none" and empty figures."""
    key = (round(lat, 3), round(lon, 3))
    with _OSM_LOCK:
        if key in _OSM_CACHE:
            _OSM_CACHE.move_to_end(key)
            return _OSM_CACHE[key].model_copy(update={"lat": lat, "lon": lon})
    profile = _query_overpass(http, lat, lon)
    if profile is None:
        return uncovered(lat, lon)
    with _OSM_LOCK:
        _OSM_CACHE[key] = profile
        while len(_OSM_CACHE) > _OSM_CACHE_SIZE:
            _OSM_CACHE.popitem(last=False)
    return profile


def uncovered(lat: float, lon: float) -> CityProfile:
    return CityProfile(
        lat=lat,
        lon=lon,
        source="none",
        covered=False,
        twin_id=None,
        radius_m=CITY_RADIUS_M,
        road_segments=0,
        residents=None,
        hospital_radius_m=None,
        hospital_count=0,
        hospitals=[],
        covered_areas=covered_areas(),
    )
