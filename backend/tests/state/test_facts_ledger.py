import pytest
from pydantic import ValidationError

from aegis.ledger.ledger import Ledger
from aegis.state.facts import Candidate, Fact


def test_confirmed_fact_needs_a_source() -> None:
    with pytest.raises(ValidationError, match="needs at least one source"):
        Fact[str](value="UN1203", status="confirmed", sources=[])


def test_unknown_fact_needs_reason_and_no_value() -> None:
    with pytest.raises(ValidationError, match="reason"):
        Fact[str](status="unknown")
    fact = Fact[str].unknown("no report mentions the load")
    assert fact.value is None
    assert fact.status == "unknown"


def test_conflicting_fact_keeps_candidates_and_planning_value() -> None:
    fact = Fact[str].conflicting(
        candidates=[
            Candidate[str](value="UN1203", source="report:abc-1"),
            Candidate[str](value="UN1202", source="report:abc-2"),
        ],
        planning_value="UN1203",
        rule="more hazardous candidate until confirmed",
    )
    assert fact.ask_commander is True
    assert fact.sources == ["report:abc-1", "report:abc-2"]
    assert fact.planning_value == "UN1203"


def test_conflicting_fact_needs_two_candidates() -> None:
    with pytest.raises(ValidationError, match="two candidates"):
        Fact[str].conflicting(
            candidates=[Candidate[str](value="UN1203", source="report:abc-1")],
            planning_value="UN1203",
            rule="x",
        )


def test_ledger_ids_are_sequential_per_run() -> None:
    ledger = Ledger(run_id="a1b2c3d4e5f6")
    first = ledger.append("report", producer="intake", payload={"text": "fire"})
    second = ledger.append("tool", producer="hazard", payload={"radius_m": 41.0})
    assert first.id == "report:a1b2c3d4-1"
    assert second.id == "tool:a1b2c3d4-2"
    assert ledger.get(second.id).payload["radius_m"] == 41.0


def test_ledger_copies_payload_on_append() -> None:
    ledger = Ledger(run_id="a1b2c3d4e5f6")
    payload = {"radius_m": 41.0}
    entry = ledger.append("tool", producer="hazard", payload=payload)
    payload["radius_m"] = 999.0
    assert ledger.get(entry.id).payload["radius_m"] == 41.0


def test_ledger_entries_are_frozen() -> None:
    ledger = Ledger(run_id="a1b2c3d4e5f6")
    entry = ledger.append("tool", producer="hazard", payload={})
    with pytest.raises(ValidationError):
        entry.producer = "someone else"


def test_ledger_numeric_values_walk_nested_payloads() -> None:
    ledger = Ledger(run_id="a1b2c3d4e5f6")
    ledger.append("tool", producer="hazard", payload={"zones": [{"d": 41.5}, {"d": 90}]})
    ledger.append("report", producer="intake", payload={"text": "3 cars", "count": 3})
    assert sorted(ledger.numeric_values()) == [3.0, 41.5, 90.0]


def test_ledger_unknown_id_raises() -> None:
    with pytest.raises(KeyError):
        Ledger(run_id="a1b2c3d4e5f6").get("tool:a1b2c3d4-9")
