import re
from collections.abc import Callable
from datetime import UTC, datetime
from typing import Any

import pytest

from aegis.agents.context import RunContext
from aegis.graph.runner import execute
from aegis.state.incident import Report

WHEN = datetime(2026, 11, 25, 16, 10, tzinfo=UTC)
EMOJI = re.compile("[\U0001f300-\U0001faff☀-➿]")


@pytest.fixture
def final(make_ctx: Callable[..., RunContext]) -> dict[str, Any]:
    ctx = make_ctx(None, offline=True)
    report = Report(
        text="Diesel tanker fire on the bridge",
        lang="en",
        received_at=WHEN,
        lat=30.105,
        lon=31.205,
    )
    return execute(ctx, [report], {})


def test_alerts_cover_every_language_and_channel(final: dict[str, Any]) -> None:
    comms = final["communications"]
    assert [b["lang"] for b in comms["commander_brief"]] == ["ar", "en", "fr", "de", "it"]
    channels = {(a["lang"], a["channel"]) for a in comms["public_alerts"]}
    for lang in ("ar", "en", "fr", "de", "it"):
        assert {(lang, "sms"), (lang, "push"), (lang, "social")} <= channels
    assert ("ar-EG", "sms") in channels


def test_alerts_have_no_filler_or_emoji(final: dict[str, Any]) -> None:
    comms = final["communications"]
    for alert in comms["commander_brief"] + comms["public_alerts"]:
        text = alert["subject"] + alert["body"]
        assert not EMOJI.search(text), text
        assert "unknown" not in text.lower(), text
        assert "#" not in text, text
        assert "{" not in text, text


def test_brief_names_the_incident_and_states_missing_casualties(final: dict[str, Any]) -> None:
    en = next(b for b in final["communications"]["commander_brief"] if b["lang"] == "en")
    assert final["iap"]["incident_id"] in en["subject"]
    assert "Flammable liquid fire" in en["body"]
    assert "No casualty count has been reported yet." in en["body"]
    assert "Red zone (cordon)" in en["body"]
    # The count is unknown offline, so the hospitals listed are on standby, not receiving.
    assert "on standby" in en["body"]


def test_egyptian_sms_uses_dialect(final: dict[str, Any]) -> None:
    alerts = final["communications"]["public_alerts"]
    eg = next(a for a in alerts if a["lang"] == "ar-EG")
    ar = next(a for a in alerts if a["lang"] == "ar" and a["channel"] == "sms")
    assert eg["body"] != ar["body"]
    assert "ابعدوا" in eg["body"]
