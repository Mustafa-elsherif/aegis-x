#!/usr/bin/env python3
"""
Evaluation runner for AEGIS X - runs all 5 reference incidents through the pipeline
and captures real measured metrics for the Evaluation screen.
"""

import json
import re
import time
from dataclasses import asdict, dataclass
from datetime import UTC, datetime
from pathlib import Path
from typing import Any
from zoneinfo import ZoneInfo

import yaml

from aegis.api.engine import Engine
from aegis.config import get_settings
from aegis.state.incident import Report


@dataclass
class EvaluationResult:
    incident_id: str
    incident_title: str
    success: bool
    total_latency_s: float
    gates_reached: list[str]
    gate_statuses: dict[str, str]
    hazard_zones: list[str]  # levels present
    casualties_planned: int
    hospitals_used: int
    communications_generated: bool
    languages_generated: list[str]
    errors: list[str]
    unresolved_items: int
    ledger_entries: int
    expected_class: str
    classified_class: str | None


def load_incident_yaml(path: Path) -> dict[str, Any]:
    with open(path, encoding="utf-8") as f:
        return yaml.safe_load(f)


def _clock(value: str) -> tuple[int, int] | None:
    match = re.search(r"(?<![\d:])(\d{1,2}):(\d{2})(?![\d:])", value)
    return (int(match[1]), int(match[2])) if match else None


def create_report_from_incident(incident: dict[str, Any]) -> Report:
    """The first call as a witness at the scene would make it: where, what they saw, and the
    injured count. The fact is the sourced timeline line named by `first_report`; the
    reference class label is never put in the text, so classification is not given away."""
    loc = incident["location"]
    timeline = incident["timeline"]
    entry = timeline[incident.get("first_report", 0)]

    # Local clock time of the first report, else the recorded start time, else local noon.
    clock = _clock(entry["time"])
    for figure in incident.get("key_figures", []):
        if clock is None and figure["name"] == "start_time":
            clock = _clock(figure["value"])
    hour, minute = clock or (12, 0)
    year, month, day = map(int, incident["date"].split("-"))
    local = datetime(year, month, day, hour, minute, tzinfo=ZoneInfo(incident["timezone"]))

    injured = next(
        (f["value"] for f in incident.get("key_figures", []) if f["name"] == "injured"), ""
    )
    count = re.search(r"\d[\d,]*", injured)
    text_ar = f"{loc['description']['ar']}. {entry['fact']['ar']}"
    if count:
        text_ar += f" {count[0].replace(',', '')} مصاب"

    return Report(
        text=text_ar,
        lang="ar",
        channel="call",
        lat=loc["lat"],
        lon=loc["lon"],
        received_at=local.astimezone(UTC),
    )


def run_incident_evaluation(engine: Engine, incident: dict[str, Any]) -> EvaluationResult:
    incident_id = incident["id"]
    incident_title = incident["title"]["en"]
    report = create_report_from_incident(incident)

    start_time = time.time()
    run_id = engine.submit([report], mode="live", reference_time=report.received_at)

    # Wait for completion with timeout
    max_wait = 180  # seconds
    errors = []
    gates_reached = []
    gate_statuses = {}
    hazard_zones = []
    casualties_planned = 0
    hospitals_used = 0
    communications_generated = False
    languages_generated = []
    unresolved_items = 0
    ledger_entries = 0
    classified_class: str | None = None

    try:
        for _ in range(max_wait * 4):
            run = engine.store.run(run_id)
            if run is None:
                time.sleep(0.25)
                continue

            status = run.get("status", "unknown")
            state = run.get("state", {}) or {}

            if status in ("done", "blocked", "failed"):
                # Extract metrics from final state
                verdicts = state.get("verdicts", [])
                for v in verdicts:
                    gate = v.get("gate", "")
                    if gate:
                        gates_reached.append(gate)
                        gate_statuses[gate] = v.get("status", "unknown")

                hazard = state.get("hazard", {})
                if hazard and hazard.get("zones"):
                    hazard_zones = [z.get("level", "") for z in hazard["zones"]]

                medical = state.get("medical", {})
                if medical:
                    casualties_planned = medical.get("casualties_planned", 0)
                    assignments = medical.get("assignments", [])
                    hospitals_used = len([a for a in assignments if a.get("patients", 0) > 0])

                communications = state.get("communications", {})
                if communications:
                    alerts = communications.get("public_alerts") or []
                    communications_generated = bool(alerts)
                    languages_generated = sorted(
                        {a.get("lang", "") for a in alerts if isinstance(a, dict)} - {""}
                    )

                # Count ledger entries
                ledger_entries = len(engine.store.ledger_entries(run_id))

                # Items the guardian left unresolved (not a count of unsupported claims)
                unresolved = state.get("unresolved", [])
                unresolved_items = len(unresolved) if unresolved else 0

                record = state.get("record") or {}
                classified_class = (record.get("incident_class") or {}).get("value")

                break

            time.sleep(0.25)
        else:
            errors.append(f"Timeout after {max_wait}s")

    except Exception as e:
        errors.append(str(e))

    total_latency = time.time() - start_time

    return EvaluationResult(
        incident_id=incident_id,
        incident_title=incident_title,
        success=len(errors) == 0,
        total_latency_s=round(total_latency, 1),
        gates_reached=gates_reached,
        gate_statuses=gate_statuses,
        hazard_zones=hazard_zones,
        casualties_planned=casualties_planned,
        hospitals_used=hospitals_used,
        communications_generated=communications_generated,
        languages_generated=languages_generated,
        errors=errors,
        unresolved_items=unresolved_items,
        ledger_entries=ledger_entries,
        expected_class=incident["class"],
        classified_class=classified_class,
    )


def main():
    print("=" * 60)
    print("AEGIS X Evaluation Runner")
    print("=" * 60)

    # Load all reference incidents
    incidents_dir = Path(__file__).parent.parent.parent / "data" / "incidents"
    incident_files = sorted(incidents_dir.glob("*.yaml"))

    incidents = []
    for f in incident_files:
        incident = load_incident_yaml(f)
        incidents.append(incident)
        print(f"Loaded: {incident['id']} - {incident['title']['en']}")

    print(f"\nTotal incidents: {len(incidents)}")

    # Start engine
    print("\nStarting engine...")
    settings = get_settings()
    engine = Engine(settings)
    engine.start()

    # Wait for twin to load
    print("Waiting for twin to load...")
    for _ in range(60):
        status = engine.twin_status
        print(f"  Twin status: {status}")
        if status == "ready":
            break
        if status.startswith("failed"):
            print("Twin failed to load!")
            return
        time.sleep(1)
    else:
        print("Twin load timeout!")
        return

    print("Twin ready. Starting evaluations...\n")

    results = []
    for incident in incidents:
        print(f"Running: {incident['id']}...")
        result = run_incident_evaluation(engine, incident)
        results.append(result)

        print(f"  Latency: {result.total_latency_s}s")
        print(f"  Gates: {result.gates_reached}")
        print(f"  Gate statuses: {result.gate_statuses}")
        print(f"  Hazard zones: {result.hazard_zones}")
        print(f"  Casualties planned: {result.casualties_planned}")
        print(f"  Hospitals used: {result.hospitals_used}")
        print(f"  Communications: {result.communications_generated}")
        print(f"  Languages: {result.languages_generated}")
        print(f"  Class: expected {result.expected_class}, got {result.classified_class}")
        print(f"  Unresolved items: {result.unresolved_items}")
        print(f"  Ledger entries: {result.ledger_entries}")
        if result.errors:
            print(f"  Errors: {result.errors}")
        print()

    # Wait for executor to drain
    print("Waiting for executor to drain...")
    for _ in range(60):
        active = sum(1 for t in engine.executor._threads if t.is_alive())
        if active == 0:
            break
        time.sleep(1)

    # Shutdown
    engine.executor.shutdown(wait=True)
    print("Executor shutdown complete")

    # Summary
    print("=" * 60)
    print("EVALUATION SUMMARY")
    print("=" * 60)

    all_success = all(r.success for r in results)
    avg_latency = sum(r.total_latency_s for r in results) / len(results)
    all_gates_pass = all(all(s == "pass" for s in r.gate_statuses.values()) for r in results)
    total_unresolved = sum(r.unresolved_items for r in results)
    correct = sum(1 for r in results if r.classified_class == r.expected_class)
    accuracy = correct / len(results)

    print(f"All incidents successful: {all_success}")
    print(f"Average latency: {avg_latency:.1f}s")
    print(f"All gates passed: {all_gates_pass}")
    print(f"Classification: {correct}/{len(results)} correct ({accuracy:.0%})")
    print(f"Total unresolved items: {total_unresolved}")

    output = {
        "timestamp": datetime.now(UTC).isoformat(),
        "summary": {
            "all_success": all_success,
            "avg_latency_s": round(avg_latency, 1),
            "all_gates_pass": all_gates_pass,
            "classification_correct": correct,
            "classification_total": len(results),
            "classification_accuracy": round(accuracy, 3),
            "total_unresolved_items": total_unresolved,
        },
        "results": [asdict(r) for r in results],
    }

    out_path = Path(__file__).resolve().parent.parent / "evaluation_results.json"
    with open(out_path, "w", encoding="utf-8") as f:
        json.dump(output, f, indent=2, ensure_ascii=False)

    print()
    print(f"Results saved to {out_path}")


if __name__ == "__main__":
    main()
