"""The Incident Action Plan as a printable Arabic PDF.

ReportLab lays text out left to right, so every Arabic string is shaped (joined letter
forms) and put into visual order before it is drawn. Long text is wrapped here, line by
line in logical order, because wrapping text that is already in visual order would put
the lines of a paragraph in the wrong order.
"""

from __future__ import annotations

from datetime import datetime
from functools import cache
from io import BytesIO
from typing import Any
from xml.sax.saxutils import escape

import arabic_reshaper
from bidi.algorithm import get_display
from reportlab.lib.colors import Color, HexColor
from reportlab.lib.enums import TA_RIGHT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import mm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen.canvas import Canvas
from reportlab.platypus import Flowable, Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

from aegis import __version__
from aegis.config import get_settings

INK = HexColor("#1F1A17")
MUTED = HexColor("#6B625A")
AMBER = HexColor("#C8781E")
PAPER = HexColor("#F6F1EA")
RULE = HexColor("#D9CFC3")

PAGE_W, PAGE_H = A4
MARGIN = 18 * mm
FRAME_W = PAGE_W - 2 * MARGIN
CELL_PAD = 4

CLASS_AR = {
    "flammable_liquid_fire": "حريق سائل قابل للاشتعال",
    "pressurised_gas": "تسرب غاز مضغوط",
    "explosion": "انفجار",
    "toxic_release": "انبعاث سام",
    "large_fire_smoke": "حريق كبير ودخان",
    "mass_casualty": "حادث إصابات جماعية",
}
COMMAND_LABELS = {
    "incident_commander": "قائد الحادث",
    "operations_chief": "رئيس العمليات",
    "safety_officer": "ضابط السلامة",
    "liaison_officer": "ضابط الاتصال",
}
RESOURCE_LABELS = {
    "patients_to_transport": "المصابون المطلوب نقلهم",
    "hospitals_receiving": "مستشفيات الاستقبال",
    "hospitals_on_standby": "مستشفيات الاحتياط",
    "burn_capable_hospitals": "مستشفيات بوحدة حروق",
    "closure_points": "نقاط الإغلاق",
    "detours": "المسارات البديلة",
    "sectors": "القطاعات",
}
UNKNOWN = "غير معروف"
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


def _visual(text: str) -> str:
    """Shape one line of Arabic (or mixed) text and put it in visual order."""
    return str(get_display(arabic_reshaper.reshape(text)))


def _lines(text: str, width: float, size: float, font: str) -> list[str]:
    """Wrap logical text to `width` points; each returned line is in visual order."""
    out: list[str] = []
    for para in text.split("\n"):
        line = ""
        for word in para.split():
            trial = f"{line} {word}" if line else word
            if line and pdfmetrics.stringWidth(_visual(trial), font, size) > width:
                out.append(_visual(line))
                line = word
            else:
                line = trial
        out.append(_visual(line))
    return out


def _para(text: object, style: ParagraphStyle, width: float) -> Paragraph:
    lines = _lines(str(text), width, style.fontSize, style.fontName)
    return Paragraph("<br/>".join(escape(line) for line in lines), style)


def _style(
    name: str,
    size: float,
    *,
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
        alignment=TA_RIGHT,
        spaceBefore=before,
        spaceAfter=after,
    )


def _styles() -> dict[str, ParagraphStyle]:
    return {
        "title": _style("title", 20, bold=True),
        "meta": _style("meta", 9, color=MUTED),
        "heading": _style("heading", 13, bold=True, before=10, after=5),
        "body": _style("body", 10, after=4),
        "cell": _style("cell", 9),
        "head": _style("head", 9, color=PAPER, bold=True),
        "small": _style("small", 8, color=MUTED),
    }


def _table(
    header: list[str] | None,
    rows: list[list[object]],
    widths: list[float],
    styles: dict[str, ParagraphStyle],
) -> Table:
    """A right-to-left table: the first logical column is drawn on the right."""
    inner = [w - 2 * CELL_PAD for w in widths]
    data: list[list[Paragraph]] = []
    if header:
        data.append([_para(h, styles["head"], w) for h, w in zip(header, inner, strict=True)])
    for row in rows:
        data.append([_para(c, styles["cell"], w) for c, w in zip(row, inner, strict=True)])
    table = Table([r[::-1] for r in data], colWidths=widths[::-1], repeatRows=1 if header else 0)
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
        style.append(("BACKGROUND", (-1, 0), (-1, -1), PAPER))
    table.setStyle(TableStyle(style))
    return table


def _fact(record: dict[str, Any], name: str) -> Any:
    fact = record.get(name)
    return fact.get("value") if isinstance(fact, dict) else None


def _fact_text(record: dict[str, Any], name: str) -> str:
    """A record field as text; a conflict lists what the reports said instead of one guess."""
    fact = record.get(name)
    if not isinstance(fact, dict):
        return UNKNOWN
    if fact.get("value") is not None:
        return str(fact["value"])
    seen = list(dict.fromkeys(str(c["value"]) for c in fact.get("candidates") or []))
    if fact.get("status") == "conflicting" and seen:
        return "متضارب: " + " / ".join(seen)
    return UNKNOWN


def _number(value: float | int | None, unit: str = "") -> str:
    if value is None:
        return DASH
    text = f"{value:,.0f}" if float(value).is_integer() else f"{value:,.1f}"
    return f"{text} {unit}".strip()


def _burn(value: bool | None) -> str:
    return {True: "نعم", False: "لا"}.get(value, "غير مؤكد") if value is not None else "غير مؤكد"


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


def _footer(canvas: Canvas, doc: SimpleDocTemplate) -> None:
    canvas.saveState()
    canvas.setStrokeColor(AMBER)
    canvas.setLineWidth(1.2)
    canvas.line(MARGIN, PAGE_H - MARGIN + 6, PAGE_W - MARGIN, PAGE_H - MARGIN + 6)
    canvas.setFont(_font(), 8)
    canvas.setFillColor(MUTED)
    canvas.drawString(MARGIN, MARGIN - 10, f"AEGIS X {__version__}")
    canvas.drawRightString(PAGE_W - MARGIN, MARGIN - 10, _visual(f"صفحة {doc.page}"))
    canvas.restoreState()


def generate_iap_pdf(iap: dict[str, Any], run: dict[str, Any]) -> bytes:
    """Render a run's Incident Action Plan as an A4 PDF."""
    styles = _styles()
    state = run.get("state") or {}
    record = state.get("record") or {}
    incident_id = iap.get("incident_id") or run.get("id", "")
    story: list[Flowable] = []

    story.append(_para("خطة عمل الحادث", styles["title"], FRAME_W))
    story.append(
        _para(
            f"الحادث {incident_id} · صدرت {_when(str(iap.get('timestamp', '')))}",
            styles["meta"],
            FRAME_W,
        )
    )
    story.append(Spacer(1, 6 * mm))

    # Summary
    _section(story, "ملخص الحادث", styles)
    klass = _fact(record, "incident_class")
    substance = _fact(record, "substance")
    un_number = _fact(record, "un_number")
    qty_kg = _fact(record, "quantity_kg")
    qty_m3 = _fact(record, "quantity_m3")
    casualties = _fact(record, "casualties_reported")
    if substance and un_number:
        substance_text = f"{substance} (UN {un_number})"
    else:
        substance_text = substance or UNKNOWN
    if qty_kg:
        quantity = _number(qty_kg, "كجم")
    elif qty_m3:
        quantity = _number(qty_m3, "م³")
    else:
        quantity = UNKNOWN
    summary = [
        ["نوع الحادث", CLASS_AR.get(klass, klass) if klass else UNKNOWN],
        ["المكان", _fact_text(record, "place")],
        ["المادة", substance_text],
        ["الكمية", quantity],
        ["المصابون المبلغ عنهم", _number(casualties) if casualties is not None else UNKNOWN],
        ["الطقس", iap.get("weather_summary") or UNKNOWN],
    ]
    story.append(_table(None, summary, [45 * mm, FRAME_W - 45 * mm], styles))

    # Sectors
    sectors = iap.get("sector_assignments") or []
    _section(story, "القطاعات والفرق", styles, None if sectors else "لم تُحسب مناطق خطر.")
    if sectors:
        rows = [
            [
                s.get("sector", ""),
                s.get("hazard", ""),
                _number(s.get("distance_m"), "م"),
                _number(s.get("population")),
                "، ".join(s.get("closed_roads") or []) or DASH,
                "، ".join(s.get("teams") or []) or DASH,
            ]
            for s in sectors
        ]
        widths = [32 * mm, 28 * mm, 18 * mm, 18 * mm, 36 * mm, FRAME_W - 132 * mm]
        header = ["القطاع", "الخطر", "المدى", "السكان (تقدير)", "الطرق المغلقة", "الفرق"]
        story.append(_table(header, rows, widths, styles))

    # Closures
    closures = iap.get("closures") or []
    _section(story, "إغلاق الطرق", styles, None if closures else "لا توجد إغلاقات في هذه الخطة.")
    if closures:
        rows = [
            [c.get("road_name") or "طريق غير مسمى", f"{c.get('lat')}, {c.get('lon')}"]
            for c in closures
        ]
        story.append(_table(["الطريق", "نقطة الإغلاق"], rows, [FRAME_W - 50 * mm, 50 * mm], styles))

    # Detours
    detours = iap.get("detours") or []
    _section(story, "المسارات البديلة", styles, None if detours else "لا توجد مسارات بديلة لازمة.")
    if detours:
        rows = [
            [
                d.get("closed_road", ""),
                d.get("detour_via", ""),
                _number(d.get("detour_length_km"), "كم"),
                _number(d.get("estimated_delay_min"), "د"),
            ]
            for d in detours
        ]
        widths = [45 * mm, FRAME_W - 95 * mm, 25 * mm, 25 * mm]
        header = ["الطريق المغلق", "عبر", "طول البديل", "التأخير"]
        story.append(_table(header, rows, widths, styles))

    # Response routes
    routes = iap.get("response_routes") or []
    _section(story, "نقل المصابين", styles, None if routes else "لا يوجد نقل مخطط.")
    if routes:
        rows = [
            [
                r.get("to", ""),
                r.get("role", ""),
                _number(r.get("patients")),
                _number(r.get("travel_time_min"), "د"),
                _burn(r.get("burn_capable")),
            ]
            for r in routes
        ]
        widths = [FRAME_W - 100 * mm, 22 * mm, 22 * mm, 28 * mm, 28 * mm]
        header = ["المستشفى", "الدور", "المصابون", "زمن الوصول", "وحدة حروق"]
        story.append(_table(header, rows, widths, styles))
        story.append(
            _para("الانطلاق من نقطة تجميع المصابين خارج المنطقة الحمراء.", styles["small"], FRAME_W)
        )

    # Resources and command
    resources = iap.get("resources") or {}
    _section(story, "الموارد", styles)
    rows = [[label, _number(resources.get(key))] for key, label in RESOURCE_LABELS.items()]
    story.append(_table(None, rows, [60 * mm, FRAME_W - 60 * mm], styles))

    command = iap.get("command") or {}
    _section(story, "هيكل القيادة", styles)
    rows = [[label, command.get(key) or DASH] for key, label in COMMAND_LABELS.items()]
    story.append(_table(None, rows, [45 * mm, FRAME_W - 45 * mm], styles))

    # Notes
    notes = iap.get("notes") or []
    if notes:
        _section(story, "ملاحظات", styles)
        for note in notes:
            story.append(_para(f"• {note}", styles["body"], FRAME_W))

    story.append(Spacer(1, 6 * mm))
    story.append(
        _para(
            "هذه الخطة تقديرات أولية من نماذج فيزيائية وبيانات مفتوحة، وكل رقم فيها مسجل في "
            "سجل التدقيق. لا تغني عن تقييم الموقع وقرار القائد الميداني.",
            styles["small"],
            FRAME_W,
        )
    )

    buffer = BytesIO()
    doc = SimpleDocTemplate(
        buffer,
        pagesize=A4,
        rightMargin=MARGIN,
        leftMargin=MARGIN,
        topMargin=MARGIN,
        bottomMargin=MARGIN,
        title=f"Incident Action Plan {incident_id}",
        author="AEGIS X",
    )
    doc.build(story, onFirstPage=_footer, onLaterPages=_footer)
    return buffer.getvalue()
