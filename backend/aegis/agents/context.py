"""Services shared by the agents of one run."""

from __future__ import annotations

from collections.abc import Callable
from dataclasses import dataclass, field
from datetime import datetime
from typing import Any, Literal

import httpx

from aegis.ledger.ledger import Ledger
from aegis.llm.client import LlmClient
from aegis.twin.query import Twin

Mode = Literal["live", "replay"]


@dataclass
class RunContext:
    run_id: str
    mode: Mode
    reference_time: datetime | None
    ledger: Ledger
    llm: LlmClient
    twin: Twin
    http: httpx.Client
    emit: Callable[[str, dict[str, Any]], None] = field(default=lambda _t, _p: None)
