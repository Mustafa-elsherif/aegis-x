"""Agent 1, Intake: turns free-text reports into one Incident Record.

Hallucination controls applied here:
- two independent extractions with differently worded prompts; disagreement is kept as a
  conflict, never averaged;
- quoted words (place, substance, quantity) must appear verbatim in the report;
- numbers must appear in the report text (Arabic-Indic digits included);
- substances, UN numbers and ERG guides come only from the closed table;
- when no model answers, rules read the figures (aegis/agents/reader.py) and the ledger keeps
  the words each one was read from.
"""

from __future__ import annotations

import math
import unicodedata
from typing import Any, Literal

from pydantic import BaseModel, Field

from aegis.agents import reader
from aegis.agents.context import RunContext
from aegis.guardian.numbers import extract_numbers
from aegis.llm.client import LlmInvalidOutputError, LlmUnavailableError, Prompt
from aegis.physics.substances import BY_KEY, by_un, match_names, un_numbers_in
from aegis.physics.types import HazardClass
from aegis.state.facts import Candidate, Fact
from aegis.state.incident import IncidentRecord, LatLon, Report

PRODUCER = "intake"
CLASS_SEVERITY: dict[str, int] = {
    "explosion": 6,
    "toxic_release": 5,
    "pressurised_gas": 4,
    "flammable_liquid_fire": 3,
    "large_fire_smoke": 2,
    "mass_casualty": 1,
}
UNIT_TO_M3 = {"litre": 0.001, "m3": 1.0}
UNIT_TO_KG = {"kg": 1.0, "tonne": 1000.0}
PIN_CONFLICT_M = 500.0


class Extraction(BaseModel):
    place_quote: str | None = Field(
        None, description="Words naming the place, copied exactly from the report, or null."
    )
    incident_class: HazardClass | None = Field(
        None, description="Kind of incident, or null if the report does not say."
    )
    substance_quote: str | None = Field(
        None, description="Words naming the substance, copied exactly, or null."
    )
    quantity_value: float | None = Field(
        None, description="Amount of substance as written in the report, or null."
    )
    quantity_unit: Literal["litre", "m3", "kg", "tonne"] | None = None
    quantity_quote: str | None = Field(
        None, description="Words stating the amount, copied exactly, or null."
    )
    casualties_reported: int | None = Field(
        None, description="Number of injured people the report states (not deaths), or null."
    )
    vehicles_involved: int | None = Field(
        None, description="Number of vehicles the report states, or null."
    )
    time_quote: str | None = Field(
        None, description="Time of the incident as written, copied exactly, or null."
    )


PROMPT_A = Prompt(
    id="intake.extract",
    version="2",
    system=(
        "You read one emergency report. Fill the fields only with what "
        "the report states. Copy quoted fields exactly, in the report's language. Use null "
        "for anything not stated. Do not guess amounts, places, substances or numbers. "
        "Do not add identifiers such as UN numbers."
    ),
)
PROMPT_B = Prompt(
    id="intake.questions",
    version="1",
    system=(
        "Answer questions about an emergency report. Where is it? What kind of incident? "
        "Which substance, and how much? How many people are hurt and how many vehicles are "
        "involved? When? Answer each only if the report says it, with the exact words from "
        "the report; otherwise null. Never infer or estimate."
    ),
)


def _fold(text: str) -> str:
    return " ".join(unicodedata.normalize("NFKC", text).casefold().split())


def _verbatim(quote: str | None, text: str) -> str | None:
    if quote and _fold(quote) in _fold(text):
        return quote
    return None


def _number_in(value: float | None, text: str, lang: str) -> bool:
    if value is None:
        return False
    return any(math.isclose(t.value, value, rel_tol=1e-9) for t in extract_numbers(text, lang))


def _clean(ex: Extraction, report: Report) -> dict[str, Any]:
    """Keep only what the report supports."""
    text, lang = report.text, report.lang
    qty_quote = _verbatim(ex.quantity_quote, text)
    qty_ok = qty_quote is not None and _number_in(ex.quantity_value, text, lang)
    out: dict[str, Any] = {
        "place": _verbatim(ex.place_quote, text),
        "incident_class": ex.incident_class,
        "substance_quote": _verbatim(ex.substance_quote, text),
        "quantity_m3": None,
        "quantity_kg": None,
        "casualties_reported": ex.casualties_reported
        if _number_in(
            float(ex.casualties_reported) if ex.casualties_reported is not None else None,
            text,
            lang,
        )
        else None,
        "vehicles_involved": ex.vehicles_involved
        if _number_in(
            float(ex.vehicles_involved) if ex.vehicles_involved is not None else None, text, lang
        )
        else None,
        "time": _verbatim(ex.time_quote, text),
    }
    if qty_ok and ex.quantity_value is not None and ex.quantity_unit:
        if ex.quantity_unit in UNIT_TO_M3:
            out["quantity_m3"] = ex.quantity_value * UNIT_TO_M3[ex.quantity_unit]
        else:
            out["quantity_kg"] = ex.quantity_value * UNIT_TO_KG[ex.quantity_unit]
    return out


def _more_hazardous(field: str, values: list[Any]) -> Any:
    if field == "incident_class":
        return max(values, key=lambda v: CLASS_SEVERITY.get(v, 0))
    if field in ("quantity_m3", "quantity_kg", "casualties_reported", "vehicles_involved"):
        return max(values)
    return values[0]


RULES = {
    "incident_class": "plan for the more hazardous class until the commander decides",
    "quantity_m3": "plan for the larger amount until confirmed",
    "quantity_kg": "plan for the larger amount until confirmed",
    "casualties_reported": "plan for the larger count until confirmed",
    "vehicles_involved": "plan for the larger count until confirmed",
    "place": "use the earliest report until the commander decides",
    "time": "use the earliest report until the commander decides",
}


def _merge(field: str, candidates: list[Candidate[Any]]) -> Fact[Any]:
    if not candidates:
        return Fact[Any].unknown("not stated in any report")
    distinct = list(dict.fromkeys(_key(c.value) for c in candidates))
    sources = list(dict.fromkeys(c.source for c in candidates))
    if len(distinct) == 1:
        return Fact[Any].reported(candidates[0].value, sources)
    values = [c.value for c in candidates]
    return Fact[Any].conflicting(candidates, _more_hazardous(field, values), RULES[field])


def _key(value: Any) -> Any:
    return round(value, 6) if isinstance(value, float) else value


def _location(reports: list[Report], report_ids: list[str]) -> Fact[LatLon]:
    pins = [
        Candidate[LatLon](value=LatLon(lat=r.lat, lon=r.lon), source=rid)
        for r, rid in zip(reports, report_ids, strict=True)
        if r.lat is not None and r.lon is not None
    ]
    if not pins:
        return Fact[LatLon].unknown("no report has a map pin")
    first = pins[0].value
    far = [
        p
        for p in pins[1:]
        if math.hypot(
            (p.value.lat - first.lat) * 110_540,
            (p.value.lon - first.lon) * 111_320 * math.cos(math.radians(first.lat)),
        )
        > PIN_CONFLICT_M
    ]
    if far:
        return Fact[LatLon].conflicting(pins, first, RULES["place"])
    return Fact[LatLon].reported(first, [p.source for p in pins])


def run_intake(
    ctx: RunContext,
    reports: list[Report],
    report_ids: list[str],
    *,
    drop_fields: frozenset[str] = frozenset(),
) -> IncidentRecord:
    per_field: dict[str, list[Candidate[Any]]] = {
        f: []
        for f in (
            "place",
            "incident_class",
            "substance",
            "quantity_m3",
            "quantity_kg",
            "casualties_reported",
            "vehicles_involved",
            "time",
        )
    }
    model_down: str | None = None
    for report, rid in zip(reports, report_ids, strict=True):
        for name in match_names(report.text):
            per_field["substance"].append(Candidate[Any](value=name.key, source=rid))
        if model_down:
            continue
        for prompt in (PROMPT_A, PROMPT_B):
            try:
                result = ctx.llm.generate(prompt, user=report.text, schema=Extraction, tier="fast")
            except (LlmUnavailableError, LlmInvalidOutputError) as exc:
                model_down = str(exc)
                break
            cleaned = _clean(result.data, report)
            entry = ctx.ledger.append(
                "tool",
                producer=PRODUCER,
                payload={
                    "tool": "llm_extraction",
                    "report": rid,
                    "prompt": prompt.id,
                    "model": result.model,
                    "cached": result.cached,
                    "kept": cleaned,
                },
                version=prompt.version,
            )
            for f, value in cleaned.items():
                if f == "substance_quote":
                    for name in match_names(value or ""):
                        per_field["substance"].append(
                            Candidate[Any](value=name.key, source=entry.id)
                        )
                elif value is not None:
                    per_field[f].append(Candidate[Any](value=value, source=entry.id))

    if model_down:
        # The plan still needs the figures, so rules read what the report states outright.
        for report, rid in zip(reports, report_ids, strict=True):
            for f, reading in reader.read(report.text).items():
                entry = ctx.ledger.append(
                    "tool",
                    producer=PRODUCER,
                    payload={
                        "tool": "rule_reader",
                        "report": rid,
                        "field": f,
                        "value": reading.value,
                        "quote": reading.quote,
                    },
                    version="1",
                )
                per_field[f].append(Candidate[Any](value=reading.value, source=entry.id))

    def fact(f: str) -> Fact[Any]:
        if f in drop_fields:
            return Fact[Any].unknown("returned by the Guardian")
        if model_down and not per_field[f]:
            return Fact[Any].unknown("model unavailable")
        return _merge(f, per_field[f])

    substance = fact("substance")
    un_fact = _un_number(ctx, reports, report_ids, substance)
    record = IncidentRecord(
        location=_location(reports, report_ids),
        place=fact("place"),
        incident_class=fact("incident_class"),
        substance=substance,
        un_number=un_fact,
        quantity_m3=fact("quantity_m3"),
        quantity_kg=fact("quantity_kg"),
        casualties_reported=fact("casualties_reported"),
        vehicles_involved=fact("vehicles_involved"),
        time_reported=fact("time"),
    )
    ctx.ledger.append(
        "fact",
        producer=PRODUCER,
        payload={"record": record.model_dump(mode="json"), "model_unavailable": bool(model_down)},
    )
    return record


def _un_number(
    ctx: RunContext, reports: list[Report], report_ids: list[str], substance: Fact[Any]
) -> Fact[str]:
    written = [
        Candidate[str](value=un, source=rid)
        for r, rid in zip(reports, report_ids, strict=True)
        for un in un_numbers_in(r.text)
        if by_un(un) is not None
    ]
    if written:
        merged = _merge("place", [Candidate[Any](value=c.value, source=c.source) for c in written])
        return Fact[str].model_validate(merged.model_dump())
    key = substance.effective
    if key in BY_KEY:
        row = BY_KEY[key]
        entry = ctx.ledger.append(
            "passage",
            producer=PRODUCER,
            payload={
                "source": "ERG2024 yellow section",
                "substance": row.key,
                "un": row.un,
                "erg_guide": row.erg_guide,
            },
        )
        return Fact[str].reported(row.un, [entry.id])
    return Fact[str].unknown("no UN number written and substance not identified")
