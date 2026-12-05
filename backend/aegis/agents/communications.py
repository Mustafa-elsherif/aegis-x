"""Agent 9, Communications: generates commander brief and public alerts in 5 languages."""

from __future__ import annotations

from typing import Any

from aegis.agents.context import RunContext
from aegis.config import get_settings
from aegis.state.incident import (
    AlertAudience,
    AlertChannel,
    AlertMessage,
    CommunicationsPackage,
    Exposure,
    HazardAssessment,
    IncidentActionPlan,
    IncidentRecord,
    MedicalPlan,
)

PRODUCER = "communications"

# Language codes
LANGUAGES = ["ar", "en", "fr", "de", "it"]
AUDIENCES = ["commander", "public"]

# Templates for each language and audience
TEMPLATES = {
    "ar": {
        "commander": {
            "subject": "خطة إجراءات الحادث #{incident_id}",
            "body": (
                "القائد،\n\n"
                "ملخص الحادث: {incident_class} في {place}.\n"
                "المادة: {substance} (UN {un_number}).\n"
                "الكمية: {quantity}.\n"
                "المصابون المبلغ عنهم: {casualties}.\n\n"
                "مناطق الخطر:\n{zones}\n\n"
                "توزيع المستشفيات:\n{hospitals}\n\n"
                "إغلاقات الطرق: {closures} نقطة.\n"
                "المسارات البديلة: {detours} مسار.\n\n"
                "الطقس: {weather}.\n\n"
                "التدخل المختار: {intervention}.\n"
                "توقيت الإغلاق: {closure_time} دقيقة من البلاغ.\n\n"
                "يرجى المراجعة والموافقة."
            ),
        },
        "public": {
            "sms": (
                "تنبيه طوارئ: {incident_class} في {place}. {action}. "
                "ابقوا في أماكنكم وأغلقوا النوافذ. تفاصيل: {url}"
            ),
            "push": "⚠️ طوارئ في {place}: {incident_class}. {action}. اتبعوا تعليمات السلطات.",
            "social": (
                "🚨 تنبيه طوارئ: {incident_class} في {place}. "
                "المادة: {substance}. {action}. #طوارئ #القاهرة"
            ),
        },
    },
    "en": {
        "commander": {
            "subject": "Incident Action Plan #{incident_id}",
            "body": (
                "Commander,\n\n"
                "Incident summary: {incident_class} at {place}.\n"
                "Substance: {substance} (UN {un_number}).\n"
                "Quantity: {quantity}.\n"
                "Reported casualties: {casualties}.\n\n"
                "Hazard zones:\n{zones}\n\n"
                "Hospital allocation:\n{hospitals}\n\n"
                "Road closures: {closures} points.\n"
                "Detours: {detours} routes.\n\n"
                "Weather: {weather}.\n\n"
                "Selected intervention: {intervention}.\n"
                "Closure time: {closure_time} minutes from report.\n\n"
                "Please review and approve."
            ),
        },
        "public": {
            "sms": (
                "Emergency alert: {incident_class} at {place}. "
                "{action}. Stay indoors, close windows. Details: {url}"
            ),
            "push": (
                "⚠️ Emergency at {place}: {incident_class}. {action}. Follow authority instructions."
            ),
            "social": (
                "🚨 Emergency alert: {incident_class} at {place}. "
                "Substance: {substance}. {action}. #Emergency #Cairo"
            ),
        },
    },
    "fr": {
        "commander": {
            "subject": "Plan d'action d'incident #{incident_id}",
            "body": (
                "Commandant,\n\n"
                "Résumé de l'incident : {incident_class} à {place}.\n"
                "Substance : {substance} (UN {un_number}).\n"
                "Quantité : {quantity}.\n"
                "Blessés signalés : {casualties}.\n\n"
                "Zones de danger :\n{zones}\n\n"
                "Répartition hospitalière :\n{hospitals}\n\n"
                "Fermetures de routes : {closures} points.\n"
                "Détours : {detours} itinéraires.\n\n"
                "Météo : {weather}.\n\n"
                "Intervention choisie : {intervention}.\n"
                "Heure de fermeture : {closure_time} minutes après le signalement.\n\n"
                "Veuillez examiner et approuver."
            ),
        },
        "public": {
            "sms": (
                "Alerte urgence : {incident_class} à {place}. {action}. "
                "Restez à l'intérieur, fermez les fenêtres. Détails : {url}"
            ),
            "push": (
                "⚠️ Urgence à {place} : {incident_class}. "
                "{action}. Suivez les instructions des autorités."
            ),
            "social": (
                "🚨 Alerte urgence : {incident_class} à {place}. "
                "Substance : {substance}. {action}. #Urgence #LeCaire"
            ),
        },
    },
    "de": {
        "commander": {
            "subject": "Einsatzplan #{incident_id}",
            "body": (
                "Einsatzleiter,\n\n"
                "Einsatzzusammenfassung: {incident_class} in {place}.\n"
                "Stoff: {substance} (UN {un_number}).\n"
                "Menge: {quantity}.\n"
                "Gemeldete Verletzte: {casualties}.\n\n"
                "Gefahrenzonen:\n{zones}\n\n"
                "Krankenhausverteilung:\n{hospitals}\n\n"
                "Straßensperrungen: {closures} Punkte.\n"
                "Umleitungen: {detours} Routen.\n\n"
                "Wetter: {weather}.\n\n"
                "Gewählte Intervention: {intervention}.\n"
                "Sperrzeit: {closure_time} Minuten nach Meldung.\n\n"
                "Bitte prüfen und genehmigen."
            ),
        },
        "public": {
            "sms": (
                "Notfallwarnung: {incident_class} in {place}. {action}. "
                "Bleiben Sie drinnen, schließen Sie Fenster. Details: {url}"
            ),
            "push": (
                "⚠️ Notfall in {place}: {incident_class}. "
                "{action}. Folgen Sie den Anweisungen der Behörden."
            ),
            "social": (
                "🚨 Notfallwarnung: {incident_class} in {place}. "
                "Stoff: {substance}. {action}. #Notfall #Kairo"
            ),
        },
    },
    "it": {
        "commander": {
            "subject": "Piano d'azione incidente #{incident_id}",
            "body": (
                "Comandante,\n\n"
                "Riepilogo incidente: {incident_class} a {place}.\n"
                "Sostanza: {substance} (UN {un_number}).\n"
                "Quantità: {quantity}.\n"
                "Feriti segnalati: {casualties}.\n\n"
                "Zone di pericolo:\n{zones}\n\n"
                "Distribuzione ospedali:\n{hospitals}\n\n"
                "Chiusure strade: {closures} punti.\n"
                "Percorsi alternativi: {detours} percorsi.\n\n"
                "Meteo: {weather}.\n\n"
                "Intervento scelto: {intervention}.\n"
                "Orario chiusura: {closure_time} minuti dalla segnalazione.\n\n"
                "Prego rivedere e approvare."
            ),
        },
        "public": {
            "sms": (
                "Allarme emergenza: {incident_class} a {place}. {action}. "
                "Rimanete in casa, chiudete le finestre. Dettagli: {url}"
            ),
            "push": (
                "⚠️ Emergenza a {place}: {incident_class}. "
                "{action}. Seguite le istruzioni delle autorità."
            ),
            "social": (
                "🚨 Allarme emergenza: {incident_class} a {place}. "
                "Sostanza: {substance}. {action}. #Emergenza #IlCairo"
            ),
        },
    },
}


def _format_zones(hazard: HazardAssessment, lang: str) -> str:
    lines = []
    for zone in hazard.zones:
        if zone.kind == "cordon":
            level_name = {
                "red": "الأحمر" if lang == "ar" else "RED",
                "orange": "البرتقالي" if lang == "ar" else "ORANGE",
                "yellow": "الأصفر" if lang == "ar" else "YELLOW",
            }.get(zone.level, zone.level.upper())
            lines.append(f"  {level_name}: {zone.model} at {zone.distance_m:.0f}m ({zone.kind})")
    return "\n".join(lines) if lines else "  None"


def _format_hospitals(medical: MedicalPlan, lang: str) -> str:
    lines = []
    for a in medical.assignments:
        if a.patients > 0:
            burn = (
                " (وحدة حروق)"
                if lang == "ar" and a.burn_capable
                else (" (Burn unit)" if a.burn_capable else "")
            )
            lines.append(f"  {a.name}: {a.patients} patients, {a.travel_time_s / 60:.1f} min{burn}")
    return "\n".join(lines) if lines else "  None"


def _get_action_text(incident_class: str, lang: str) -> str:
    actions = {
        "ar": {
            "flammable_liquid_fire": "ابتعدوا عن المنطقة وتجنبوا اللهب المكشوف",
            "pressurised_gas": "ابتعدوا فوراً وتجنبوا الشرر",
            "explosion": "ابتعدوا عن النوافذ والزجاج",
            "toxic_release": "ابقوا في أماكنكم وأغلقوا النوافذ وأوقفوا التكييف",
            "large_fire_smoke": "ابقوا في أماكنكم وأغلقوا النوافذ",
            "mass_casualty": "أخلوا المنطقة واتبعوا تعليمات المسعفين",
        },
        "en": {
            "flammable_liquid_fire": "Stay away from the area, avoid open flames",
            "pressurised_gas": "Move away immediately, avoid sparks",
            "explosion": "Stay away from windows and glass",
            "toxic_release": "Stay indoors, close windows, turn off AC",
            "large_fire_smoke": "Stay indoors, close windows",
            "mass_casualty": "Evacuate the area, follow medic instructions",
        },
        "fr": {
            "flammable_liquid_fire": "Éloignez-vous de la zone, évitez les flammes",
            "pressurised_gas": "Éloignez-vous immédiatement, évitez les étincelles",
            "explosion": "Éloignez-vous des fenêtres et du verre",
            "toxic_release": "Restez à l'intérieur, fermez les fenêtres, arrêtez la climatisation",
            "large_fire_smoke": "Restez à l'intérieur, fermez les fenêtres",
            "mass_casualty": "Évacuez la zone, suivez les instructions des secours",
        },
        "de": {
            "flammable_liquid_fire": "Meiden Sie den Bereich, vermeiden Sie offenes Feuer",
            "pressurised_gas": "Entfernen Sie sich sofort, vermeiden Sie Funken",
            "explosion": "Bleiben Sie fern von Fenstern und Glas",
            "toxic_release": (
                "Bleiben Sie drinnen, schließen Sie Fenster, schalten Sie Klimaanlage aus"
            ),
            "large_fire_smoke": "Bleiben Sie drinnen, schließen Sie Fenster",
            "mass_casualty": "Evakuieren Sie den Bereich, folgen Sie den Anweisungen der Sanitäter",
        },
        "it": {
            "flammable_liquid_fire": "Allontanatevi dalla zona, evitate fiamme libere",
            "pressurised_gas": "Allontanatevi immediatamente, evitate scintille",
            "explosion": "State lontani da finestre e vetri",
            "toxic_release": "Rimanete in casa, chiudete le finestre, spegnete l'aria condizionata",
            "large_fire_smoke": "Rimanete in casa, chiudete le finestre",
            "mass_casualty": "Evacuate la zona, seguite le istruzioni dei soccorritori",
        },
    }
    return actions.get(lang, actions["en"]).get(incident_class, actions["en"]["toxic_release"])


def _render_template(template: str, **kwargs: Any) -> str:
    """Fills {name} placeholders. A template ending in an empty {url} loses its last sentence."""
    result = template
    for key, value in kwargs.items():
        result = result.replace(f"{{{key}}}", str(value))
    if kwargs.get("url") == "" and template.endswith("{url}"):
        result = result.rsplit(". ", 1)[0] + "."
    return result


def _details_link() -> str:
    """Link to the live console, or empty when no public address is configured."""
    base = get_settings().public_url.rstrip("/")
    return f"{base}/#/console" if base else ""


def run_communications(
    ctx: RunContext,
    record: IncidentRecord,
    hazard: HazardAssessment,
    exposure: Exposure,
    medical: MedicalPlan,
    iap: IncidentActionPlan,
    chosen_plan: Any = None,
) -> CommunicationsPackage:
    """Generate commander brief and public alerts in all languages."""
    alerts: list[AlertMessage] = []

    incident_id = getattr(record, "incident_id", "unknown")
    incident_class = record.incident_class.effective or "unknown"
    place = record.place.effective or "unknown location"
    substance = record.substance.effective or "unknown"
    un_number = record.un_number.effective or "unknown"
    quantity = ""
    if record.quantity_kg.effective:
        quantity = f"{record.quantity_kg.effective} kg"
    elif record.quantity_m3.effective:
        quantity = f"{record.quantity_m3.effective} m³"
    else:
        quantity = "unknown"
    casualties = record.casualties_reported.effective or 0

    zones_text = {lang: _format_zones(hazard, lang) for lang in LANGUAGES}
    hospitals_text = {lang: _format_hospitals(medical, lang) for lang in LANGUAGES}
    weather = iap.weather_summary or "unknown"
    intervention = chosen_plan.intervention if chosen_plan else "baseline"
    closure_time = 0  # Would come from chosen plan timing

    for lang in LANGUAGES:
        action = _get_action_text(incident_class, lang)

        # Commander brief
        tmpl = TEMPLATES[lang]["commander"]
        commander_body = _render_template(
            tmpl["body"],
            incident_id=incident_id,
            incident_class=incident_class,
            place=place,
            substance=substance,
            un_number=un_number,
            quantity=quantity,
            casualties=casualties,
            zones=zones_text[lang],
            hospitals=hospitals_text[lang],
            closures=len(iap.closures),
            detours=len(iap.detours),
            weather=weather,
            intervention=intervention,
            closure_time=closure_time,
        )

        alerts.append(
            AlertMessage(
                audience=AlertAudience.commander,
                channel=AlertChannel.brief,
                lang=lang,
                subject=tmpl["subject"].format(incident_id=incident_id),
                body=commander_body,
                source_ledger_ids=[iap.ledger_id],
            )
        )

        # Public alerts (SMS, push, social)
        for channel in [AlertChannel.sms, AlertChannel.push, AlertChannel.social]:
            tmpl_pub = TEMPLATES[lang]["public"]
            channel_key = channel.value
            public_body = _render_template(
                tmpl_pub[channel_key],
                incident_class=incident_class,
                place=place,
                substance=substance,
                action=action,
                url=_details_link(),
            )

            alerts.append(
                AlertMessage(
                    audience=AlertAudience.public,
                    channel=channel,
                    lang=lang,
                    subject="",
                    body=public_body,
                    source_ledger_ids=[iap.ledger_id],
                )
            )

    # Egyptian Arabic dialect variant for public SMS
    dialect_action = _get_action_text(incident_class, "ar")
    dialect_sms = _render_template(
        "تنبيه طوارئ: {incident_class} في {place}. {action}. "
        "خليكوا في أماكنكم وأقفلوا الشباك. تفاصيل: {url}",
        incident_class=incident_class,
        place=place,
        action=dialect_action,
        url=_details_link(),
    )
    alerts.append(
        AlertMessage(
            audience=AlertAudience.public,
            channel=AlertChannel.sms,
            lang="ar-EG",
            subject="",
            body=dialect_sms,
            source_ledger_ids=[iap.ledger_id],
        )
    )

    entry = ctx.ledger.append(
        "fact",
        producer=PRODUCER,
        payload={"alerts": [a.model_dump(mode="json") for a in alerts]},
    )

    return CommunicationsPackage(
        commander_brief=[a for a in alerts if a.audience == AlertAudience.commander],
        public_alerts=[a for a in alerts if a.audience == AlertAudience.public],
        ledger_id=entry.id,
    )
