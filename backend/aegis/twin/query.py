"""Queries on a loaded twin: zone geometry, facilities and population inside a zone."""

from __future__ import annotations

import math
from dataclasses import dataclass
from pathlib import Path

import h3
import pyarrow.parquet as pq
import shapely
from shapely.geometry import Point, Polygon

from aegis.physics.types import ZoneRing
from aegis.twin.artifacts import FACILITIES_FILE, POPULATION_FILE
from aegis.twin.network import M_PER_DEG_LAT, M_PER_DEG_LON_EQUATOR, RoadNetwork

H3_RESOLUTION = 9


def local_to_lonlat(lat0: float, lon0: float, east_m: float, north_m: float) -> tuple[float, float]:
    m_lon = M_PER_DEG_LON_EQUATOR * math.cos(math.radians(lat0))
    return lon0 + east_m / m_lon, lat0 + north_m / M_PER_DEG_LAT


def zone_polygon(lat: float, lon: float, zone: ZoneRing, *, segments: int = 72) -> Polygon | None:
    """Zone outline in WGS84 lon/lat: the model's own outline if it has one, else a circle
    of the zone distance around the source."""
    if zone.polygon_local:
        ring = [local_to_lonlat(lat, lon, e, n) for e, n in zone.polygon_local]
        poly = Polygon(ring)
        return poly if poly.is_valid else shapely.make_valid(poly).convex_hull
    if not zone.distance_m:
        return None
    ring = [
        local_to_lonlat(
            lat,
            lon,
            zone.distance_m * math.sin(2 * math.pi * i / segments),
            zone.distance_m * math.cos(2 * math.pi * i / segments),
        )
        for i in range(segments)
    ]
    return Polygon(ring)


@dataclass(frozen=True)
class Facility:
    fac_id: str
    kind: str
    name: str
    name_ar: str
    name_en: str
    lat: float
    lon: float


@dataclass(frozen=True)
class PopulationRange:
    low: float
    central: float
    high: float
    cells: int


class Twin:
    def __init__(
        self,
        root: Path,
        network: RoadNetwork,
        facilities: list[Facility],
        population: dict[str, tuple[float, float, float]],
    ) -> None:
        self.root = root
        self.network = network
        self.facilities = facilities
        self.population = population

    @classmethod
    def load(cls, root: Path) -> Twin:
        network = RoadNetwork.load(root)
        facilities = []
        for row in pq.read_table(root / FACILITIES_FILE).to_pylist():
            point = shapely.from_wkb(row["geometry"])
            facilities.append(
                Facility(
                    fac_id=row["fac_id"],
                    kind=row["kind"],
                    name=row.get("name") or "",
                    name_ar=row.get("name_ar") or "",
                    name_en=row.get("name_en") or "",
                    lat=float(point.y),
                    lon=float(point.x),
                )
            )
        table = pq.read_table(root / POPULATION_FILE)
        population = {
            cell: (float(lo), float(mid), float(hi))
            for cell, lo, mid, hi in zip(
                table.column("h3").to_pylist(),
                table.column("pop_low").to_pylist(),
                table.column("pop_central").to_pylist(),
                table.column("pop_high").to_pylist(),
                strict=True,
            )
        }
        return cls(root, network, facilities, population)

    def facilities_within(self, polygon: Polygon, kinds: set[str] | None = None) -> list[Facility]:
        return [
            f
            for f in self.facilities
            if (kinds is None or f.kind in kinds) and polygon.contains(Point(f.lon, f.lat))
        ]

    def population_within(self, polygon: Polygon) -> PopulationRange:
        """Sum of WorldPop H3 r9 cells whose centre lies inside the polygon. Cells are about
        0.1 km2, so zones smaller than a cell fall back to the cell at the zone centre,
        scaled by the zone's share of the cell area."""
        shape = h3.LatLngPoly([(lat, lon) for lon, lat in polygon.exterior.coords[:-1]])
        cells = h3.polygon_to_cells(shape, H3_RESOLUTION)
        if not cells:
            centre = polygon.centroid
            cell = h3.latlng_to_cell(centre.y, centre.x, H3_RESOLUTION)
            share = min(1.0, _area_m2(polygon) / (h3.cell_area(cell, unit="m^2")))
            lo, mid, hi = self.population.get(cell, (0.0, 0.0, 0.0))
            return PopulationRange(lo * share, mid * share, hi * share, 0)
        totals = [0.0, 0.0, 0.0]
        for cell in cells:
            values = self.population.get(cell)
            if values:
                for i in range(3):
                    totals[i] += values[i]
        return PopulationRange(totals[0], totals[1], totals[2], len(cells))


def _area_m2(polygon: Polygon) -> float:
    lat0 = polygon.centroid.y
    m_lon = M_PER_DEG_LON_EQUATOR * math.cos(math.radians(lat0))
    return float(polygon.area * m_lon * M_PER_DEG_LAT)
