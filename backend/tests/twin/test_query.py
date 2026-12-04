from pathlib import Path

import pytest
from shapely.geometry import Point

from aegis.physics.types import ZoneRing
from aegis.twin.query import Twin, local_to_lonlat, zone_polygon


def test_local_offsets_convert_to_degrees() -> None:
    lon, lat = local_to_lonlat(30.0, 31.0, 0.0, 1105.4)
    assert lat == pytest.approx(30.01, abs=1e-6)
    assert lon == pytest.approx(31.0)


def test_circle_zone_contains_points_inside_radius() -> None:
    zone = ZoneRing(level="red", threshold=10.0, threshold_unit="kW/m2", distance_m=500.0)
    poly = zone_polygon(30.1, 31.2, zone)
    assert poly is not None
    inside = local_to_lonlat(30.1, 31.2, 0.0, 450.0)
    outside = local_to_lonlat(30.1, 31.2, 0.0, 550.0)
    assert poly.contains(Point(*inside))
    assert not poly.contains(Point(*outside))


def test_plume_zone_uses_model_outline() -> None:
    zone = ZoneRing(
        level="yellow",
        threshold=0.5,
        threshold_unit="ppm",
        distance_m=1000.0,
        polygon_local=[(0, 0), (50, -500), (0, -1000), (-50, -500)],
    )
    poly = zone_polygon(30.1, 31.2, zone)
    assert poly is not None
    assert poly.contains(Point(*local_to_lonlat(30.1, 31.2, 0.0, -500.0)))
    assert not poly.contains(Point(*local_to_lonlat(30.1, 31.2, 0.0, 500.0)))


def test_facilities_and_population_within(tiny_twin_dir: Path) -> None:
    twin = Twin.load(tiny_twin_dir)
    zone = ZoneRing(level="red", threshold=1.0, threshold_unit="psi", distance_m=800.0)
    poly = zone_polygon(30.105, 31.205, zone)
    assert poly is not None
    assert [f.fac_id for f in twin.facilities_within(poly, {"hospital"})] == ["osm-node-9"]
    pop = twin.population_within(poly)
    assert (pop.low, pop.central, pop.high) == (100.0, 200.0, 300.0)
    small = zone_polygon(
        30.105, 31.205, ZoneRing(level="red", threshold=1.0, threshold_unit="psi", distance_m=20.0)
    )
    assert small is not None
    tiny = twin.population_within(small)
    assert 0 < tiny.central < 200.0
