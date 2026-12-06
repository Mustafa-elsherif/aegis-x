from collections.abc import Callable
from datetime import UTC, datetime
from typing import Any

import pytest

from aegis.agents.context import RunContext
from aegis.api.iap_pdf import generate_iap_pdf
from aegis.api.iap_text import LANGS, TEXT, normalise_lang
from aegis.graph.runner import execute
from aegis.state.incident import Report

WHEN = datetime(2026, 11, 25, 16, 10, tzinfo=UTC)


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


def test_every_language_has_every_label() -> None:
    keys = set(TEXT["en"])
    for lang in LANGS:
        assert set(TEXT[lang]) == keys, lang


@pytest.mark.parametrize("lang", ["ar", "en", "fr", "de", "it"])
def test_plan_renders_in_each_language(final: dict[str, Any], lang: str) -> None:
    pdf = generate_iap_pdf(final["iap"], {"id": "run-1", "state": final}, lang)
    assert pdf.startswith(b"%PDF-")
    assert pdf.rstrip().endswith(b"%%EOF")
    assert f"/Lang ({lang})".encode() in pdf


def test_english_plan_is_titled_in_english(final: dict[str, Any]) -> None:
    pdf = generate_iap_pdf(final["iap"], {"id": "run-1", "state": final}, "en")
    assert b"/Title (Incident Action Plan " in pdf


def test_language_codes_normalise() -> None:
    assert normalise_lang("ar-EG") == "ar"
    assert normalise_lang("FR") == "fr"
    assert normalise_lang("xx") == "en"
    assert normalise_lang(None) == "en"
