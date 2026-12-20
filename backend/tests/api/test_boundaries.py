from datetime import UTC, datetime, timedelta
from uuid import uuid4

import pytest
from fastapi.testclient import TestClient

from aegis.api.partners import LocalReview, SandboxRequest
from tests.api.test_incidents import api  # noqa: F401


def test_no_partner_channel(api: TestClient) -> None:  # noqa: F811
    assert api.get("/api/v1/partners").json() == {
        "enabled": False,
        "channel": "none",
        "receipt": False,
    }
    local = LocalReview()
    draft = SandboxRequest(
        destination="local-test",
        key=uuid4(),
        revision=1,
        approved=True,
        consent=True,
        expires=datetime.now(UTC) + timedelta(minutes=2),
    )
    assert local.review(draft) == "reconcile"
    assert local.review(draft) == "reconcile"
    assert len(local.audit) == 2
    for update in (
        {"approved": False},
        {"consent": False},
        {"expires": datetime.now(UTC)},
        {"revision": 2},
    ):
        with pytest.raises(ValueError, match="revision"):
            local.review(draft.model_copy(update=update))


def test_lookup_missing_and_invalid(api: TestClient) -> None:  # noqa: F811
    url = "/api/v1/directory"
    reading = {"category": "hospital", "lat": 0, "lon": 0}
    api.app.state.engine.twin()  # type: ignore[attr-defined]
    assert api.post(url, json=reading).json() == {"source": None, "rows": []}
    assert api.post(url, json={**reading, "lat": 120}).status_code == 422
    assert api.post(url, json={**reading, "category": "other"}).status_code == 422


def test_geographic_lookup(api: TestClient) -> None:  # noqa: F811
    twin = api.app.state.engine.twin()  # type: ignore[attr-defined]
    hospital = next(x for x in twin.facilities if x.kind == "hospital")
    response = api.post(
        "/api/v1/directory",
        json={"lat": hospital.lat, "lon": hospital.lon, "category": "hospital", "network": True},
    )
    assert response.status_code == 200
    assert response.json()["rows"][0]["distance"] == 0
    assert "no-store" in response.headers["cache-control"]
