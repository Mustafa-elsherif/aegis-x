"""SQLite persistence for runs, ledger entries and the event stream."""

from __future__ import annotations

import json
import sqlite3
import threading
from datetime import UTC, datetime, timedelta
from pathlib import Path
from typing import Any

from pydantic import BaseModel

from aegis.ledger.ledger import LedgerEntry

SCHEMA = """
CREATE TABLE IF NOT EXISTS runs (
    id TEXT PRIMARY KEY,
    created_at TEXT NOT NULL,
    status TEXT NOT NULL,
    request TEXT NOT NULL,
    state TEXT
);
CREATE TABLE IF NOT EXISTS ledger (
    run_id TEXT NOT NULL,
    id TEXT NOT NULL,
    kind TEXT NOT NULL,
    at TEXT NOT NULL,
    producer TEXT NOT NULL,
    payload TEXT NOT NULL,
    version TEXT,
    PRIMARY KEY (run_id, id)
);
CREATE TABLE IF NOT EXISTS events (
    run_id TEXT NOT NULL,
    seq INTEGER NOT NULL,
    at TEXT NOT NULL,
    type TEXT NOT NULL,
    payload TEXT NOT NULL,
    PRIMARY KEY (run_id, seq)
);
"""


class Event(BaseModel):
    run_id: str
    seq: int
    at: datetime
    type: str
    payload: dict[str, Any]


class RunStore:
    """One connection shared across threads, serialised by a lock."""

    def __init__(self, path: Path | str) -> None:
        if isinstance(path, Path):
            path.parent.mkdir(parents=True, exist_ok=True)
        self._db = sqlite3.connect(str(path), check_same_thread=False)
        self._db.execute("PRAGMA journal_mode=WAL")
        self._db.executescript(SCHEMA)
        self._lock = threading.Lock()

    def discard(self, run_id: str) -> bool:
        """Only settled runs. Keep the three tables consistent with a single transaction."""
        with self._lock, self._db:
            self._db.execute("BEGIN IMMEDIATE")
            result = self._db.execute(
                "DELETE FROM runs WHERE id=? AND status != 'running'", (run_id,)
            )
            if result.rowcount != 1:
                return False
            self._db.execute("DELETE FROM events WHERE run_id=?", (run_id,))
            self._db.execute("DELETE FROM ledger WHERE run_id=?", (run_id,))
            return True

    def expire(self, now: datetime) -> None:
        # Opt in new API runs only. Leave earlier owner archives untouched.
        cutoff = (now - timedelta(hours=1)).isoformat()
        with self._lock:
            expired = self._db.execute(
                "SELECT id FROM runs WHERE created_at<? AND status != 'running' "
                "AND json_extract(request,'$.retention')='session' LIMIT 128",
                (cutoff,),
            ).fetchall()
        for (key,) in expired:
            self.discard(key)

    def create_run(self, run_id: str, request: dict[str, Any]) -> None:
        with self._lock, self._db:
            self._db.execute(
                "INSERT INTO runs (id, created_at, status, request) VALUES (?, ?, ?, ?)",
                (run_id, datetime.now(UTC).isoformat(), "running", json.dumps(request)),
            )

    def finish_run(self, run_id: str, status: str, state: dict[str, Any] | None) -> None:
        with self._lock, self._db:
            self._db.execute(
                "UPDATE runs SET status = ?, state = ? WHERE id = ?",
                (status, json.dumps(state) if state is not None else None, run_id),
            )

    def run(self, run_id: str) -> dict[str, Any] | None:
        with self._lock:
            row = self._db.execute(
                "SELECT id, created_at, status, request, state FROM runs WHERE id = ?", (run_id,)
            ).fetchone()
        if row is None:
            return None
        return {
            "id": row[0],
            "created_at": row[1],
            "status": row[2],
            "request": json.loads(row[3]),
            "state": json.loads(row[4]) if row[4] else None,
        }

    def save_ledger_entry(self, run_id: str, entry: LedgerEntry) -> None:
        with self._lock, self._db:
            self._db.execute(
                "INSERT INTO ledger VALUES (?, ?, ?, ?, ?, ?, ?)",
                (
                    run_id,
                    entry.id,
                    entry.kind,
                    entry.at.isoformat(),
                    entry.producer,
                    json.dumps(entry.payload),
                    entry.version,
                ),
            )

    def reviews(self, run_id: str, limit: int = 20) -> list[dict[str, Any]]:
        """Read a bounded window without loading model and witness payloads."""
        with self._lock:
            rows = self._db.execute(
                "SELECT payload FROM ledger WHERE run_id=? AND kind='approval' "
                "AND producer='reviewer' ORDER BY rowid DESC LIMIT ?",
                (run_id, limit),
            ).fetchall()
        return [json.loads(row[0]) for row in rows]

    def review(self, run_id: str, decision: str, note: str, revision: int) -> dict[str, Any] | None:
        """Append a hypothetical plan review with optimistic concurrency. No external effects."""
        with self._lock, self._db:
            self._db.execute("BEGIN IMMEDIATE")
            if not self._db.execute(
                "SELECT 1 FROM runs WHERE id=? AND status='done'", (run_id,)
            ).fetchone():
                return None
            row = self._db.execute(
                "SELECT payload FROM ledger WHERE run_id=? AND kind='approval' "
                "AND producer='reviewer' ORDER BY rowid DESC LIMIT 1",
                (run_id,),
            ).fetchone()
            last: dict[str, Any] = json.loads(row[0]) if row else {"revision": 0}
            if revision != last["revision"]:
                if (
                    revision + 1 == last["revision"]
                    and last["decision"] == decision
                    and last["note"] == note
                ):
                    return last
                return None
            stamp = datetime.now(UTC).isoformat()
            key = f"review:{revision + 1}"
            result = {
                "decision": decision,
                "note": note,
                "revision": revision + 1,
                "ledger_id": key,
                "timestamp": stamp,
            }
            self._db.execute(
                "INSERT INTO ledger VALUES (?,?,?,?,?,?,?)",
                (run_id, key, "approval", stamp, "reviewer", json.dumps(result), "1"),
            )
            return result

    def ledger_entries(self, run_id: str) -> list[LedgerEntry]:
        with self._lock:
            rows = self._db.execute(
                "SELECT id, kind, at, producer, payload, version FROM ledger "
                "WHERE run_id = ? ORDER BY rowid",
                (run_id,),
            ).fetchall()
        return [
            LedgerEntry(
                id=r[0],
                kind=r[1],
                at=datetime.fromisoformat(r[2]),
                producer=r[3],
                payload=json.loads(r[4]),
                version=r[5],
            )
            for r in rows
        ]

    def save_event(self, run_id: str, type_: str, payload: dict[str, Any]) -> Event:
        at = datetime.now(UTC)
        with self._lock, self._db:
            seq = self._db.execute(
                "SELECT COALESCE(MAX(seq), 0) + 1 FROM events WHERE run_id = ?", (run_id,)
            ).fetchone()[0]
            self._db.execute(
                "INSERT INTO events VALUES (?, ?, ?, ?, ?)",
                (run_id, seq, at.isoformat(), type_, json.dumps(payload)),
            )
        return Event(run_id=run_id, seq=seq, at=at, type=type_, payload=payload)

    def events_since(self, run_id: str, seq: int) -> list[Event]:
        with self._lock:
            rows = self._db.execute(
                "SELECT seq, at, type, payload FROM events WHERE run_id = ? AND seq > ? "
                "ORDER BY seq",
                (run_id, seq),
            ).fetchall()
        return [
            Event(
                run_id=run_id,
                seq=r[0],
                at=datetime.fromisoformat(r[1]),
                type=r[2],
                payload=json.loads(r[3]),
            )
            for r in rows
        ]
