from collections.abc import Callable
from datetime import UTC, datetime
from typing import Any

from aegis.agents.context import RunContext
from aegis.agents.intake import run_intake
from aegis.state.incident import Report

from .conftest import ScriptedTransport

TEXT = "حريق شاحنة سولار على الطريق الدائري بالوراق، حوالي ١٥٠٠٠ لتر، ١٢ مصاب"
WHEN = datetime(2026, 11, 25, 16, 10, tzinfo=UTC)


def answer(**over: Any) -> Callable[[str], dict[str, Any]]:
    base: dict[str, Any] = {
        "place_quote": "الطريق الدائري بالوراق",
        "incident_class": "flammable_liquid_fire",
        "substance_quote": "سولار",
        "quantity_value": 15000,
        "quantity_unit": "litre",
        "quantity_quote": "١٥٠٠٠ لتر",
        "casualties_reported": 12,
        "vehicles_involved": None,
        "time_quote": None,
    }
    base.update(over)
    return lambda _user: base


def report(text: str = TEXT, **kw: Any) -> Report:
    return Report(text=text, lang="ar", received_at=WHEN, lat=30.101, lon=31.2017, **kw)


def test_agreeing_extractions_give_reported_facts(make_ctx: Callable[..., RunContext]) -> None:
    ctx = make_ctx(
        ScriptedTransport({"You read one emergency report": answer(), "Answer questions": answer()})
    )
    record = run_intake(ctx, [report()], ["report:x-1"])
    assert record.substance.value == "diesel"
    assert record.un_number.value == "UN1202"
    assert record.quantity_m3.status == "reported"
    assert record.quantity_m3.value == 15.0
    assert record.casualties_reported.value == 12
    assert record.location.status == "reported"
    assert record.incident_class.value == "flammable_liquid_fire"


def test_disagreement_becomes_conflict_with_hazardous_planning_value(
    make_ctx: Callable[..., RunContext],
) -> None:
    ctx = make_ctx(
        ScriptedTransport(
            {
                "You read one emergency report": answer(),
                "Answer questions": answer(casualties_reported=None, incident_class="explosion"),
            }
        )
    )
    record = run_intake(ctx, [report()], ["report:x-1"])
    assert record.incident_class.status == "conflicting"
    assert record.incident_class.planning_value == "explosion"
    assert record.incident_class.ask_commander
    assert record.casualties_reported.status == "reported"


def test_invented_quantity_and_place_are_dropped(make_ctx: Callable[..., RunContext]) -> None:
    invented = answer(quantity_value=30000, quantity_quote="30000 لتر", place_quote="ميدان التحرير")
    ctx = make_ctx(ScriptedTransport({"*": invented}))
    record = run_intake(ctx, [report()], ["report:x-1"])
    assert record.quantity_m3.status == "unknown"
    assert record.place.status == "unknown"


def test_model_added_un_number_is_ignored(make_ctx: Callable[..., RunContext]) -> None:
    ctx = make_ctx(ScriptedTransport({"*": answer(substance_quote="UN1203 بنزين")}))
    record = run_intake(ctx, [report()], ["report:x-1"])
    assert record.un_number.value == "UN1202"


def test_rules_read_the_figures_when_no_model_answers(make_ctx: Callable[..., RunContext]) -> None:
    ctx = make_ctx(None, offline=True)
    record = run_intake(ctx, [report()], ["report:x-1"])
    assert record.substance.value == "diesel"  # closed table still matches the text
    assert record.quantity_m3.value == 15.0
    assert record.casualties_reported.value == 12
    assert record.incident_class.value == "flammable_liquid_fire"
    assert record.location.status == "reported"
    assert record.place.status == "unknown"
    assert record.place.reason == "model unavailable"
    (source,) = record.casualties_reported.sources
    entry = next(e for e in ctx.ledger.entries() if e.id == source)
    assert entry.payload["tool"] == "rule_reader"
    assert entry.payload["quote"] == "١٢ مصاب"


def test_two_reports_read_by_rules_can_disagree(make_ctx: Callable[..., RunContext]) -> None:
    ctx = make_ctx(None, offline=True)
    other = Report(text="Tanker fire, 20 people injured", lang="en", received_at=WHEN)
    record = run_intake(ctx, [report(), other], ["report:x-1", "report:x-2"])
    assert record.casualties_reported.status == "conflicting"
    assert record.casualties_reported.planning_value == 20


def test_pins_far_apart_conflict(make_ctx: Callable[..., RunContext]) -> None:
    ctx = make_ctx(None, offline=True)
    far = Report(text="fire", lang="en", received_at=WHEN, lat=30.12, lon=31.22)
    record = run_intake(ctx, [report(), far], ["report:x-1", "report:x-2"])
    assert record.location.status == "conflicting"
    assert record.location.planning_value is not None
    assert record.location.planning_value.lat == 30.101
