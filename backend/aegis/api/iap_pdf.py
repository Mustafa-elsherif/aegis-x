"""The Incident Action Plan as a printable PDF in the reader's language.

Arabic pages run right to left; English, French, German and Italian pages left to right.
ReportLab lays text out left to right, so every string is shaped (joined Arabic letter
forms) and put into visual order before it is drawn, which also keeps Arabic place names
readable inside a Latin page. Long text is wrapped here, line by line in logical order,
because wrapping text that is already in visual order would put the lines of a paragraph
in the wrong order.
"""

from __future__ import annotations

import re
from collections.abc import Sequence
from datetime import datetime
from functools import cache
from io import BytesIO
from typing import Any
from xml.sax.saxutils import escape

import arabic_reshaper
from bidi.algorithm import get_display
from reportlab.lib.colors import Color, HexColor
from reportlab.lib.enums import TA_LEFT, TA_RIGHT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import mm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen.canvas import Canvas
from reportlab.platypus import Flowable, Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

from aegis import __version__
from aegis.api.iap_text import (
    TEXT,
    class_label,
    normalise_lang,
    sector_kind_level,
    sector_number,
    translate_note,
    translate_road,
    weather_text,
)
from aegis.config import get_settings
from aegis.state.labels import hospital_label

INK = HexColor("#1F1A17")
MUTED = HexColor("#6B625A")
AMBER = HexColor("#C8781E")
PAPER = HexColor("#F6F1EA")
RULE = HexColor("#D9CFC3")

PAGE_W, PAGE_H = A4
MARGIN = 18 * mm
FRAME_W = PAGE_W - 2 * MARGIN
CELL_PAD = 4

DASH = "—"


@cache
def _font(bold: bool = False) -> str:
    """Register a Readex Pro weight once; fall back to Helvetica only if the file is missing."""
    name = "ReadexPro-SemiBold" if bold else "ReadexPro-Regular"
    path = get_settings().data_dir / "fonts" / f"{name}.ttf"
    if not path.exists():
        return "Helvetica-Bold" if bold else "Helvetica"
    pdfmetrics.registerFont(TTFont(name, str(path)))
    return name


_ARABIC_DIGITS = str.maketrans("0123456789", "٠١٢٣٤٥٦٧٨٩")
_LATIN = re.compile(r"[A-Za-z]")


def _digits(text: str) -> str:
    """Arabic-Indic digits for Arabic readers; a token with Latin letters (the incident
    id, a road code) keeps its digits so it still matches the console and the radio."""
    return " ".join(w if _LATIN.search(w) else w.translate(_ARABIC_DIGITS) for w in text.split(" "))


def _visual(text: str, rtl: bool = True) -> str:
    """Shape one line and put it in visual order around the page's base direction."""
    if rtl:
        text = _digits(text)
    return str(get_display(arabic_reshaper.reshape(text), base_dir="R" if rtl else "L"))


def _lines(text: str, width: float, size: float, font: str, rtl: bool = True) -> list[str]:
    """Wrap logical text to `width` points; each returned line is in visual order."""
    out: list[str] = []
    for para in text.split("\n"):
        line = ""
        for word in para.split():
            trial = f"{line} {word}" if line else word
            if line and pdfmetrics.stringWidth(_visual(trial, rtl), font, size) > width:
                out.append(_visual(line, rtl))
                line = word
            else:
                line = trial
        out.append(_visual(line, rtl))
    return out


def _para(text: object, style: ParagraphStyle, width: float) -> Paragraph:
    rtl = style.alignment == TA_RIGHT
    if not rtl:
        # Left-to-right text wraps natively; only Arabic glyphs need shaping per line.
        lines = [_visual(part, rtl=False) for part in str(text).split("\n")]
    else:
        # A small margin keeps ReportLab from re-wrapping a line that fits by a hair.
        lines = _lines(str(text), width - 4, style.fontSize, style.fontName, rtl)
    return Paragraph("<br/>".join(escape(line) for line in lines), style)


def _style(
    name: str,
    size: float,
    *,
    rtl: bool,
    color: Color = INK,
    bold: bool = False,
    before: float = 0,
    after: float = 0,
) -> ParagraphStyle:
    return ParagraphStyle(
        name,
        fontName=_font(bold),
        fontSize=size,
        leading=round(size * 1.4, 1),
        textColor=color,
        alignment=TA_RIGHT if rtl else TA_LEFT,
        spaceBefore=before,
        spaceAfter=after,
    )


def _styles(rtl: bool) -> dict[str, ParagraphStyle]:
    return {
        "title": _style("title", 20, rtl=rtl, bold=True),
        "meta": _style("meta", 9, rtl=rtl, color=MUTED),
        "heading": _style("heading", 13, rtl=rtl, bold=True, before=10, after=5),
        "body": _style("body", 10, rtl=rtl, after=4),
        "cell": _style("cell", 9, rtl=rtl),
        "head": _style("head", 9, rtl=rtl, color=PAPER, bold=True),
        "small": _style("small", 8, rtl=rtl, color=MUTED),
    }


def _table(
    header: Sequence[str] | None,
    rows: Sequence[Sequence[object]],
    widths: list[float],
    styles: dict[str, ParagraphStyle],
) -> Table:
    """A table in the page's direction: in Arabic the first logical column is on the right."""
    rtl = styles["cell"].alignment == TA_RIGHT
    inner = [w - 2 * CELL_PAD for w in widths]
    data: list[list[Paragraph]] = []
    if header:
        data.append([_para(h, styles["head"], w) for h, w in zip(header, inner, strict=True)])
    for row in rows:
        data.append([_para(c, styles["cell"], w) for c, w in zip(row, inner, strict=True)])
    if rtl:
        data, widths = [r[::-1] for r in data], widths[::-1]
    table = Table(data, colWidths=widths, repeatRows=1 if header else 0)
    style: list[tuple[Any, ...]] = [
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("LEFTPADDING", (0, 0), (-1, -1), CELL_PAD),
        ("RIGHTPADDING", (0, 0), (-1, -1), CELL_PAD),
        ("TOPPADDING", (0, 0), (-1, -1), 3),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
        ("LINEBELOW", (0, 0), (-1, -1), 0.5, RULE),
    ]
    if header:
        style.append(("BACKGROUND", (0, 0), (-1, 0), INK))
    else:
        label = -1 if rtl else 0
        style.append(("BACKGROUND", (label, 0), (label, -1), PAPER))
    table.setStyle(TableStyle(style))
    return table


def _fact(record: dict[str, Any], name: str) -> Any:
    fact = record.get(name)
    return fact.get("value") if isinstance(fact, dict) else None


def _fact_text(record: dict[str, Any], name: str, t: dict[str, Any]) -> str:
    """A record field as text; a conflict lists what the reports said instead of one guess."""
    fact = record.get(name)
    if not isinstance(fact, dict):
        return str(t["unknown"])
    if fact.get("value") is not None:
        return str(fact["value"])
    seen = list(dict.fromkeys(str(c["value"]) for c in fact.get("candidates") or []))
    if fact.get("status") == "conflicting" and seen:
        return str(t["conflicting"]) + " / ".join(seen)
    return str(t["unknown"])


def _number(value: float | int | None, unit: str = "") -> str:
    if value is None:
        return DASH
    text = f"{value:,.0f}" if float(value).is_integer() else f"{value:,.1f}"
    return f"{text} {unit}".strip()


def _burn(value: bool | None, t: dict[str, Any]) -> str:
    if value is None:
        return str(t["unconfirmed"])
    return str(t["yes"] if value else t["no"])


def _role(route: dict[str, Any], t: dict[str, Any]) -> str:
    stored = str(route.get("role") or "")
    for key, word in TEXT["ar"]["role"].items():
        if stored == word:
            return str(t["role"][key])
    if stored in t["role"]:
        return str(t["role"][stored])
    return stored or DASH


def _sector_label(sector: dict[str, Any], index: int, t: dict[str, Any]) -> str:
    kind_level = sector_kind_level(sector)
    if kind_level is None:
        return str(sector.get("sector", ""))
    kind, level = kind_level
    return str(
        t["sector"].format(
            i=sector_number(sector, index), kind=t["kind"][kind], level=t["level"][level]
        )
    )


def _hazard(sector: dict[str, Any], t: dict[str, Any]) -> str:
    model = sector.get("model")
    return (
        str(t["hazard"].get(model, sector.get("hazard", "")))
        if model
        else str(sector.get("hazard", ""))
    )


def _teams(sector: dict[str, Any], t: dict[str, Any]) -> list[str]:
    kind_level = sector_kind_level(sector)
    if kind_level in t["teams"]:
        return list(t["teams"][kind_level])
    return list(sector.get("teams") or [])


def _roads(lang: str, names: list[str] | None) -> list[str]:
    return [translate_road(lang, n) for n in names or []]


def _via(lang: str, text: str | None) -> str:
    """A detour's 'via' list, stored joined with the Arabic comma, in the page's punctuation."""
    if not text:
        return DASH
    parts = [translate_road(lang, p.strip()) for p in str(text).split("، ")]
    return str(TEXT[lang]["list_sep"]).join(parts)


def _when(stamp: str) -> str:
    try:
        return datetime.fromisoformat(stamp).strftime("%Y-%m-%d %H:%M UTC")
    except ValueError:
        return stamp


def _section(
    story: list[Flowable], title: str, styles: dict[str, ParagraphStyle], empty: str | None = None
) -> None:
    story.append(_para(title, styles["heading"], FRAME_W))
    if empty:
        story.append(_para(empty, styles["small"], FRAME_W))


def _footer_for(page_label: str, rtl: bool) -> Any:
    def draw(canvas: Canvas, doc: SimpleDocTemplate) -> None:
        canvas.saveState()
        canvas.setStrokeColor(AMBER)
        canvas.setLineWidth(1.2)
        canvas.line(MARGIN, PAGE_H - MARGIN + 6, PAGE_W - MARGIN, PAGE_H - MARGIN + 6)
        canvas.setFont(_font(), 8)
        canvas.setFillColor(MUTED)
        brand = f"AEGIS X {__version__}"
        page = _visual(page_label.format(n=doc.page), rtl)
        left, right = (brand, page) if rtl else (page, brand)
        canvas.drawString(MARGIN, MARGIN - 10, left)
        canvas.drawRightString(PAGE_W - MARGIN, MARGIN - 10, right)
        canvas.restoreState()

    return draw


def generate_iap_pdf(iap: dict[str, Any], run: dict[str, Any], lang: str = "ar") -> bytes:
    """Render a run's Incident Action Plan as an A4 PDF in `lang` (ar, en, fr, de or it)."""
    lang = normalise_lang(lang)
    t = TEXT[lang]
    rtl = lang == "ar"
    styles = _styles(rtl)
    unit = t["unit"]
    sep = str(t["list_sep"])
    unknown = str(t["unknown"])
    state = run.get("state") or {}
    record = state.get("record") or {}
    incident_id = iap.get("incident_id") or run.get("id", "")
    story: list[Flowable] = []

    story.append(_para(t["title"], styles["title"], FRAME_W))
    meta = t["meta"].format(id=incident_id, when=_when(str(iap.get("timestamp", ""))))
    story.append(_para(meta, styles["meta"], FRAME_W))
    story.append(Spacer(1, 6 * mm))

    # Summary
    labels = t["summary"]
    _section(story, t["sec"]["summary"], styles)
    klass = _fact(record, "incident_class")
    substance = _fact(record, "substance")
    un_number = _fact(record, "un_number")
    qty_kg = _fact(record, "quantity_kg")
    qty_m3 = _fact(record, "quantity_m3")
    casualties = _fact(record, "casualties_reported")
    if substance and un_number:
        substance_text = f"{substance} (UN {un_number})"
    else:
        substance_text = substance or unknown
    if qty_kg:
        quantity = _number(qty_kg, unit["kg"])
    elif qty_m3:
        quantity = _number(qty_m3, unit["m3"])
    else:
        quantity = unknown
    conditions = state.get("conditions")
    summary = [
        [labels["class"], class_label(lang, klass) if klass else unknown],
        [labels["place"], _fact_text(record, "place", t)],
        [labels["substance"], substance_text],
        [labels["quantity"], quantity],
        [labels["casualties"], _number(casualties) if casualties is not None else unknown],
        [
            labels["weather"],
            weather_text(
                lang,
                conditions if isinstance(conditions, dict) else None,
                iap.get("weather_summary"),
            ),
        ],
    ]
    story.append(_table(None, summary, [45 * mm, FRAME_W - 45 * mm], styles))

    # Sectors
    sectors = iap.get("sector_assignments") or []
    _section(story, t["sec"]["sectors"], styles, None if sectors else t["empty"]["sectors"])
    if sectors:
        rows = [
            [
                _sector_label(s, i, t),
                _hazard(s, t),
                _number(s.get("distance_m"), unit["m"]),
                _number(s.get("population")),
                sep.join(_roads(lang, s.get("closed_roads"))) or DASH,
                sep.join(_teams(s, t)) or DASH,
            ]
            for i, s in enumerate(sectors, start=1)
        ]
        widths = [32 * mm, 28 * mm, 18 * mm, 18 * mm, 36 * mm, FRAME_W - 132 * mm]
        story.append(_table(t["h_sectors"], rows, widths, styles))

    # Closures
    closures = iap.get("closures") or []
    _section(story, t["sec"]["closures"], styles, None if closures else t["empty"]["closures"])
    if closures:
        rows = [
            [translate_road(lang, c.get("road_name")), f"{c.get('lat')}, {c.get('lon')}"]
            for c in closures
        ]
        story.append(_table(t["h_closures"], rows, [FRAME_W - 50 * mm, 50 * mm], styles))

    # Detours
    detours = iap.get("detours") or []
    _section(story, t["sec"]["detours"], styles, None if detours else t["empty"]["detours"])
    if detours:
        rows = [
            [
                translate_road(lang, d.get("closed_road")),
                _via(lang, d.get("detour_via")),
                _number(d.get("detour_length_km"), unit["km"]),
                _number(d.get("estimated_delay_min"), unit["min"]),
            ]
            for d in detours
        ]
        widths = [45 * mm, FRAME_W - 95 * mm, 25 * mm, 25 * mm]
        story.append(_table(t["h_detours"], rows, widths, styles))

    # Response routes
    routes = iap.get("response_routes") or []
    _section(story, t["sec"]["routes"], styles, None if routes else t["empty"]["routes"])
    if routes:
        rows = [
            [
                hospital_label(r.get("to"), lang),
                _role(r, t),
                _number(r.get("patients")),
                _number(r.get("travel_time_min"), unit["min"]),
                _burn(r.get("burn_capable"), t),
            ]
            for r in routes
        ]
        widths = [FRAME_W - 100 * mm, 22 * mm, 22 * mm, 28 * mm, 28 * mm]
        story.append(_table(t["h_routes"], rows, widths, styles))
        story.append(_para(t["routes_note"], styles["small"], FRAME_W))

    # Resources and command
    resources = iap.get("resources") or {}
    _section(story, t["sec"]["resources"], styles)
    rows = [[label, _number(resources.get(key))] for key, label in t["resources"].items()]
    story.append(_table(None, rows, [60 * mm, FRAME_W - 60 * mm], styles))

    command = iap.get("command") or {}
    _section(story, t["sec"]["command"], styles)
    stored_ar = TEXT["ar"]["command_value"]
    rows = []
    for key, label in t["command"].items():
        value = command.get(key)
        if value and value == stored_ar.get(key):
            value = t["command_value"].get(key, value)
        rows.append([label, value or DASH])
    story.append(_table(None, rows, [45 * mm, FRAME_W - 45 * mm], styles))

    # Notes
    notes = iap.get("notes") or []
    if notes:
        _section(story, t["sec"]["notes"], styles)
        for note in notes:
            story.append(_para(f"• {translate_note(lang, str(note))}", styles["body"], FRAME_W))

    story.append(Spacer(1, 6 * mm))
    story.append(_para(t["disclaimer"], styles["small"], FRAME_W))

    buffer = BytesIO()
    doc = SimpleDocTemplate(
        buffer,
        pagesize=A4,
        rightMargin=MARGIN,
        leftMargin=MARGIN,
        topMargin=MARGIN,
        bottomMargin=MARGIN,
        title=f"{t['title']} {incident_id}",
        author="AEGIS X",
        lang=lang,
    )
    footer = _footer_for(str(t["page"]), rtl)
    doc.build(story, onFirstPage=footer, onLaterPages=footer)
    return buffer.getvalue()
