from datetime import UTC, datetime, timedelta

from fastapi.testclient import TestClient

from tests.api.test_incidents import REPORT, api, wait_done  # noqa: F401


def test_redacted_revision(api: TestClient) -> None:  # noqa: F811
    url = "/api/v1/review"
    now = datetime.now(UTC)
    base = {"received": now.isoformat(), "known": True, "source": "seen", "version": 1}
    photo = {**base, "source": "vision", "observed": (now - timedelta(minutes=12)).isoformat()}
    before = {"revision": 1, "claims": {"place": base, "photoResult": photo}, "pin": True}
    after = {
        "revision": 2,
        "claims": {"place": {**base, "version": 2}, "photoResult": photo},
        "disputed": True,
    }
    result = api.post(url, json={"previous": before, "current": after})
    assert result.status_code == 200
    data = result.json()
    by_field = {x["field"]: x for x in data["evidence"]}
    outputs = {x["product"]: x for x in data["outputs"]}
    assert by_field["photoResult"]["status"] == "expired"
    assert outputs["photoResult"]["changed"] == []
    assert outputs["directory"]["changed"] == ["place"]
    assert outputs["directory"]["review"] == ["place"]
    assert outputs["directory"]["depends_on"] == [by_field["place"]["id"]]
    assert api.post(url, json={"current": before, "previous": after}).status_code == 409
    assert api.post(url, json={"current": {**after, "text": "private"}}).status_code == 422
    assert api.post(url, json={"current": {**after, "lat": 30.1}}).status_code == 422
    assert api.get(url).status_code == 404  # Stateless endpoint has no stored resource.


def test_secondary_obstruction(api: TestClient) -> None:  # noqa: F811
    url = "/api/v1/practice/review"
    case = {
        "revision": 3,
        "entrance": "E",
        "crossing": "closed",
        "alternative": "closed",
        "blocked": "ST",
    }
    response = api.post(url, json=case).json()
    assert response["baseline"]["scenarios"][0]["paths"]["A"]["metres"] == 2400
    assert response["alternative"]["scenarios"][0]["paths"]["A"]["metres"] is None
    assert response["alternative"]["stable"] == "B"
    assert api.post(url, json={**case, "blocked": "XX"}).status_code == 422


def test_local_city_privacy_and_discard(api: TestClient) -> None:  # noqa: F811
    prefix = "/api/v1"
    point = {"lat": 38.7223, "lon": -9.1393}
    response = api.post(prefix + "/city", json=point)
    assert response.json()["source"] == "none"
    assert api.post(prefix + "/city", json={**point, "lat": 95}).status_code == 422
    run = api.post(prefix + "/incidents", json={"reports": [REPORT]}).json()["id"]
    wait_done(api, run)
    path = prefix + "/incidents/" + run
    data = api.get(path + "/what-if").json()
    assert len(data["stress"]) == 4
    for case in data["stress"]:
        assert case["scores"][case["removed"]] == case["scores"]["baseline"]
        assert all(case["scores"][k] == min(case["scores"].values()) for k in case["first"])
    assert api.delete(path).status_code == 204
    for suffix in ("", "/ledger", "/trace", "/decision", "/events"):
        assert api.get(path + suffix).status_code == 404


def test_expiry_preserves_archives() -> None:
    from aegis.ledger.store import RunStore

    store = RunStore(":memory:")
    store.create_run("new", {"retention": "session"})
    store.create_run("archive", {})
    store.save_event("new", "run.finished", {})
    for key in ("new", "archive"):
        store.finish_run(key, "done", {})
    now = datetime.now(UTC)
    store.expire(now + timedelta(minutes=55))
    assert store.run("new")
    store.expire(now + timedelta(minutes=65))
    assert store.run("archive")
    assert store.run("new") is None
    assert store.events_since("new", 0) == []
