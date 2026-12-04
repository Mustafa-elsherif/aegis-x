"""Guardian gate checks. Each check returns reasons; no reasons means pass."""

from __future__ import annotations

import itertools
from typing import Any

from aegis.ledger.ledger import Ledger
from aegis.physics.substances import BY_KEY, BY_UN
from aegis.state.incident import (
    Exposure,
    GateStatus,
    HazardAssessment,
    IncidentRecord,
    MedicalPlan,
    Verdict,
)
from aegis.twin.network import OutsideCoverage, RoadNetwork

MAX_ZONE_M = 20_000.0


def _sources_exist(record: IncidentRecord, ledger: Ledger, report_ids: set[str]) -> list[str]:
    reasons = []
    for name, fact in record:
        for source in fact.sources:
            if source not in ledger and source not in report_ids:
                reasons.append(f"{name}: source {source} is not in the ledger")
    return reasons


def gate1(
    record: IncidentRecord,
    ledger: Ledger,
    network: RoadNetwork,
    report_ids: set[str],
    attempt: int,
) -> tuple[Verdict, set[str]]:
    """Checks the Incident Record. Returns the verdict and the fields to drop on return."""
    reasons: list[str] = []
    drop: set[str] = set()
    status: GateStatus = "pass"

    location = record.location.effective
    if location is None:
        reasons.append("location unknown: ask the caller or drop a pin on the map")
        status = "block"
    else:
        snap = network.snap(location.lat, location.lon)
        if isinstance(snap, OutsideCoverage):
            km = snap.distance_m / 1000
            reasons.append(
                f"location outside the Greater Cairo twin ({snap.reason}, {km:.1f} km away)"
            )
            status = "block"

    substance = record.substance.effective
    if substance is not None and substance not in BY_KEY:
        reasons.append(f"substance {substance!r} is not in the closed substance table")
        drop.add("substance")
    un = record.un_number.effective
    if un is not None and un not in BY_UN:
        reasons.append(f"UN number {un} is not in the closed substance table")
        drop.add("un_number")
    if (
        substance in BY_KEY
        and un in BY_UN
        and record.un_number.status != "conflicting"
        and BY_UN[un].key != substance
        and BY_UN[un].erg_guide != BY_KEY[substance].erg_guide
    ):
        reasons.append(f"UN number {un} does not match substance {substance}")
        drop.add("un_number")
    for name in ("quantity_m3", "quantity_kg", "casualties_reported", "vehicles_involved"):
        value = getattr(record, name).effective
        if value is not None and value < 0:
            reasons.append(f"{name} is negative")
            drop.add(name)

    source_reasons = _sources_exist(record, ledger, report_ids)
    reasons += source_reasons
    if source_reasons and status == "pass":
        status = "return"
    if drop and status == "pass":
        status = "return"
    verdict = Verdict(
        gate="gate1",
        status=status,
        attempt=attempt,
        reasons=reasons,
        checked_ids=[s for _, f in record for s in f.sources],
    )
    return verdict, drop


def gate2(
    hazard: HazardAssessment, exposure: Exposure, medical: MedicalPlan, attempt: int
) -> Verdict:
    reasons: list[str] = []
    for result in hazard.results:
        distances = [z.distance_m or 0.0 for z in result.zones]
        if any(d < 0 or d > MAX_ZONE_M for d in distances):
            reasons.append(f"{result.model}: zone distance outside 0-{MAX_ZONE_M:.0f} m")
        if any(b < a for a, b in itertools.pairwise(distances)):
            reasons.append(f"{result.model}: zones are not ordered inner to outer")
    for a in medical.assignments:
        if a.patients > a.capacity:
            reasons.append(f"{a.name}: {a.patients} patients exceed capacity {a.capacity}")
        if a.travel_time_s < 0:
            reasons.append(f"{a.name}: negative travel time")
    total = sum(a.patients for a in medical.assignments) + medical.unassigned
    if total != medical.casualties_planned:
        reasons.append("patients assigned plus unassigned do not equal casualties planned")
    status: GateStatus = "return" if reasons else "pass"
    ids: list[Any] = [*hazard.ledger_ids, exposure.ledger_id, medical.ledger_id]
    return Verdict(gate="gate2", status=status, attempt=attempt, reasons=reasons, checked_ids=ids)
