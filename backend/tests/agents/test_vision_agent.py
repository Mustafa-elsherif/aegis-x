import json
from collections.abc import Callable
from datetime import UTC, datetime
from pathlib import Path

from aegis.agents.context import RunContext
from aegis.agents.vision import photos_dir, run_vision
from aegis.state.incident import Report

FIRE = "a" * 32
SMOKE = "b" * 32
GONE = "c" * 32
AT = datetime(2026, 11, 25, 16, 0, tzinfo=UTC)


def _store(runtime: Path, photo_id: str, labels: list[tuple[str, float]]) -> None:
    folder = photos_dir(runtime)
    folder.mkdir(parents=True, exist_ok=True)
    detections = [{"label": lab, "confidence": c, "box": [0.1, 0.1, 0.5, 0.5]} for lab, c in labels]
    payload = {
        "id": photo_id,
        "model": "dfire",
        "width": 640,
        "height": 480,
        "detections": detections,
    }
    (folder / f"{photo_id}.json").write_text(json.dumps(payload), encoding="utf-8")


def _report(photo_id: str | None) -> Report:
    return Report(text="fire near the ring road", received_at=AT, photo_id=photo_id)


def test_vision_abstains_without_photos(
    make_ctx: Callable[..., RunContext], tmp_path: Path
) -> None:
    ctx = make_ctx()
    assert run_vision(ctx, [_report(None)], ["r1"], tmp_path) is None
    assert len(ctx.ledger) == 0


def test_vision_cites_each_photo_in_the_ledger(
    make_ctx: Callable[..., RunContext], tmp_path: Path
) -> None:
    _store(tmp_path, FIRE, [("fire", 0.82), ("smoke", 0.4)])
    _store(tmp_path, SMOKE, [("smoke", 0.55)])
    ctx = make_ctx()
    reports = [_report(FIRE), _report(SMOKE), _report(GONE), _report(None)]
    summary = run_vision(ctx, reports, ["r1", "r2", "r3", "r4"], tmp_path)

    assert summary is not None
    assert summary.model == "dfire"
    assert summary.fire
    assert summary.smoke
    assert summary.missing == [GONE]
    first, second = summary.photos
    assert (first.fire, first.smoke, first.max_confidence, first.detections) == (
        True,
        True,
        0.82,
        2,
    )
    assert (second.fire, second.smoke) == (False, True)

    entry = ctx.ledger.get(first.ledger_id)
    assert entry.producer == "vision"
    assert entry.payload["tool"] == "fire_smoke_detector"
    assert entry.payload["report_id"] == "r1"
    assert len(ctx.ledger) == 2
