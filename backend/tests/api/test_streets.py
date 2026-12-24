import math
from collections.abc import Iterator
from pathlib import Path

import httpx
import pytest
from fastapi.testclient import TestClient

from aegis.api.app import create_app
from aegis.api.engine import Engine
from aegis.api.streets import KINDS, StreetRequest, streets_around
from aegis.config import REPO_ROOT, Settings

CAIRO = {"lat": 30.05, "lon": 31.235}


@pytest.fixture(scope="module")
def api(tmp_path_factory: pytest.TempPathFactory) -> Iterator[TestClient]:
    """The server with the twins that ship in the repository."""
    runtime: Path = tmp_path_factory.mktemp("runs")
    settings = Settings(data_dir=REPO_ROOT / "data", runtime_dir=runtime, llm_offline=True)
    down = httpx.Client(transport=httpx.MockTransport(lambda r: httpx.Response(503)))
    with TestClient(create_app(settings, Engine(settings, http=down))) as client:
        yield client


def test_the_incident_is_drawn_on_the_streets_of_its_own_twin(api: TestClient) -> None:
    body = api.post("/api/v1/streets", json={**CAIRO, "radius_m": 800}).json()
    assert body["twin_id"] == "cairo"
    assert body["truncated"] is False
    assert "OpenStreetMap" in body["attribution"]
    assert len(body["streets"]) > 50
    for street in body["streets"]:
        points = list(zip(street["xy"][::2], street["xy"][1::2], strict=True))
        assert len(points) >= 2
        assert all(math.hypot(x, y) <= 800 * 1.05 + 2 for x, y in points)
    # The 6th October Bridge crosses the river inside this circle.
    assert any(s["bridge"] and s["name_ar"] for s in body["streets"])


def test_the_widest_roads_come_first_and_each_street_once(api: TestClient) -> None:
    streets = api.post("/api/v1/streets", json={**CAIRO, "radius_m": 1500}).json()["streets"]
    ranks = [KINDS.index(s["kind"]) for s in streets]
    assert ranks == sorted(ranks)
    ends = [frozenset({tuple(s["xy"][:2]), tuple(s["xy"][-2:])}) for s in streets]
    reversed_twins = sum(1 for e in set(ends) if ends.count(e) > 2)
    assert reversed_twins == 0


def test_a_wide_circle_says_when_lines_were_left_out(api: TestClient) -> None:
    body = api.post("/api/v1/streets", json={**CAIRO, "radius_m": 6000}).json()
    assert body["truncated"] is True
    assert len(body["streets"]) == 2500


def test_outside_the_installed_twins_the_answer_is_empty_not_invented(api: TestClient) -> None:
    body = api.post("/api/v1/streets", json={"lat": 38.7223, "lon": -9.1393}).json()
    assert body["twin_id"] is None
    assert body["streets"] == []


@pytest.mark.parametrize(
    "request_body",
    [
        {"lat": 95, "lon": 31.2},
        {"lat": 30.05, "lon": 200},
        {**CAIRO, "radius_m": 50},
        {**CAIRO, "radius_m": 60_000},
    ],
)
def test_impossible_requests_are_refused(api: TestClient, request_body: dict[str, float]) -> None:
    assert api.post("/api/v1/streets", json=request_body).status_code == 422


def test_no_twin_gives_an_empty_map() -> None:
    result = streets_around(None, StreetRequest(lat=0, lon=0))
    assert result.twin_id is None
    assert result.streets == []
