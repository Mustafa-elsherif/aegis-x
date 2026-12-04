"""Long-lived services behind the API: the twin, the run store and the run executor."""

from __future__ import annotations

import logging
import threading
import uuid
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime
from typing import Any

import httpx

from aegis.agents.context import Mode, RunContext
from aegis.agents.medical import Capability, load_capabilities
from aegis.config import Settings
from aegis.graph.runner import execute
from aegis.ledger.ledger import Ledger, LedgerEntry
from aegis.ledger.store import RunStore
from aegis.llm.cache import ResponseCache
from aegis.llm.client import LlmClient
from aegis.llm.gemini import GeminiTransport
from aegis.state.incident import Report
from aegis.twin.query import Twin

log = logging.getLogger(__name__)
RECORDED_CACHE = "llm_cache"
CAPABILITIES_FILE = "hospitals_capability.yaml"


class Engine:
    def __init__(self, settings: Settings, *, http: httpx.Client | None = None) -> None:
        self.settings = settings
        settings.runtime_dir.mkdir(parents=True, exist_ok=True)
        self.store = RunStore(settings.runtime_dir / "runs.sqlite3")
        self.executor = ThreadPoolExecutor(max_workers=2, thread_name_prefix="run")
        self._twin: Twin | None = None
        self._twin_error: str | None = None
        self._twin_ready = threading.Event()
        self.capabilities: dict[str, Capability] = load_capabilities(
            settings.data_dir / CAPABILITIES_FILE
        )
        key = settings.gemini_api_key
        transport = (
            GeminiTransport(key.get_secret_value()) if key and not settings.llm_offline else None
        )
        self.llm = LlmClient(
            transport=transport,
            cache=ResponseCache(
                recorded_dir=settings.data_dir / RECORDED_CACHE,
                runtime_dir=settings.runtime_dir / RECORDED_CACHE,
            ),
            tiers={"fast": settings.llm_fast_models, "strong": settings.llm_strong_models},
            offline=settings.llm_offline,
        )
        self.http = http or httpx.Client(headers={"User-Agent": "aegis-x"})

    def start(self) -> None:
        threading.Thread(target=self._load_twin, name="twin-load", daemon=True).start()

    def _load_twin(self) -> None:
        try:
            self._twin = Twin.load(self.settings.data_dir / "twin" / self.settings.twin_id)
        except Exception as exc:  # reported through /health, never raised into requests
            log.exception("twin load failed")
            self._twin_error = type(exc).__name__
        finally:
            self._twin_ready.set()

    @property
    def twin_status(self) -> str:
        if not self._twin_ready.is_set():
            return "loading"
        return "ready" if self._twin is not None else f"failed ({self._twin_error})"

    def twin(self, timeout: float = 120.0) -> Twin:
        self._twin_ready.wait(timeout)
        if self._twin is None:
            raise RuntimeError(f"twin not available: {self.twin_status}")
        return self._twin

    def submit(self, reports: list[Report], *, mode: Mode, reference_time: datetime | None) -> str:
        run_id = str(uuid.uuid4())
        self.store.create_run(
            run_id,
            {
                "mode": mode,
                "reference_time": reference_time.isoformat() if reference_time else None,
                "reports": [r.model_dump(mode="json") for r in reports],
            },
        )
        self.store.save_event(run_id, "run.started", {"mode": mode, "reports": len(reports)})
        self.executor.submit(self._run, run_id, reports, mode, reference_time)
        return run_id

    def _run(
        self, run_id: str, reports: list[Report], mode: Mode, reference_time: datetime | None
    ) -> None:
        def on_entry(entry: LedgerEntry) -> None:
            self.store.save_ledger_entry(run_id, entry)
            self.store.save_event(
                run_id,
                "ledger.appended",
                {"id": entry.id, "kind": entry.kind, "producer": entry.producer},
            )

        try:
            ctx = RunContext(
                run_id=run_id,
                mode=mode,
                reference_time=reference_time,
                ledger=Ledger(run_id, listener=on_entry),
                llm=self.llm,
                twin=self.twin(),
                http=self.http,
                emit=lambda type_, payload: self._emit(run_id, type_, payload),
            )
            final = execute(ctx, reports, self.capabilities)
        except Exception as exc:
            log.exception("run failed", extra={"run_id": run_id})
            self.store.save_event(run_id, "run.failed", {"error": type(exc).__name__})
            self.store.finish_run(run_id, "failed", None)
            return
        status = "blocked" if final.get("halted") else "done"
        self.store.finish_run(run_id, status, final)
        self.store.save_event(
            run_id,
            "run.finished",
            {"status": status, "unresolved": final.get("unresolved", [])},
        )

    def _emit(self, run_id: str, type_: str, payload: dict[str, Any]) -> None:
        self.store.save_event(run_id, type_, payload)
