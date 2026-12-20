from itertools import permutations

import networkx as nx
import pytest
from fastapi.testclient import TestClient

from aegis.api.practice import EDGES, Crossing, Entrance, rank, solve
from tests.api.test_incidents import REPORT, api, wait_done  # noqa: F401


@pytest.mark.parametrize(
    ("entry", "road", "a", "b", "stable", "ask"),
    [
        ("E", "open", [900], [1300], "A", None),
        ("E", "closed", [2400], [1300], "B", None),
        ("E", "?", [900, 2400], [1300], None, "crossing"),
        ("W", "open", [600], [1600], "A", None),
        ("W", "closed", [600], [2220], "A", None),
        ("W", "?", [600], [1600, 2220], "A", None),
        ("?", "open", [600, 900], [1300, 1600], "A", None),
        ("?", "closed", [600, 2400], [1300, 2220], None, "entrance"),
        ("?", "?", [600, 900, 2400], [1300, 1600, 2220], None, "entrance"),
    ],
)
def test_matrix(
    entry: Entrance, road: Crossing, a: list[int], b: list[int], stable: str | None, ask: str | None
) -> None:
    outcome = solve(entry, road)
    assert (outcome.stable, outcome.question) == (stable, ask)
    for base, distances in (("A", a), ("B", b)):
        assert {r.paths[base].metres for r in outcome.scenarios} == set(distances)


def test_topology() -> None:
    for a, b, c in permutations("XYZ"):
        graph = nx.DiGraph()
        graph.add_weighted_edges_from([(a, c, 11), (b, c, 11), (c, a, 2)], weight="metres")
        assert rank(graph, (a, b), c)[1] == sorted([a, b])
        graph[a][c]["metres"] = 50
        assert rank(graph, (a, b), c)[1] == [b]
        assert rank(graph, (a, c), b)[1] == []
    graph = nx.Graph()
    graph.add_weighted_edges_from(EDGES, weight="metres")
    graph.remove_edges_from([("W", "E"), ("S", "T")])
    paths, first = rank(graph, ("A", "B"), "E")
    assert first == ["B"]
    assert paths["A"].metres is None


def test_practice_is_private(api: TestClient) -> None:  # noqa: F811
    body = {
        "revision": 4,
        "entrance": "E",
        "second": "W",
        "crossing": "closed",
        "alternative": "open",
    }
    response = api.post("/api/v1/practice/review", json=body).json()
    assert response["dispute"]
    assert response["baseline"]["stable"] is None
    assert response["alternative"]["stable"] == "A"
    assert api.post("/api/v1/practice/review", json={**body, "photo_id": "123"}).status_code == 422
    trace = api.post("/api/v1/practice/trace", json=body).json()
    assert trace["verdicts"][0]["status"] == "block"
    assert "guardian" in {r["producer"] for r in trace["ledger"]}
    assert api.get("/api/v1/incidents/" + trace["ledger"][0]["id"]).status_code == 404


def test_private_decision(api: TestClient) -> None:  # noqa: F811
    run = api.post("/api/v1/incidents", json={"reports": [REPORT]}).json()["id"]
    state = wait_done(api, run)["state"]
    url = f"/api/v1/incidents/{run}"
    plan = state["counterfactual_plans"][0]["intervention"]
    body = {"revision": 0, "decision": "approve", "note": "plan:" + plan}
    response = api.post(url + "/decision", json=body)
    assert response.status_code == 200
    assert api.post(url + "/decision", json=body).json() == response.json()
    assert api.get(url + "/decision").json() == response.json()
    assert api.post(url + "/decision", json={**body, "decision": "reject"}).status_code == 409
    api.cookies.clear()
    for suffix in ("", "/ledger", "/events", "/decision", "/trace", "/what-if", "/iap.pdf"):
        assert api.get(url + suffix).status_code == 404
    assert api.post(url + "/decision", json=body).status_code == 404
