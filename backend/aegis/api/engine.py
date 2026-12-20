"""Long-lived services behind the API: the twin, the run store and the run executor."""

from __future__ import annotations

import logging
import math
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
from aegis.twin.coverage import TWINS
from aegis.twin.query import Twin

log = logging.getLogger(__name__)
RECORDED_CACHE = "llm_cache"
CAPABILITIES_FILE = "hospitals_capability.yaml"


class Engine:
    def __init__(self, settings: Settings, *, http: httpx.Client | None = None) -> None:
        self.settings = settings
        settings.runtime_dir.mkdir(parents=True, exist_ok=True)
        self.store = RunStore(settings.runtime_dir / "runs.sqlite3")
        self.slots = threading.BoundedSemaphore(6)
        self.executor = ThreadPoolExecutor(max_workers=2, thread_name_prefix="run")
        self._twins: dict[str, Twin] = {}
        self._twin_errors: dict[str, str] = {}
        self._twin_ready = threading.Event()
        self.capabilities: dict[str, Capability] = load_capabilities(
            settings.data_dir / CAPABILITIES_FILE
        )
        key = settings.gemini_api_key
        transport = (
            GeminiTransport(key.get_secret_value())
            if key and not settings.llm_offline and not settings.network_offline
            else None
        )
        # Kept for the voice report, which sends audio rather than text.
        self.gemini: GeminiTransport | None = transport
        self.llm = LlmClient(
            transport=transport,
            cache=ResponseCache(
                enabled=False,
                recorded_dir=settings.data_dir / RECORDED_CACHE,
                runtime_dir=settings.runtime_dir / RECORDED_CACHE,
            ),
            tiers={"fast": settings.llm_fast_models, "strong": settings.llm_strong_models},
            offline=settings.llm_offline,
        )
        self.http = http or httpx.Client(
            headers={"User-Agent": "aegis-x"},
            transport=httpx.MockTransport(lambda _: httpx.Response(503))
            if settings.network_offline
            else None,
        )

    def start(self) -> None:
        threading.Thread(target=self._load_twins, name="twin-load", daemon=True).start()

    def _load_twins(self) -> None:
        # The configured default twin first, then every other covered incident site.
        twin_ids = [self.settings.twin_id, *(t for t in TWINS if t != self.settings.twin_id)]
        for twin_id in twin_ids:
            path = self.settings.data_dir / "twin" / twin_id
            if twin_id != self.settings.twin_id and not path.exists():
                continue
            try:
                self._twins[twin_id] = Twin.load(path)
            except Exception as exc:
                log.exception(f"twin {twin_id} load failed")
                self._twin_errors[twin_id] = type(exc).__name__
        self._twin_ready.set()

    @property
    def twin_status(self) -> str:
        if not self._twin_ready.is_set():
            return "loading"
        if self._twin_errors:
            return f"ready (partial: {len(self._twin_errors)} twin(s) failed)"
        return "ready"

    def installed(self) -> tuple[Twin, ...]:
        """Only expose fully loaded snapshots. Never race the background loader."""
        return tuple(self._twins.values()) if self._twin_ready.is_set() else ()

    def twin(self, timeout: float = 120.0) -> Twin:
        self._twin_ready.wait(timeout)
        default_id = self.settings.twin_id
        if default_id not in self._twins:
            raise RuntimeError(f"default twin {default_id} not available: {self.twin_status}")
        return self._twins[default_id]

    def covering_twin(self, lat: float, lon: float) -> Twin | None:
        """The loaded twin whose built area contains the point, or None outside all of them.
        The default twin is tried first, then the rest in coverage order."""
        if math.isnan(lat) or math.isnan(lon) or math.isinf(lat) or math.isinf(lon):
            raise ValueError(f"Non-finite coordinates: lat={lat}, lon={lon}")
        if not (-90 <= lat <= 90) or not (-180 <= lon <= 180):
            raise ValueError(f"Invalid coordinates: lat={lat}, lon={lon}")
        self.twin()  # wait for loading, and fail loudly if the default twin is missing
        for twin in sorted(
            self._twins.values(),
            key=lambda t: t.network.manifest.twin_id != self.settings.twin_id,
        ):
            west, south, east, north = twin.network.manifest.bbox
            if west <= lon <= east and south <= lat <= north:
                return twin
        return None

    def twin_for_location(self, lat: float, lon: float) -> Twin:
        """The twin for a run at the point: the covering twin, else the default twin."""
        return self.covering_twin(lat, lon) or self.twin()

    def submit(self, reports: list[Report], *, mode: Mode, reference_time: datetime | None) -> str:
        if not self.slots.acquire(blocking=False):
            raise OverflowError("Analysis queue full")
        try:
            return self._queue(reports, mode, reference_time)
        except Exception:
            self.slots.release()
            raise

    def _queue(self, reports: list[Report], mode: Mode, reference_time: datetime | None) -> str:
        run_id = str(uuid.uuid4())
        self.store.create_run(
            run_id,
            {
                "mode": mode,
                "retention": "session",
                "reference_time": reference_time.isoformat() if reference_time else None,
                "reports": [r.model_dump(mode="json") for r in reports],
            },
        )
        self.store.save_event(run_id, "run.started", {"mode": mode, "reports": len(reports)})
        future = self.executor.submit(self._run, run_id, reports, mode, reference_time)
        future.add_done_callback(lambda _: self.slots.release())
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
            # Use the first report's location to select the appropriate twin
            first_report = reports[0]
            twin = (
                self.twin_for_location(first_report.lat, first_report.lon)
                if first_report.lat is not None and first_report.lon is not None
                else self.twin()
            )

            ctx = RunContext(
                run_id=run_id,
                mode=mode,
                reference_time=reference_time,
                ledger=Ledger(run_id, listener=on_entry),
                llm=self.llm,
                twin=twin,
                http=self.http,
                emit=lambda type_, payload: self._emit(run_id, type_, payload),
            )
            final = execute(ctx, reports, self.capabilities)
        except Exception as exc:
            log.error("run failed (%s)", type(exc).__name__)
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
