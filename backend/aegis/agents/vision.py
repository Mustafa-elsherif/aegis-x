"""Agent 2, Vision: fire and smoke detections on the photos attached to reports.

Photos are scored once, on upload (POST /api/v1/photos), by the D-Fire detector in
aegis.tools.vision; the stored result is read here and written to the ledger so every
later claim about visible fire or smoke cites it. With no photos the agent abstains.
"""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any

from pydantic import BaseModel, ConfigDict

from aegis.agents.context import RunContext
from aegis.config import get_settings
from aegis.state.incident import Report

PRODUCER = "vision"


class PhotoFinding(BaseModel):
    model_config = ConfigDict(frozen=True)

    photo_id: str
    report_id: str
    fire: bool
    smoke: bool
    max_confidence: float
    detections: int
    ledger_id: str


class VisionSummary(BaseModel):
    model_config = ConfigDict(frozen=True)

    model: str | None
    photos: list[PhotoFinding]
    fire: bool
    smoke: bool
    missing: list[str]


def photos_dir(runtime_dir: Path) -> Path:
    return runtime_dir / "photos"


def read_photo_result(runtime_dir: Path, photo_id: str) -> dict[str, Any] | None:
    """The stored detection for an uploaded photo, or None if there is no such photo."""
    path = photos_dir(runtime_dir) / f"{photo_id}.json"
    if not path.is_file():
        return None
    data: dict[str, Any] = json.loads(path.read_text(encoding="utf-8"))
    return data


def run_vision(
    ctx: RunContext,
    reports: list[Report],
    report_ids: list[str],
    runtime_dir: Path | None = None,
) -> VisionSummary | None:
    root = runtime_dir or get_settings().runtime_dir
    findings: list[PhotoFinding] = []
    missing: list[str] = []
    model: str | None = None
    for report, report_id in zip(reports, report_ids, strict=False):
        if not report.photo_id:
            continue
        stored = read_photo_result(root, report.photo_id)
        if stored is None:
            missing.append(report.photo_id)
            continue
        detections = stored.get("detections", [])
        model = str(stored.get("model", "dfire"))
        entry = ctx.ledger.append(
            "tool",
            producer=PRODUCER,
            payload={
                "tool": "fire_smoke_detector",
                "photo_id": report.photo_id,
                "report_id": report_id,
                "width": stored.get("width"),
                "height": stored.get("height"),
                "detections": detections,
            },
            version=model,
        )
        findings.append(
            PhotoFinding(
                photo_id=report.photo_id,
                report_id=report_id,
                fire=any(d["label"] == "fire" for d in detections),
                smoke=any(d["label"] == "smoke" for d in detections),
                max_confidence=max((float(d["confidence"]) for d in detections), default=0.0),
                detections=len(detections),
                ledger_id=entry.id,
            )
        )
    if not findings and not missing:
        return None
    return VisionSummary(
        model=model,
        photos=findings,
        fire=any(f.fire for f in findings),
        smoke=any(f.smoke for f in findings),
        missing=missing,
    )
