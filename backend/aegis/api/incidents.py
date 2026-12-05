"""Incident endpoints: start a run, read its state and ledger, stream its events."""

from __future__ import annotations

import asyncio
import json
import time
from collections import defaultdict, deque
from collections.abc import AsyncIterator
from datetime import UTC, datetime
from pathlib import Path
from typing import Any, Literal

import yaml
from fastapi import APIRouter, HTTPException, Request
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field

from aegis.api.engine import Engine
from aegis.state.incident import Channel, Lang, Report

FINAL_EVENTS = {"run.finished", "run.failed"}
POLL_S = 0.4
KEEPALIVE_S = 15.0
STREAM_LIMIT_S = 600.0


class ReportIn(BaseModel):
    text: str = Field(min_length=1, max_length=4000)
    lang: Lang = "ar"
    channel: Channel = "call"
    lat: float | None = Field(default=None, ge=-90, le=90)
    lon: float | None = Field(default=None, ge=-180, le=180)
    received_at: datetime | None = None


class IncidentIn(BaseModel):
    reports: list[ReportIn] = Field(min_length=1)
    mode: Literal["live", "replay"] = "live"
    reference_time: datetime | None = None


class RateLimiter:
    """Sliding one-minute window per client address."""

    def __init__(self, per_minute: int) -> None:
        self.per_minute = per_minute
        self._hits: dict[str, deque[float]] = defaultdict(deque)

    def allow(self, client: str) -> bool:
        now = time.monotonic()
        hits = self._hits[client]
        while hits and now - hits[0] > 60:
            hits.popleft()
        if len(hits) >= self.per_minute:
            return False
        hits.append(now)
        return True


def _sse(seq: int, type_: str, payload: dict[str, Any]) -> str:
    return f"id: {seq}\nevent: {type_}\ndata: {json.dumps(payload, ensure_ascii=False)}\n\n"


def incidents_router(engine: Engine) -> APIRouter:
    router = APIRouter()
    limiter = RateLimiter(engine.settings.runs_per_ip_per_minute)
    incidents_dir = engine.settings.data_dir / "incidents"

    @router.post("/incidents", status_code=202)
    def create_incident(body: IncidentIn, request: Request) -> dict[str, str]:
        client = request.client.host if request.client else "unknown"
        if not limiter.allow(client):
            raise HTTPException(429, "Too many new runs. Wait a minute and try again.")
        if len(body.reports) > engine.settings.max_reports_per_run:
            raise HTTPException(422, f"At most {engine.settings.max_reports_per_run} reports.")
        if body.mode == "replay" and body.reference_time is None:
            raise HTTPException(422, "Replay needs reference_time.")
        now = datetime.now(UTC)
        reports = [
            Report(
                text=r.text,
                lang=r.lang,
                channel=r.channel,
                lat=r.lat,
                lon=r.lon,
                received_at=r.received_at or body.reference_time or now,
            )
            for r in body.reports
        ]
        run_id = engine.submit(reports, mode=body.mode, reference_time=body.reference_time)
        return {"id": run_id, "events": f"/api/v1/incidents/{run_id}/events"}

    @router.get("/incidents/{run_id}")
    def get_incident(run_id: str) -> dict[str, Any]:
        run = engine.store.run(run_id)
        if run is None:
            raise HTTPException(404, "Run not found.")
        return run

    @router.get("/incidents/{run_id}/ledger")
    def get_ledger(run_id: str) -> list[dict[str, Any]]:
        if engine.store.run(run_id) is None:
            raise HTTPException(404, "Run not found.")
        return [e.model_dump(mode="json") for e in engine.store.ledger_entries(run_id)]

    @router.get("/incidents/{run_id}/events")
    async def stream_events(run_id: str, request: Request) -> StreamingResponse:
        if engine.store.run(run_id) is None:
            raise HTTPException(404, "Run not found.")
        header = request.headers.get("last-event-id", "0")
        start = int(header) if header.isdigit() else 0

        async def generate() -> AsyncIterator[str]:
            seq = start
            began = last_sent = time.monotonic()
            yield "retry: 2000\n\n"
            while time.monotonic() - began < STREAM_LIMIT_S:
                if await request.is_disconnected():
                    return
                events = await asyncio.to_thread(engine.store.events_since, run_id, seq)
                for event in events:
                    seq = event.seq
                    yield _sse(event.seq, event.type, event.payload)
                    last_sent = time.monotonic()
                    if event.type in FINAL_EVENTS:
                        return
                if time.monotonic() - last_sent > KEEPALIVE_S:
                    yield ": keep-alive\n\n"
                    last_sent = time.monotonic()
                await asyncio.sleep(POLL_S)

        return StreamingResponse(
            generate(),
            media_type="text/event-stream",
            headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"},
        )

    @router.get("/reference-incidents")
    def list_reference_incidents() -> list[dict[str, Any]]:
        out = []
        for path in sorted(incidents_dir.glob("*.yaml")):
            data = _load_yaml(path)
            out.append(
                {
                    "id": data["id"],
                    "title": data["title"],
                    "date": str(data["date"]),
                    "class": data["class"],
                    "location": {
                        "lat": data["location"]["lat"],
                        "lon": data["location"]["lon"],
                        "description": data["location"].get("description"),
                    },
                }
            )
        return out

    @router.get("/reference-incidents/{incident_id}")
    def get_reference_incident(incident_id: str) -> dict[str, Any]:
        path = incidents_dir / f"{incident_id}.yaml"
        if not incident_id.replace("-", "").isalnum() or not path.is_file():
            raise HTTPException(404, "Reference incident not found.")
        return _load_yaml(path)

    @router.get("/incidents/{run_id}/what-if")
    def get_what_if(run_id: str) -> dict[str, Any]:
        run = engine.store.run(run_id)
        if run is None:
            raise HTTPException(404, "Run not found.")
        state = run.get("state", {})
        scenarios = state.get("counterfactual_plans", [])
        baseline = None
        for s in scenarios:
            if s.get("intervention") == "baseline":
                baseline = s
                break
        if baseline is None and scenarios:
            baseline = scenarios[0]
        return {"baseline": baseline, "scenarios": scenarios}

    @router.get("/incidents/{run_id}/iap.pdf")
    async def get_iap_pdf(run_id: str) -> StreamingResponse:
        run = engine.store.run(run_id)
        if run is None:
            raise HTTPException(404, "Run not found.")
        iap = run.get("state", {}).get("iap")
        if not iap:
            raise HTTPException(404, "IAP not generated yet.")
        pdf_bytes = await asyncio.to_thread(generate_iap_pdf, iap, run)
        return StreamingResponse(
            iter([pdf_bytes]),
            media_type="application/pdf",
            headers={"Content-Disposition": f'inline; filename="iap-{run_id}.pdf"'},
        )

    @router.post("/incidents/{run_id}/chat")
    async def chat(run_id: str, body: dict[str, Any]) -> dict[str, Any]:
        run = engine.store.run(run_id)
        if run is None:
            raise HTTPException(404, "Run not found.")
        messages = body.get("messages", [])
        lang = body.get("lang", "ar")
        response = await asyncio.to_thread(run_chat, run, messages, lang)
        return response

    @router.get("/incidents/{run_id}/trace")
    def get_trace(run_id: str) -> dict[str, Any]:
        run = engine.store.run(run_id)
        if run is None:
            raise HTTPException(404, "Run not found.")
        return build_trace(run_id, engine)

    return router


def _load_yaml(path: Path) -> dict[str, Any]:
    data = yaml.safe_load(path.read_text(encoding="utf-8"))
    assert isinstance(data, dict)
    return data


def generate_iap_pdf(iap: dict[str, Any], run: dict[str, Any]) -> bytes:
    """Generate IAP PDF using reportlab with Arabic support."""
    import os
    from io import BytesIO

    from reportlab.lib.colors import HexColor
    from reportlab.lib.enums import TA_CENTER, TA_RIGHT
    from reportlab.lib.pagesizes import A4
    from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
    from reportlab.lib.units import mm
    from reportlab.pdfbase import pdfmetrics
    from reportlab.pdfbase.ttfonts import TTFont
    from reportlab.platypus import (
        Flowable,
        Paragraph,
        SimpleDocTemplate,
        Spacer,
        Table,
        TableStyle,
    )

    # Register Arabic font if available
    font_path = os.path.join(
        os.path.dirname(__file__), "..", "..", "data", "fonts", "ReadexPro-VariableFont_wght.ttf"
    )
    if os.path.exists(font_path):
        pdfmetrics.registerFont(TTFont("ReadexPro", font_path))
        pdfmetrics.registerFont(TTFont("ReadexPro-Bold", font_path))
        arabic_font = "ReadexPro"
    else:
        arabic_font = "Helvetica"

    buffer = BytesIO()
    doc = SimpleDocTemplate(
        buffer,
        pagesize=A4,
        rightMargin=20 * mm,
        leftMargin=20 * mm,
        topMargin=20 * mm,
        bottomMargin=20 * mm,
    )
    styles = getSampleStyleSheet()

    # Custom styles
    styles.add(
        ParagraphStyle(
            "ArabicTitle",
            parent=styles["Title"],
            fontName=arabic_font,
            fontSize=18,
            alignment=TA_CENTER,
            spaceAfter=12,
            textColor=HexColor("#12202B"),
        )
    )
    styles.add(
        ParagraphStyle(
            "ArabicHeading",
            parent=styles["Heading1"],
            fontName=arabic_font,
            fontSize=14,
            alignment=TA_RIGHT,
            spaceBefore=12,
            spaceAfter=6,
            textColor=HexColor("#12202B"),
        )
    )
    styles.add(
        ParagraphStyle(
            "ArabicBody",
            parent=styles["Normal"],
            fontName=arabic_font,
            fontSize=10,
            alignment=TA_RIGHT,
            leading=14,
            spaceAfter=6,
        )
    )
    styles.add(
        ParagraphStyle(
            "ArabicSmall",
            parent=styles["Normal"],
            fontName=arabic_font,
            fontSize=8,
            alignment=TA_RIGHT,
            leading=10,
            spaceAfter=4,
            textColor=HexColor("#666666"),
        )
    )

    story: list[Flowable] = []
    record = run.get("record", {})
    incident_id = iap.get("incident_id", "unknown")
    timestamp = iap.get("timestamp", "")

    # Title
    story.append(Paragraph("خطة إجراءات الحادث", styles["ArabicTitle"]))
    story.append(Paragraph(f"#{incident_id}", styles["ArabicHeading"]))
    story.append(Paragraph(timestamp, styles["ArabicSmall"]))
    story.append(Spacer(1, 10 * mm))

    # Incident Summary
    story.append(Paragraph("ملخص الحادث", styles["ArabicHeading"]))
    place = record.get("place", {}).get("value", "غير معروف")
    iclass = record.get("incident_class", {}).get("value", "غير معروف")
    substance = record.get("substance", {}).get("value", "غير معروف")
    un_num = record.get("un_number", {}).get("value", "غير معروف")
    qty_kg = record.get("quantity_kg", {}).get("value")
    qty_m3 = record.get("quantity_m3", {}).get("value")
    casualties = record.get("casualties_reported", {}).get("value", 0)

    qty_text = ""
    if qty_kg:
        qty_text = f"{qty_kg} كجم"
    elif qty_m3:
        qty_text = f"{qty_m3} م³"
    else:
        qty_text = "غير معروف"

    summary_data = [
        ["النوع", iclass],
        ["المكان", place],
        ["المادة", f"{substance} (UN {un_num})"],
        ["الكمية", qty_text],
        ["المصابون المبلغ عنهم", str(casualties)],
    ]
    t = Table(summary_data, colWidths=[50 * mm, 120 * mm])
    t.setStyle(
        TableStyle(
            [
                ("FONTNAME", (0, 0), (-1, -1), arabic_font),
                ("FONTSIZE", (0, 0), (-1, -1), 10),
                ("ALIGN", (0, 0), (0, -1), "RIGHT"),
                ("ALIGN", (1, 0), (1, -1), "RIGHT"),
                ("TEXTCOLOR", (0, 0), (-1, -1), HexColor("#12202B")),
                ("BACKGROUND", (0, 0), (0, -1), HexColor("#E8EEF3")),
                ("GRID", (0, 0), (-1, -1), 0.5, HexColor("#CCCCCC")),
                ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
            ]
        )
    )
    story.append(t)
    story.append(Spacer(1, 6 * mm))

    # Hazard Zones
    story.append(Paragraph("مناطق الخطر", styles["ArabicHeading"]))
    zones = iap.get("hazard_zones", [])
    if zones:
        zone_data = [["المنطقة", "المستوى", "النوع", "المسافة (م)", "السكان"]]
        for z in zones:
            level_ar = {"red": "أحمر", "orange": "برتقالي", "yellow": "أصفر"}.get(
                z.get("level", ""), z.get("level", "")
            )
            kind_ar = "طوق" if z.get("kind") == "cordon" else "البقاء في المباني"
            dist = z.get("distance_m", 0)
            pop = z.get("population_central", 0)
            zone_data.append(
                [z.get("model", ""), level_ar, kind_ar, str(int(dist)), f"{int(pop):,}"]
            )
        t = Table(zone_data, colWidths=[40 * mm, 25 * mm, 30 * mm, 30 * mm, 40 * mm])
        t.setStyle(
            TableStyle(
                [
                    ("FONTNAME", (0, 0), (-1, -1), arabic_font),
                    ("FONTSIZE", (0, 0), (-1, -1), 9),
                    ("BACKGROUND", (0, 0), (-1, 0), HexColor("#12202B")),
                    ("TEXTCOLOR", (0, 0), (-1, 0), HexColor("#FFFFFF")),
                    ("ALIGN", (0, 0), (-1, -1), "CENTER"),
                    ("GRID", (0, 0), (-1, -1), 0.5, HexColor("#CCCCCC")),
                ]
            )
        )
        story.append(t)
    else:
        story.append(Paragraph("لا توجد مناطق خطر", styles["ArabicBody"]))
    story.append(Spacer(1, 6 * mm))

    # Road Closures
    story.append(Paragraph("إغلاقات الطرق", styles["ArabicHeading"]))
    closures = iap.get("closures", [])
    if closures:
        clos_data = [["الطريق", "خط العرض", "خط الطول"]]
        for c in closures:
            clos_data.append(
                [c.get("road_name", ""), f"{c.get('lat', 0):.4f}", f"{c.get('lon', 0):.4f}"]
            )
        t = Table(clos_data, colWidths=[100 * mm, 40 * mm, 40 * mm])
        t.setStyle(
            TableStyle(
                [
                    ("FONTNAME", (0, 0), (-1, -1), arabic_font),
                    ("FONTSIZE", (0, 0), (-1, -1), 9),
                    ("BACKGROUND", (0, 0), (-1, 0), HexColor("#12202B")),
                    ("TEXTCOLOR", (0, 0), (-1, 0), HexColor("#FFFFFF")),
                    ("GRID", (0, 0), (-1, -1), 0.5, HexColor("#CCCCCC")),
                ]
            )
        )
        story.append(t)
    else:
        story.append(Paragraph("لا توجد إغلاقات", styles["ArabicBody"]))
    story.append(Spacer(1, 6 * mm))

    # Detours
    story.append(Paragraph("المسارات البديلة", styles["ArabicHeading"]))
    detours = iap.get("detours", [])
    if detours:
        det_data = [["الطريق المغلق", "المسار البديل", "التأخير (دقيقة)"]]
        for d in detours:
            det_data.append(
                [
                    d.get("closed_road", ""),
                    d.get("detour_via", ""),
                    str(d.get("estimated_delay_min", 0)),
                ]
            )
        t = Table(det_data, colWidths=[50 * mm, 80 * mm, 30 * mm])
        t.setStyle(
            TableStyle(
                [
                    ("FONTNAME", (0, 0), (-1, -1), arabic_font),
                    ("FONTSIZE", (0, 0), (-1, -1), 9),
                    ("BACKGROUND", (0, 0), (-1, 0), HexColor("#12202B")),
                    ("TEXTCOLOR", (0, 0), (-1, 0), HexColor("#FFFFFF")),
                    ("GRID", (0, 0), (-1, -1), 0.5, HexColor("#CCCCCC")),
                ]
            )
        )
        story.append(t)
    else:
        story.append(Paragraph("لا توجد مسارات بديلة", styles["ArabicBody"]))
    story.append(Spacer(1, 6 * mm))

    # Response Routes
    story.append(Paragraph("مسارات الاستجابة", styles["ArabicHeading"]))
    routes = iap.get("response_routes", [])
    if routes:
        route_data = [["من", "إلى", "الوقت (دقيقة)", "المصابون", "وحدة حروق"]]
        for r in routes:
            route_data.append(
                [
                    r.get("from", ""),
                    r.get("to", ""),
                    str(r.get("travel_time_min", 0)),
                    str(r.get("patients", 0)),
                    "نعم" if r.get("burn_capable") else "لا",
                ]
            )
        t = Table(route_data, colWidths=[50 * mm, 50 * mm, 25 * mm, 20 * mm, 25 * mm])
        t.setStyle(
            TableStyle(
                [
                    ("FONTNAME", (0, 0), (-1, -1), arabic_font),
                    ("FONTSIZE", (0, 0), (-1, -1), 9),
                    ("BACKGROUND", (0, 0), (-1, 0), HexColor("#12202B")),
                    ("TEXTCOLOR", (0, 0), (-1, 0), HexColor("#FFFFFF")),
                    ("GRID", (0, 0), (-1, -1), 0.5, HexColor("#CCCCCC")),
                ]
            )
        )
        story.append(t)
    else:
        story.append(Paragraph("لا توجد مسارات استجابة", styles["ArabicBody"]))
    story.append(Spacer(1, 6 * mm))

    # Sector Assignments
    story.append(Paragraph("توزيع القطاعات", styles["ArabicHeading"]))
    sectors = iap.get("sector_assignments", [])
    if sectors:
        sec_data = [["القطاع", "النموذج", "الخطر", "المسافة", "السكان", "الطرق المغلقة", "الفرق"]]
        for s in sectors:
            sec_data.append(
                [
                    s.get("sector", ""),
                    s.get("model", ""),
                    s.get("hazard", ""),
                    f"{int(s.get('distance_m', 0))} م" if s.get("distance_m") else "—",
                    f"{int(s.get('population', 0)):,}",
                    ", ".join(s.get("closed_roads", [])),
                    ", ".join(s.get("teams", [])),
                ]
            )
        t = Table(
            sec_data, colWidths=[30 * mm, 25 * mm, 25 * mm, 20 * mm, 20 * mm, 40 * mm, 30 * mm]
        )
        t.setStyle(
            TableStyle(
                [
                    ("FONTNAME", (0, 0), (-1, -1), arabic_font),
                    ("FONTSIZE", (0, 0), (-1, -1), 8),
                    ("BACKGROUND", (0, 0), (-1, 0), HexColor("#12202B")),
                    ("TEXTCOLOR", (0, 0), (-1, 0), HexColor("#FFFFFF")),
                    ("GRID", (0, 0), (-1, -1), 0.5, HexColor("#CCCCCC")),
                ]
            )
        )
        story.append(t)
    else:
        story.append(Paragraph("لا توجد قطاعات محددة", styles["ArabicBody"]))
    story.append(Spacer(1, 6 * mm))

    # Resources & Command
    story.append(Paragraph("الموارد والقيادة", styles["ArabicHeading"]))
    resources = iap.get("resources", {})
    command = iap.get("command", {})
    res_data = [
        ["سيارات الإسعاف", str(resources.get("ambulances", 0))],
        ["المستشفيات في الخطة", str(resources.get("hospitals_in_plan", 0))],
        ["مستشفيات قادرة على الحروق", str(resources.get("burn_capable_hospitals", 0))],
        ["نقاط الإغلاق", str(resources.get("closure_points", 0))],
    ]
    t = Table(res_data, colWidths=[80 * mm, 40 * mm])
    t.setStyle(
        TableStyle(
            [
                ("FONTNAME", (0, 0), (-1, -1), arabic_font),
                ("FONTSIZE", (0, 0), (-1, -1), 10),
                ("BACKGROUND", (0, 0), (-1, -1), HexColor("#F8F8F8")),
                ("GRID", (0, 0), (-1, -1), 0.5, HexColor("#CCCCCC")),
            ]
        )
    )
    story.append(t)
    story.append(Spacer(1, 4 * mm))

    cmd_data = [
        ["قائد الحادث", command.get("incident_commander", "لم يُعين")],
        ["قائد العمليات", command.get("operations_chief", "لم يُعين")],
        ["ضابط السلامة", command.get("safety_officer", "لم يُعين")],
        ["ضابط الارتباط", command.get("liaison_officer", "لم يُعين")],
    ]
    t = Table(cmd_data, colWidths=[80 * mm, 90 * mm])
    t.setStyle(
        TableStyle(
            [
                ("FONTNAME", (0, 0), (-1, -1), arabic_font),
                ("FONTSIZE", (0, 0), (-1, -1), 10),
                ("BACKGROUND", (0, 0), (-1, -1), HexColor("#F8F8F8")),
                ("GRID", (0, 0), (-1, -1), 0.5, HexColor("#CCCCCC")),
            ]
        )
    )
    story.append(t)
    story.append(Spacer(1, 6 * mm))

    # Weather
    weather = iap.get("weather_summary", "")
    if weather:
        story.append(Paragraph("الطقس", styles["ArabicHeading"]))
        story.append(Paragraph(weather, styles["ArabicBody"]))

    # Notes
    notes = iap.get("notes", [])
    if notes:
        story.append(Paragraph("ملاحظات", styles["ArabicHeading"]))
        for n in notes:
            story.append(Paragraph(f"• {n}", styles["ArabicBody"]))

    # Disclaimer
    story.append(Spacer(1, 10 * mm))
    story.append(
        Paragraph("تنبيه: هذه تقديرات أولية. لا تغني عن تقييم الموقع.", styles["ArabicSmall"])
    )

    doc.build(story)
    pdf_bytes = buffer.getvalue()
    buffer.close()
    return pdf_bytes


def run_chat(run: dict[str, Any], messages: list[dict[str, Any]], lang: str) -> dict[str, Any]:
    """Run the assistant chat with access to incident context."""

    from pydantic import BaseModel, Field

    from aegis.config import Settings
    from aegis.llm.cache import ResponseCache
    from aegis.llm.client import LlmClient, LlmInvalidOutputError, LlmUnavailableError, Prompt

    # Build context from run
    state = run.get("state", {})
    record = state.get("record", {})
    hazard = state.get("hazard", {})
    medical = state.get("medical", {})
    iap = state.get("iap", {})
    counterfactual = state.get("counterfactual_plans", [])

    # Build system prompt with incident context
    context_parts = []
    place = record.get("place", {}).get("value", "غير معروف")
    iclass = record.get("incident_class", {}).get("value", "غير معروف")
    substance = record.get("substance", {}).get("value", "غير معروف")
    un_num = record.get("un_number", {}).get("value", "غير معروف")
    casualties = record.get("casualties_reported", {}).get("value", 0)

    context_parts.append(f"Incident: {iclass} at {place}")
    context_parts.append(f"Substance: {substance} (UN {un_num})")
    context_parts.append(f"Reported casualties: {casualties}")

    if hazard:
        zones = hazard.get("zones", [])
        for z in zones:
            if z.get("kind") == "cordon":
                level = z.get("level", "")
                dist = z.get("distance_m", 0)
                context_parts.append(f"Zone: {level} cordon at {dist:.0f}m ({z.get('model', '')})")

    if medical:
        for a in medical.get("assignments", []):
            if a.get("patients", 0) > 0:
                context_parts.append(
                    f"Hospital: {a.get('name')} - {a.get('patients')} patients, "
                    f"{a.get('travel_time_s', 0) / 60:.1f} min"
                )

    if iap:
        context_parts.append(f"IAP closures: {len(iap.get('closures', []))}")
        context_parts.append(f"IAP detours: {len(iap.get('detours', []))}")
        context_parts.append(f"IAP sectors: {len(iap.get('sector_assignments', []))}")

    if counterfactual:
        best = counterfactual[0]
        context_parts.append(
            f"Best intervention: {best.get('intervention')} (score: {best.get('score', 0):.2f})"
        )

    system_prompt = (
        "You are the AEGIS X assistant for emergency commanders in Greater Cairo. "
        "Answer in the user's language. Be concise, factual, and cite sources from the "
        "incident data. If asked about what-if scenarios, explain the interventions and "
        "their scores. "
        "If the user wants to launch a what-if analysis, respond with WHAT_IF_TRIGGERED "
        "at the end.\n\n"
        "Incident context:\n" + "\n".join(context_parts)
    )

    settings = Settings()
    cache = ResponseCache(
        recorded_dir=settings.data_dir / "llm_cache",
        runtime_dir=settings.runtime_dir / "llm_cache",
    )
    key = settings.gemini_api_key
    from aegis.llm.gemini import GeminiTransport

    transport = (
        GeminiTransport(key.get_secret_value()) if key and not settings.llm_offline else None
    )
    client = LlmClient(
        transport=transport,
        cache=cache,
        tiers={"fast": settings.llm_fast_models, "strong": settings.llm_strong_models},
        offline=settings.llm_offline,
    )

    # Build conversation for the LLM - use the last user message as the user input
    user_content = ""
    for m in reversed(messages):
        if m.get("role") == "user":
            user_content = m.get("content", "")
            break
    if not user_content and messages:
        user_content = messages[-1].get("content", "")

    # Define response schema
    class ChatResponse(BaseModel):
        response: str = Field(description="The assistant's response in the user's language")
        what_if_triggered: bool = Field(
            default=False, description="Whether the user requested a what-if analysis"
        )

    # Create prompt
    prompt = Prompt(
        id="aegis_assistant_chat",
        version="1",
        system=system_prompt,
    )

    try:
        result = client.generate(prompt, user=user_content, schema=ChatResponse, tier="fast")
        what_if_triggered = (
            result.data.what_if_triggered or "WHAT_IF_TRIGGERED" in result.data.response
        )
        response_text = result.data.response.replace("WHAT_IF_TRIGGERED", "").strip()
    except (LlmUnavailableError, LlmInvalidOutputError):
        # Fallback response
        response_text = "I'm unable to process your request at the moment. Please try again later."
        what_if_triggered = False

    return {
        "response": response_text,
        "sources": [],  # Would include ledger IDs
        "what_if_triggered": what_if_triggered,
    }


def build_trace(run_id: str, engine: Engine) -> dict[str, Any]:
    """Build agent trace from ledger entries and events."""
    # Get ledger entries
    ledger_entries_raw = engine.store.ledger_entries(run_id)
    ledger_entries = []
    for e in ledger_entries_raw:
        ledger_entries.append(
            {
                "id": e.id,
                "type": e.kind,
                "producer": e.producer,
                "timestamp": e.at.isoformat(),
                "payload": e.payload,
            }
        )

    # Get events (for node.started, node.finished, etc.)
    events = engine.store.events_since(run_id, 0)

    # Group by node (look for node.started and node.finished events)
    node_map = {}
    for event in events:
        if event.type in ("node.started", "node.finished") and "node" in event.payload:
            name = event.payload["node"]
            if name not in node_map:
                node_map[name] = {
                    "name": name,
                    "start": float("inf"),
                    "end": 0,
                    "status": "unknown",
                    "event_ids": [],
                    "verdicts": [],
                }
            node_map[name]["event_ids"].append(event.seq)
            try:
                ts = event.at.timestamp()
                node_map[name]["start"] = min(node_map[name]["start"], ts)
                node_map[name]["end"] = max(node_map[name]["end"], ts)
                # Determine status
                if event.type == "node.started":
                    node_map[name]["status"] = "running"
                elif event.type == "node.finished":
                    node_map[name]["status"] = "completed"
            except Exception:
                pass

    # Get verdicts from ledger entries
    for e in ledger_entries_raw:
        if e.kind == "verdict" and "gate" in e.payload:
            gate = e.payload["gate"]
            if gate in node_map:
                node_map[gate]["verdicts"].append(e.payload)

    nodes = list(node_map.values())

    # Sort by start time
    nodes.sort(key=lambda n: n["start"] if n["start"] != float("inf") else 0)

    return {"nodes": nodes, "ledger_entries": ledger_entries}
