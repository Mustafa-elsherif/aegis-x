import math
from pathlib import Path

import pytest
from shapely.geometry import Point

from aegis.twin.network import OutsideCoverage, RoadNetwork, Snap


def test_snap_returns_nearest_node_and_distance(tiny_twin_dir: Path) -> None:
    net = RoadNetwork.load(tiny_twin_dir)
    snap = net.snap(30.1001, 31.2101)
    assert isinstance(snap, Snap)
    assert snap.node_id == 2
    assert snap.distance_m == pytest.approx(14.6, abs=1.0)


def test_snap_outside_coverage_reports_distance(tiny_twin_dir: Path) -> None:
    result = RoadNetwork.load(tiny_twin_dir).snap(30.10, 31.50)
    assert isinstance(result, OutsideCoverage)
    assert result.reason == "outside_twin"
    assert result.distance_m == pytest.approx(26_000, rel=0.05)


def test_snap_far_from_any_road_is_not_silently_snapped(tiny_twin_dir: Path) -> None:
    result = RoadNetwork.load(tiny_twin_dir).snap(30.129, 31.191, max_snap_m=500)
    assert isinstance(result, OutsideCoverage)
    assert result.reason == "no_road_nearby"
    assert result.distance_m > 500


def test_route_takes_fastest_parallel_edge(tiny_twin_dir: Path) -> None:
    route = RoadNetwork.load(tiny_twin_dir).route(1, 3)
    assert route is not None
    assert route.travel_time_s == pytest.approx(144.0)
    assert route.node_ids == [1, 2, 3]
    assert route.length_m == pytest.approx(2360.0)


def test_route_avoids_blocked_edges(tiny_twin_dir: Path) -> None:
    net = RoadNetwork.load(tiny_twin_dir)
    route = net.route(1, 3, blocked=net.edges_intersecting(Point(31.215, 30.105).buffer(0.001)))
    assert route is not None
    assert route.node_ids == [1, 4, 3]
    assert route.travel_time_s == pytest.approx(200.0)


def test_route_unreachable_returns_none(tiny_twin_dir: Path) -> None:
    assert RoadNetwork.load(tiny_twin_dir).route(3, 1) is None


def test_travel_times_from_one_source(tiny_twin_dir: Path) -> None:
    times = RoadNetwork.load(tiny_twin_dir).travel_times_from(1, [2, 3, 4])
    assert times[2] == pytest.approx(43.2)
    assert times[3] == pytest.approx(144.0)
    assert math.isinf(RoadNetwork.load(tiny_twin_dir).travel_times_from(3, [1])[1])


def test_edges_intersecting_returns_edge_rows(tiny_twin_dir: Path) -> None:
    net = RoadNetwork.load(tiny_twin_dir)
    hit = net.edges_intersecting(Point(31.205, 30.10).buffer(0.0005))
    assert sorted(net.edge_attr(i)["key"] for i in hit) == [0, 1]
    assert net.edge_attr(hit[0])["name_ar"] == "الطريق الدائري"


def test_runtime_files_keep_edge_endpoints(tiny_twin_dir: Path) -> None:
    net = RoadNetwork.load(tiny_twin_dir)
    assert (tiny_twin_dir / "edges.arrow").is_file()
    coords = list(net.edge_geometry(0).coords)
    assert coords[0] == (31.20, 30.10)
    assert coords[-1] == (31.21, 30.10)
