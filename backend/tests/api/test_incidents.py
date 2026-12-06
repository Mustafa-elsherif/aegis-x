import shutil
import time
from collections.abc import Iterator
from pathlib import Path
from typing import Any

import httpx
import pytest
from fastapi.testclient import TestClient

from aegis.api.app import create_app
from aegis.api.engine import Engine
from aegis.config import REPO_ROOT, Settings


@pytest.fixture
def api(tmp_path: Path, tiny_twin_dir: Path) -> Iterator[TestClient]:
    data = tmp_path / "data"
    shutil.copytree(tiny_twin_dir, data / "twin" / "tiny")
    shutil.copytree(REPO_ROOT / "data" / "incidents", data / "incidents")
    static = tmp_path / "static"
    static.mkdir()
    (static / "index.html").write_text("<!doctype html>", encoding="utf-8")
    settings = Settings(
        data_dir=data,
        static_dir=static,
        runtime_dir=tmp_path / "runs",
        twin_id="tiny",
        llm_offline=True,
        runs_per_ip_per_minute=3,
    )
    down = httpx.Client(transport=httpx.MockTransport(lambda r: httpx.Response(503)))
    with TestClient(create_app(settings, Engine(settings, http=down))) as client:
        yield client


def wait_done(api: TestClient, run_id: str) -> dict[str, Any]:
    for _ in range(100):
        run = api.get(f"/api/v1/incidents/{run_id}").json()
        if run["status"] != "running":
            return run  # type: ignore[no-any-return]
        time.sleep(0.1)
    raise AssertionError("run did not finish")


REPORT = {"text": "Diesel tanker fire on the ring road", "lang": "en", "lat": 30.105, "lon": 31.205}


def test_incident_runs_and_streams_events(api: TestClient) -> None:
    resp = api.post("/api/v1/incidents", json={"reports": [REPORT]})
    assert resp.status_code == 202
    run_id = resp.json()["id"]
    run = wait_done(api, run_id)
    assert run["status"] == "done"
    assert run["state"]["record"]["substance"]["value"] == "diesel"
    stream = api.get(f"/api/v1/incidents/{run_id}/events").text
    assert "event: run.started" in stream
    assert "event: node.finished" in stream
    assert stream.rstrip().splitlines()[-2] == "event: run.finished"
    ledger = api.get(f"/api/v1/incidents/{run_id}/ledger").json()
    assert ledger[0]["kind"] == "report"
    assert any(e["kind"] == "verdict" for e in ledger)


def test_events_resume_after_last_event_id(api: TestClient) -> None:
    run_id = api.post("/api/v1/incidents", json={"reports": [REPORT]}).json()["id"]
    wait_done(api, run_id)
    full = api.get(f"/api/v1/incidents/{run_id}/events").text
    resumed = api.get(f"/api/v1/incidents/{run_id}/events", headers={"Last-Event-ID": "3"}).text
    assert "id: 1\n" in full
    assert "id: 1\n" not in resumed
    assert "id: 4\n" in resumed


def test_blocked_run_without_location(api: TestClient) -> None:
    run_id = api.post(
        "/api/v1/incidents", json={"reports": [{"text": "fire", "lang": "en"}]}
    ).json()["id"]
    assert wait_done(api, run_id)["status"] == "blocked"


def test_validation_rate_limit_and_size(api: TestClient) -> None:
    assert api.post("/api/v1/incidents", json={"reports": []}).status_code == 422
    assert (
        api.post("/api/v1/incidents", json={"reports": [REPORT], "mode": "replay"}).status_code
        == 422
    )
    for _ in range(3):
        api.post("/api/v1/incidents", json={"reports": [REPORT]})
    assert api.post("/api/v1/incidents", json={"reports": [REPORT]}).status_code == 429
    big = {"reports": [{"text": "x" * 300_000}]}
    assert api.post("/api/v1/incidents", json=big).status_code == 413
    assert api.get("/api/v1/incidents/nope").status_code == 404


def test_reference_incidents(api: TestClient) -> None:
    listing = api.get("/api/v1/reference-incidents").json()
    assert {i["id"] for i in listing} >= {"warraq-2026", "ramses-2019"}
    one = api.get("/api/v1/reference-incidents/warraq-2026").json()
    assert one["timeline"]
    assert api.get("/api/v1/reference-incidents/..%2Fsecrets").status_code == 404


def test_city_profile_reports_real_twin_figures(api: TestClient) -> None:
    body = api.get("/api/v1/city", params={"lat": 30.11, "lon": 31.21}).json()
    assert body["source"] == "twin"
    assert body["covered"] is True
    assert body["twin_id"] == "tiny"
    assert body["road_segments"] > 0
    assert body["residents"] >= 0
    assert [h["id"] for h in body["hospitals"]] == ["osm-node-9"]
    assert body["hospital_count"] == 1
    assert body["hospitals"][0]["distance_m"] >= 0


def test_city_outside_every_twin_does_not_borrow_another_city(api: TestClient) -> None:
    # Lisbon is outside the tiny twin and the test's Overpass is down.
    body = api.get("/api/v1/city", params={"lat": 38.7223, "lon": -9.1393}).json()
    assert body["covered"] is False
    assert body["source"] == "none"
    assert body["twin_id"] is None
    assert body["residents"] is None
    assert body["hospitals"] == []


def test_city_rejects_out_of_range_coordinates(api: TestClient) -> None:
    assert api.get("/api/v1/city", params={"lat": 95, "lon": 31.21}).status_code == 422


def test_iap_pdf_follows_the_requested_language(api: TestClient) -> None:
    run_id = api.post("/api/v1/incidents", json={"reports": [REPORT]}).json()["id"]
    wait_done(api, run_id)
    en = api.get(f"/api/v1/incidents/{run_id}/iap.pdf", params={"lang": "en"})
    assert en.status_code == 200
    assert en.headers["content-type"] == "application/pdf"
    assert b"/Lang (en)" in en.content
    ar = api.get(f"/api/v1/incidents/{run_id}/iap.pdf")
    assert b"/Lang (ar)" in ar.content
    eg = api.get(f"/api/v1/incidents/{run_id}/iap.pdf", params={"lang": "ar-EG"})
    assert b"/Lang (ar)" in eg.content
    bad = api.get(f"/api/v1/incidents/{run_id}/iap.pdf", params={"lang": "../../x"})
    assert bad.status_code == 422
