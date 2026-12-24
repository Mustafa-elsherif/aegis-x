"""Run the fictional exercise shown on the entry page and save what the solvers returned.

Everything runs offline against the installed Cairo twin, with fallback weather, so the
figure on the page is an actual engine result and can be produced again:

    uv run python scripts/exercise_plate.py
"""

from __future__ import annotations

import json
import tempfile
import time
from pathlib import Path

import httpx
from fastapi.testclient import TestClient

from aegis.api.app import create_app
from aegis.api.engine import Engine
from aegis.config import REPO_ROOT, Settings

POINT = {"lat": 30.05, "lon": 31.235}
TEXT = (
    "Fictional exercise. A diesel tanker overturned and is on fire near the bridge. "
    "About 20 people injured."
)
OUT = REPO_ROOT / "frontend" / "src" / "assets" / "exercise.json"


def main() -> None:
    with tempfile.TemporaryDirectory() as runs:
        settings = Settings(
            data_dir=REPO_ROOT / "data",
            runtime_dir=Path(runs),
            llm_offline=True,
            network_offline=True,
        )
        down = httpx.Client(transport=httpx.MockTransport(lambda r: httpx.Response(503)))
        with TestClient(create_app(settings, Engine(settings, http=down))) as api:
            report = {"text": TEXT, "lang": "en", **POINT}
            run_id = api.post("/api/v1/incidents", json={"reports": [report]}).json()["id"]
            for _ in range(600):
                run = api.get(f"/api/v1/incidents/{run_id}").json()
                if run["status"] != "running":
                    break
                time.sleep(0.2)
            streets = api.post("/api/v1/streets", json={**POINT, "radius_m": 1000}).json()
    state = run["state"]
    zones = state["hazard"]["zones"]
    exposure = {z["level"]: z for z in state["exposure"]["zones"]}
    plate = {
        "pin": POINT,
        "zones": zones,
        "closures": state["iap"]["closures"],
        "residents": {
            level: [round(z["population_low"]), round(z["population_high"])]
            for level, z in exposure.items()
        },
        "closed_segments": sum(z["closed_edge_count"] for z in exposure.values()),
        "gates": [v["status"] for v in state["verdicts"]],
        "streets": streets,
    }
    OUT.write_text(json.dumps(plate, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(OUT, OUT.stat().st_size, "bytes")


if __name__ == "__main__":
    main()
