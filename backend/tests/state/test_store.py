from datetime import UTC, datetime

import pytest
from pydantic import ValidationError

from aegis.ledger.ledger import Ledger
from aegis.ledger.store import RunStore
from aegis.state.incident import IncidentRecord, Report


def test_ledger_entries_and_events_round_trip(tmp_path) -> None:  # type: ignore[no-untyped-def]
    store = RunStore(tmp_path / "runs.sqlite3")
    store.create_run("run-1", {"reports": 1})
    ledger = Ledger("run-1", listener=lambda e: store.save_ledger_entry("run-1", e))
    first = ledger.append("report", producer="api", payload={"text": "fire", "n": 3})
    ledger.append("tool", producer="context", payload={"wind": 3.34})
    saved = store.ledger_entries("run-1")
    assert [e.id for e in saved] == [first.id, "tool:run1-2"]
    assert saved[0].payload == {"text": "fire", "n": 3}

    a = store.save_event("run-1", "node.started", {"node": "intake"})
    b = store.save_event("run-1", "node.finished", {"node": "intake"})
    assert (a.seq, b.seq) == (1, 2)
    assert [e.type for e in store.events_since("run-1", 1)] == ["node.finished"]

    store.finish_run("run-1", "done", {"ok": True})
    run = store.run("run-1")
    assert run is not None
    assert run["status"] == "done"
    assert run["state"] == {"ok": True}
    assert store.run("missing") is None


def test_new_record_starts_unknown_and_reports_are_validated() -> None:
    record = IncidentRecord()
    assert record.substance.status == "unknown"
    assert record.location.effective is None
    with pytest.raises(ValidationError):
        Report(text="", received_at=datetime.now(UTC))
    with pytest.raises(ValidationError):
        Report(text="x", received_at=datetime.now(UTC), lat=95.0)
