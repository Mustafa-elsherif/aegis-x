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
    "Fictional exercise. A diesel tanker overturned and is on fire near the bridge, "
    "carrying 30,000 litres. About 20 people injured."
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
            trace = api.get(f"/api/v1/incidents/{run_id}/trace").json()
    agents = [
        {"name": n["name"], "ms": round((n["end"] - n["start"]) * 1000)} for n in trace["nodes"]
    ]
    state = run["state"]
    zones = state["hazard"]["zones"]
    exposure = {z["level"]: z for z in state["exposure"]["zones"]}
    plan = state["iap"]
    chosen = state["counterfactual_plans"][0]
    plate = {
        "pin": POINT,
        "report": TEXT,
        "record": {
            field: {"value": fact["value"], "status": fact["status"]}
            for field, fact in state["record"].items()
            if field in ("substance", "un_number", "quantity_m3", "casualties_reported")
        },
        "weather": state["conditions"],
        "hospitals": [
            {
                "name": a["name"],
                "name_en": a["name_en"],
                "lat": a["lat"],
                "lon": a["lon"],
                "patients": a["patients"],
                "minutes": round(a["travel_time_s"] / 60, 1),
            }
            for a in state["medical"]["assignments"]
        ],
        "routes": [
            {"to": r["to"], "patients": r["patients"], "path": r["path"]}
            for r in plan["response_routes"]
        ],
        "plans": [
            {
                "rank": p["rank"],
                "intervention": p["intervention"],
                "vehicles_entering_red": p["vehicles_entering_red"],
                "minutes_to_definitive_care": p["minutes_to_definitive_care"],
                "score": p["score"],
            }
            for p in state["counterfactual_plans"]
        ],
        "chosen": chosen["intervention"],
        "casualties": state["medical"]["casualties_planned"],
        "zones": zones,
        "closures": state["iap"]["closures"],
        "residents": {
            level: [round(z["population_low"]), round(z["population_high"])]
            for level, z in exposure.items()
        },
        "closed_segments": sum(z["closed_edge_count"] for z in exposure.values()),
        "gates": [v["status"] for v in state["verdicts"]],
        "agents": agents,
        "streets": streets,
    }
    OUT.write_text(json.dumps(plate, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(OUT, OUT.stat().st_size, "bytes")


if __name__ == "__main__":
    main()
