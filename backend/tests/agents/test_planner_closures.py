"""Closure points must sit inside the red cordon, where the Guardian's third gate checks them."""

from typing import Any, cast

from shapely.geometry import LineString, Point, box

from aegis.agents.planner import _build_closures

RED = box(36.10, 34.58, 36.12, 34.60)


class _Network:
    def __init__(self, edges: dict[int, tuple[LineString, dict[str, Any]]]) -> None:
        self.edges = edges

    def edge_attr(self, row: int) -> dict[str, Any]:
        return self.edges[row][1]

    def edge_geometry(self, row: int) -> LineString:
        return self.edges[row][0]


def _closures(edges: dict[int, tuple[LineString, dict[str, Any]]]) -> list[dict[str, Any]]:
    return _build_closures(cast(Any, _Network(edges)), list(edges), RED)


def test_closure_points_fall_inside_the_cordon() -> None:
    crossing = LineString([(36.09, 34.59), (36.13, 34.59)])
    closures = _closures({1: (crossing, {"name": "Akkar Road", "highway": "primary"})})
    assert len(closures) == 1
    c = closures[0]
    assert RED.intersects(Point(c["lon"], c["lat"]))
    assert c["road_name"] == "Akkar Road"


def test_a_link_that_only_grazes_the_edge_is_passed_over() -> None:
    # Touches the cordon at its west edge only: nothing inside to shut.
    grazing = LineString([(36.08, 34.59), (36.10, 34.59)])
    outside = LineString([(36.20, 34.70), (36.21, 34.71)])
    closures = _closures(
        {
            1: (grazing, {"name": "Edge Road", "highway": "secondary"}),
            2: (outside, {"name": "Far Road", "highway": "secondary"}),
        }
    )
    assert closures == []


def test_one_closure_per_named_road() -> None:
    a = LineString([(36.105, 34.57), (36.105, 34.61)])
    b = LineString([(36.115, 34.57), (36.115, 34.61)])
    closures = _closures(
        {
            1: (a, {"name": "Coastal Road", "highway": "trunk"}),
            2: (b, {"name": "Coastal Road", "highway": "trunk"}),
        }
    )
    assert [c["edge_id"] for c in closures] == [1]
