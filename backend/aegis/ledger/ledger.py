"""Append-only evidence ledger for one run."""

from __future__ import annotations

import json
from collections.abc import Callable, Iterator
from datetime import UTC, datetime
from typing import Any, Literal

from pydantic import BaseModel, ConfigDict

LedgerKind = Literal["report", "detection", "tool", "passage", "fact", "verdict", "approval"]


class LedgerEntry(BaseModel):
    model_config = ConfigDict(frozen=True)

    id: str
    kind: LedgerKind
    at: datetime
    producer: str
    payload: dict[str, Any]
    version: str | None = None


def _numbers(value: Any) -> Iterator[float]:
    if isinstance(value, bool):
        return
    if isinstance(value, int | float):
        yield float(value)
    elif isinstance(value, dict):
        for item in value.values():
            yield from _numbers(item)
    elif isinstance(value, list | tuple):
        for item in value:
            yield from _numbers(item)


class Ledger:
    """Records are only ever appended. There is no update or delete."""

    def __init__(
        self, run_id: str, *, listener: Callable[[LedgerEntry], None] | None = None
    ) -> None:
        self.run_id = run_id
        self._run_short = run_id.replace("-", "")[:8]
        self._entries: list[LedgerEntry] = []
        self._by_id: dict[str, LedgerEntry] = {}
        self._listener = listener

    def append(
        self,
        kind: LedgerKind,
        *,
        producer: str,
        payload: dict[str, Any],
        version: str | None = None,
    ) -> LedgerEntry:
        entry = LedgerEntry(
            id=f"{kind}:{self._run_short}-{len(self._entries) + 1}",
            kind=kind,
            at=datetime.now(UTC),
            producer=producer,
            payload=json.loads(json.dumps(payload)),
            version=version,
        )
        self._entries.append(entry)
        self._by_id[entry.id] = entry
        if self._listener:
            self._listener(entry)
        return entry

    def get(self, entry_id: str) -> LedgerEntry:
        return self._by_id[entry_id]

    def __contains__(self, entry_id: object) -> bool:
        return entry_id in self._by_id

    def __len__(self) -> int:
        return len(self._entries)

    def entries(self) -> tuple[LedgerEntry, ...]:
        return tuple(self._entries)

    def numeric_values(self) -> list[float]:
        return [n for entry in self._entries for n in _numbers(entry.payload)]
