"""Agent 9, Communications: the commander brief and the public alerts.

Every message is filled from the incident record, the hazard zones, the hospital plan and
the action plan of this run. A field that nobody reported is left out of the text rather
than printed as "unknown"; casualties that were not reported are said to be not reported,
never shown as zero. The brief goes out in five languages; the public alerts go out as SMS,
push and social posts in the same five, plus an SMS in Egyptian Arabic.
"""

from __future__ import annotations

from typing import Any

from aegis.agents.context import RunContext
from aegis.config import get_settings
from aegis.state.incident import (
    AlertAudience,
    AlertChannel,
    AlertMessage,
    CommunicationsPackage,
    Conditions,
    Exposure,
    HazardAssessment,
    IncidentActionPlan,
    IncidentRecord,
    MedicalPlan,
)
from aegis.state.labels import hospital_label

PRODUCER = "communications"
LANGUAGES = ["ar", "en", "fr", "de", "it"]
DIALECT = "ar-EG"
MAX_HOSPITAL_LINES = 5

CLASS_LABELS: dict[str, dict[str, str]] = {
    "ar": {
        "flammable_liquid_fire": "حريق سائل قابل للاشتعال",
        "pressurised_gas": "تسرب غاز مضغوط",
        "explosion": "انفجار",
        "toxic_release": "انبعاث سام",
        "large_fire_smoke": "حريق كبير ودخان",
        "mass_casualty": "حادث إصابات جماعية",
        "": "حادث طارئ",
    },
    "en": {
        "flammable_liquid_fire": "Flammable liquid fire",
        "pressurised_gas": "Pressurised gas leak",
        "explosion": "Explosion",
        "toxic_release": "Toxic release",
        "large_fire_smoke": "Large fire and smoke",
        "mass_casualty": "Mass casualty incident",
        "": "Emergency incident",
    },
    "fr": {
        "flammable_liquid_fire": "Feu de liquide inflammable",
        "pressurised_gas": "Fuite de gaz sous pression",
        "explosion": "Explosion",
        "toxic_release": "Rejet toxique",
        "large_fire_smoke": "Grand incendie et fumée",
        "mass_casualty": "Afflux massif de victimes",
        "": "Incident d'urgence",
    },
    "de": {
        "flammable_liquid_fire": "Brand einer entzündbaren Flüssigkeit",
        "pressurised_gas": "Druckgasaustritt",
        "explosion": "Explosion",
        "toxic_release": "Freisetzung giftiger Stoffe",
        "large_fire_smoke": "Großbrand mit Rauch",
        "mass_casualty": "Massenanfall von Verletzten",
        "": "Notfall",
    },
    "it": {
        "flammable_liquid_fire": "Incendio di liquido infiammabile",
        "pressurised_gas": "Fuga di gas in pressione",
        "explosion": "Esplosione",
        "toxic_release": "Rilascio tossico",
        "large_fire_smoke": "Grande incendio con fumo",
        "mass_casualty": "Maxi-emergenza con molti feriti",
        "": "Emergenza",
    },
}
CLASS_LABELS[DIALECT] = CLASS_LABELS["ar"]

ACTIONS: dict[str, dict[str, str]] = {
    "ar": {
        "flammable_liquid_fire": "ابتعدوا عن المنطقة وتجنبوا أي لهب مكشوف",
        "pressurised_gas": "ابتعدوا فورًا وتجنبوا أي شرر أو تشغيل كهرباء",
        "explosion": "ابتعدوا عن النوافذ والزجاج",
        "toxic_release": "ابقوا في أماكنكم وأغلقوا النوافذ وأوقفوا التكييف",
        "large_fire_smoke": "ابقوا في أماكنكم وأغلقوا النوافذ",
        "mass_casualty": "ابتعدوا عن المكان وأفسحوا الطريق لسيارات الإسعاف",
        "": "ابتعدوا عن المنطقة واتبعوا تعليمات السلطات",
    },
    DIALECT: {
        "flammable_liquid_fire": "ابعدوا عن المكان وما تقربوش من أي نار",
        "pressurised_gas": "ابعدوا حالًا وما تولعوش أي حاجة ولا تشغلوا كهربا",
        "explosion": "ابعدوا عن الشبابيك والإزاز",
        "toxic_release": "خليكوا جوه البيت واقفلوا الشبابيك واطفوا التكييف",
        "large_fire_smoke": "خليكوا جوه البيت واقفلوا الشبابيك",
        "mass_casualty": "ابعدوا عن المكان وسيبوا الطريق فاضي للإسعاف",
        "": "ابعدوا عن المكان واسمعوا كلام الجهات المختصة",
    },
    "en": {
        "flammable_liquid_fire": "Keep away from the area and avoid open flames",
        "pressurised_gas": "Move away now and avoid sparks or switching on electrics",
        "explosion": "Keep away from windows and glass",
        "toxic_release": "Stay indoors, close windows and switch off air conditioning",
        "large_fire_smoke": "Stay indoors and close windows",
        "mass_casualty": "Keep away from the scene and leave the road clear for ambulances",
        "": "Keep away from the area and follow the authorities' instructions",
    },
    "fr": {
        "flammable_liquid_fire": "Éloignez-vous de la zone et évitez toute flamme",
        "pressurised_gas": "Éloignez-vous immédiatement et évitez toute étincelle",
        "explosion": "Éloignez-vous des fenêtres et des vitres",
        "toxic_release": "Restez à l'intérieur, fermez les fenêtres, coupez la climatisation",
        "large_fire_smoke": "Restez à l'intérieur et fermez les fenêtres",
        "mass_casualty": "Éloignez-vous des lieux et laissez la route libre aux ambulances",
        "": "Éloignez-vous de la zone et suivez les consignes des autorités",
    },
    "de": {
        "flammable_liquid_fire": "Meiden Sie den Bereich und jedes offene Feuer",
        "pressurised_gas": "Entfernen Sie sich sofort und vermeiden Sie Funken",
        "explosion": "Halten Sie Abstand zu Fenstern und Glas",
        "toxic_release": "Bleiben Sie drinnen, schließen Sie Fenster, Klimaanlage aus",
        "large_fire_smoke": "Bleiben Sie drinnen und schließen Sie die Fenster",
        "mass_casualty": "Meiden Sie die Einsatzstelle und halten Sie die Straße frei",
        "": "Meiden Sie den Bereich und folgen Sie den Anweisungen der Behörden",
    },
    "it": {
        "flammable_liquid_fire": "Allontanatevi dalla zona ed evitate fiamme libere",
        "pressurised_gas": "Allontanatevi subito ed evitate scintille",
        "explosion": "State lontani da finestre e vetri",
        "toxic_release": "Restate in casa, chiudete le finestre, spegnete il condizionatore",
        "large_fire_smoke": "Restate in casa e chiudete le finestre",
        "mass_casualty": "State lontani dal luogo e lasciate la strada libera alle ambulanze",
        "": "Allontanatevi dalla zona e seguite le istruzioni delle autorità",
    },
}

INTERVENTION_TEXT: dict[str, dict[str, str]] = {
    "ar": {
        "baseline": "الخطة كما هي دون تدخل إضافي",
        "close_early": "إغلاق الطوق الداخلي فور البلاغ",
        "close_late": "إغلاق الطوق الداخلي بعد 15 دقيقة",
        "dispatch_burn": "توجيه الحروق الشديدة إلى مستشفيات بها وحدة حروق أولًا",
        "dispatch_nearest": "توجيه كل المصابين إلى أقرب المستشفيات",
        "alert_early": "إصدار تنبيه الاحتماء للجمهور فور البلاغ",
        "alert_late": "إصدار تنبيه الاحتماء للجمهور بعد 10 دقائق",
    },
    "en": {
        "baseline": "The plan as it stands, with no added intervention",
        "close_early": "Close the inner cordon as soon as the incident is reported",
        "close_late": "Close the inner cordon 15 minutes later",
        "dispatch_burn": "Send severe burns to hospitals with a burn unit first",
        "dispatch_nearest": "Send all casualties to the nearest hospitals",
        "alert_early": "Issue the public shelter alert as soon as the incident is reported",
        "alert_late": "Issue the public shelter alert 10 minutes later",
    },
    "fr": {
        "baseline": "Le plan tel quel, sans intervention supplémentaire",
        "close_early": "Fermer le périmètre intérieur dès le signalement",
        "close_late": "Fermer le périmètre intérieur 15 minutes plus tard",
        "dispatch_burn": "Diriger d'abord les grands brûlés vers les hôpitaux avec unité de brûlés",
        "dispatch_nearest": "Diriger toutes les victimes vers les hôpitaux les plus proches",
        "alert_early": "Diffuser l'alerte de mise à l'abri dès le signalement",
        "alert_late": "Diffuser l'alerte de mise à l'abri 10 minutes plus tard",
    },
    "de": {
        "baseline": "Der Plan wie er steht, ohne zusätzliche Maßnahme",
        "close_early": "Inneren Sperrkreis sofort nach der Meldung schließen",
        "close_late": "Inneren Sperrkreis 15 Minuten später schließen",
        "dispatch_burn": "Schwere Verbrennungen zuerst in Kliniken mit Brandverletztenzentrum",
        "dispatch_nearest": "Alle Verletzten in die nächstgelegenen Kliniken bringen",
        "alert_early": "Schutzwarnung sofort nach der Meldung herausgeben",
        "alert_late": "Schutzwarnung 10 Minuten später herausgeben",
    },
    "it": {
        "baseline": "Il piano così com'è, senza interventi aggiuntivi",
        "close_early": "Chiudere il cordone interno appena arriva la segnalazione",
        "close_late": "Chiudere il cordone interno 15 minuti dopo",
        "dispatch_burn": "Inviare prima gli ustionati gravi agli ospedali con centro ustioni",
        "dispatch_nearest": "Inviare tutti i feriti agli ospedali più vicini",
        "alert_early": "Diramare l'allerta di riparo appena arriva la segnalazione",
        "alert_late": "Diramare l'allerta di riparo 10 minuti dopo",
    },
}

LEVELS: dict[str, dict[str, str]] = {
    "ar": {"red": "الأحمر", "orange": "البرتقالي", "yellow": "الأصفر"},
    "en": {"red": "Red", "orange": "Orange", "yellow": "Yellow"},
    "fr": {"red": "Rouge", "orange": "Orange", "yellow": "Jaune"},
    "de": {"red": "Rot", "orange": "Orange", "yellow": "Gelb"},
    "it": {"red": "Rossa", "orange": "Arancione", "yellow": "Gialla"},
}

# Labels for the commander brief, one table per language.
BRIEF: dict[str, dict[str, str]] = {
    "ar": {
        "subject": "خطة إجراءات الحادث {incident_id}",
        "greeting": "إلى قائد الحادث،",
        "summary": "الحادث: {incident_class} في {place}.",
        "substance": "المادة: {value}.",
        "quantity": "الكمية المبلغ عنها: {value}.",
        "casualties": "المصابون المبلغ عنهم: {value}.",
        "casualties_none": "لم يُبلَّغ عن عدد المصابين بعد.",
        "zones": "مناطق الخطر:",
        "cordon": "المنطقة {level} (طوق): حتى {distance} م",
        "advisory": "المنطقة {level} (احتماء من الدخان): حتى {distance} م",
        "people": "، يقطنها {low} إلى {high} شخص تقريبًا",
        "no_zones": "لا توجد منطقة خطر محسوبة.",
        "hospitals": "المستشفيات:",
        "receiving": "{name}: {patients} مصاب، {minutes} دقيقة بالسيارة{burn}",
        "standby": "{name}: في وضع الاستعداد، {minutes} دقيقة بالسيارة{burn}",
        "burn": "، بها وحدة حروق",
        "no_hospitals": "لا يوجد مستشفى في الخطة.",
        "roads": "إغلاق الطرق: {closures} نقطة، و{detours} مسار بديل.",
        "weather": "الطقس: {value}.",
        "intervention": "التدخل المختار في تحليل ماذا لو: {value}.",
        "close": "يرجى المراجعة والموافقة.",
    },
    "en": {
        "subject": "Incident action plan {incident_id}",
        "greeting": "To the incident commander,",
        "summary": "Incident: {incident_class} at {place}.",
        "substance": "Substance: {value}.",
        "quantity": "Reported quantity: {value}.",
        "casualties": "Reported casualties: {value}.",
        "casualties_none": "No casualty count has been reported yet.",
        "zones": "Hazard zones:",
        "cordon": "{level} zone (cordon): out to {distance} m",
        "advisory": "{level} zone (smoke shelter-in-place): out to {distance} m",
        "people": ", about {low} to {high} residents",
        "no_zones": "No hazard zone was computed.",
        "hospitals": "Hospitals:",
        "receiving": "{name}: {patients} patients, {minutes} min drive{burn}",
        "standby": "{name}: on standby, {minutes} min drive{burn}",
        "burn": ", burn unit",
        "no_hospitals": "No hospital is in the plan.",
        "roads": "Road closures: {closures} points, {detours} detours.",
        "weather": "Weather: {value}.",
        "intervention": "Intervention chosen in the what-if analysis: {value}.",
        "close": "Please review and approve.",
    },
    "fr": {
        "subject": "Plan d'action de l'incident {incident_id}",
        "greeting": "Au commandant des opérations,",
        "summary": "Incident : {incident_class} à {place}.",
        "substance": "Substance : {value}.",
        "quantity": "Quantité signalée : {value}.",
        "casualties": "Victimes signalées : {value}.",
        "casualties_none": "Aucun nombre de victimes n'a encore été signalé.",
        "zones": "Zones de danger :",
        "cordon": "Zone {level} (périmètre) : jusqu'à {distance} m",
        "advisory": "Zone {level} (mise à l'abri, fumée) : jusqu'à {distance} m",
        "people": ", environ {low} à {high} habitants",
        "no_zones": "Aucune zone de danger n'a été calculée.",
        "hospitals": "Hôpitaux :",
        "receiving": "{name} : {patients} victimes, {minutes} min de route{burn}",
        "standby": "{name} : en attente, {minutes} min de route{burn}",
        "burn": ", unité de brûlés",
        "no_hospitals": "Aucun hôpital dans le plan.",
        "roads": "Fermetures de routes : {closures} points, {detours} déviations.",
        "weather": "Météo : {value}.",
        "intervention": "Intervention retenue par l'analyse « et si » : {value}.",
        "close": "Merci de vérifier et d'approuver.",
    },
    "de": {
        "subject": "Einsatzplan {incident_id}",
        "greeting": "An die Einsatzleitung,",
        "summary": "Lage: {incident_class} bei {place}.",
        "substance": "Stoff: {value}.",
        "quantity": "Gemeldete Menge: {value}.",
        "casualties": "Gemeldete Verletzte: {value}.",
        "casualties_none": "Es wurde noch keine Zahl von Verletzten gemeldet.",
        "zones": "Gefahrenzonen:",
        "cordon": "Zone {level} (Sperrkreis): bis {distance} m",
        "advisory": "Zone {level} (Rauch, im Haus bleiben): bis {distance} m",
        "people": ", etwa {low} bis {high} Bewohner",
        "no_zones": "Es wurde keine Gefahrenzone berechnet.",
        "hospitals": "Kliniken:",
        "receiving": "{name}: {patients} Patienten, {minutes} min Fahrt{burn}",
        "standby": "{name}: in Bereitschaft, {minutes} min Fahrt{burn}",
        "burn": ", Brandverletztenzentrum",
        "no_hospitals": "Keine Klinik im Plan.",
        "roads": "Straßensperrungen: {closures} Punkte, {detours} Umleitungen.",
        "weather": "Wetter: {value}.",
        "intervention": "In der Was-wäre-wenn-Analyse gewählte Maßnahme: {value}.",
        "close": "Bitte prüfen und freigeben.",
    },
    "it": {
        "subject": "Piano d'azione dell'incidente {incident_id}",
        "greeting": "Al comandante delle operazioni,",
        "summary": "Incidente: {incident_class} a {place}.",
        "substance": "Sostanza: {value}.",
        "quantity": "Quantità segnalata: {value}.",
        "casualties": "Feriti segnalati: {value}.",
        "casualties_none": "Nessun numero di feriti è stato ancora segnalato.",
        "zones": "Zone di pericolo:",
        "cordon": "Zona {level} (cordone): fino a {distance} m",
        "advisory": "Zona {level} (riparo al chiuso, fumo): fino a {distance} m",
        "people": ", circa {low}-{high} residenti",
        "no_zones": "Nessuna zona di pericolo calcolata.",
        "hospitals": "Ospedali:",
        "receiving": "{name}: {patients} feriti, {minutes} min di strada{burn}",
        "standby": "{name}: in attesa, {minutes} min di strada{burn}",
        "burn": ", centro ustioni",
        "no_hospitals": "Nessun ospedale nel piano.",
        "roads": "Chiusure stradali: {closures} punti, {detours} deviazioni.",
        "weather": "Meteo: {value}.",
        "intervention": "Intervento scelto nell'analisi what-if: {value}.",
        "close": "Si prega di verificare e approvare.",
    },
}

WEATHER: dict[str, str] = {
    "en": "wind {speed} m/s from {deg}°, {temp} °C, stability class {stability}",
    "fr": "vent {speed} m/s du {deg}°, {temp} °C, classe de stabilité {stability}",
    "de": "Wind {speed} m/s aus {deg}°, {temp} °C, Stabilitätsklasse {stability}",
    "it": "vento {speed} m/s da {deg}°, {temp} °C, classe di stabilità {stability}",
}

# Public messages: {headline} is the class and place, {action} what to do, {link} the
# optional console link sentence.
PUBLIC: dict[str, dict[str, str]] = {
    "ar": {
        "sms": "تنبيه طوارئ: {incident_class} في {place}. {action}.{link}",
        "push": "طوارئ في {place}: {incident_class}. {action}.",
        "social": (
            "تنبيه طوارئ: {incident_class} في {place}. {action}. "
            "تابعوا التعليمات الرسمية وأفسحوا الطريق لفرق الطوارئ."
        ),
        "link": " التفاصيل: {url}",
    },
    DIALECT: {
        "sms": "تنبيه طوارئ: {incident_class} في {place}. {action}.{link}",
        "link": " التفاصيل: {url}",
    },
    "en": {
        "sms": "Emergency alert: {incident_class} at {place}. {action}.{link}",
        "push": "Emergency at {place}: {incident_class}. {action}.",
        "social": (
            "Emergency alert: {incident_class} at {place}. {action}. "
            "Follow official instructions and keep roads clear for emergency crews."
        ),
        "link": " Details: {url}",
    },
    "fr": {
        "sms": "Alerte : {incident_class} à {place}. {action}.{link}",
        "push": "Urgence à {place} : {incident_class}. {action}.",
        "social": (
            "Alerte : {incident_class} à {place}. {action}. "
            "Suivez les consignes officielles et laissez les routes libres aux secours."
        ),
        "link": " Détails : {url}",
    },
    "de": {
        "sms": "Warnung: {incident_class} bei {place}. {action}.{link}",
        "push": "Notfall bei {place}: {incident_class}. {action}.",
        "social": (
            "Warnung: {incident_class} bei {place}. {action}. "
            "Folgen Sie den offiziellen Anweisungen und halten Sie Straßen frei."
        ),
        "link": " Details: {url}",
    },
    "it": {
        "sms": "Allerta: {incident_class} a {place}. {action}.{link}",
        "push": "Emergenza a {place}: {incident_class}. {action}.",
        "social": (
            "Allerta: {incident_class} a {place}. {action}. "
            "Seguite le istruzioni ufficiali e lasciate le strade libere ai soccorsi."
        ),
        "link": " Dettagli: {url}",
    },
}


def _details_link() -> str:
    """Link to the live console, or empty when no public address is configured."""
    base = get_settings().public_url.rstrip("/")
    return f"{base}/#/console" if base else ""


def _place(record: IncidentRecord) -> str:
    place = record.place.effective
    if place:
        return str(place)
    loc = record.location.effective
    return f"{loc.lat:.4f}, {loc.lon:.4f}" if loc else "—"


def _class(record: IncidentRecord, hazard: HazardAssessment) -> str:
    """The reported class, else the class the hazard model ran for, else generic."""
    klass = record.incident_class.effective or next((r.hazard_class for r in hazard.results), None)
    return klass if klass in CLASS_LABELS["en"] else ""


def _number(value: float) -> str:
    return f"{value:,.0f}"


def _zone_lines(hazard: HazardAssessment, exposure: Exposure, lang: str) -> list[str]:
    t = BRIEF[lang]
    people = {(z.model, z.kind, z.level): z for z in exposure.zones}
    order = {"red": 0, "orange": 1, "yellow": 2}
    lines = []
    for zone in sorted(hazard.zones, key=lambda z: (z.kind != "cordon", order.get(z.level, 3))):
        if zone.distance_m is None:
            continue
        line = t[zone.kind].format(
            level=LEVELS[lang].get(zone.level, zone.level), distance=_number(zone.distance_m)
        )
        exp = people.get((zone.model, zone.kind, zone.level))
        if exp is not None and exp.population_high > 0:
            line += t["people"].format(
                low=_number(exp.population_low), high=_number(exp.population_high)
            )
        lines.append(f"- {line}")
    return lines or [f"- {t['no_zones']}"]


def _hospital_lines(medical: MedicalPlan, lang: str) -> list[str]:
    t = BRIEF[lang]
    receiving = [a for a in medical.assignments if a.patients > 0]
    standby = [a for a in medical.assignments if a.patients <= 0]
    lines = []
    for a in (receiving + standby)[:MAX_HOSPITAL_LINES]:
        key = "receiving" if a.patients > 0 else "standby"
        lines.append(
            "- "
            + t[key].format(
                name=hospital_label(a.name, lang),
                patients=a.patients,
                minutes=round(a.travel_time_s / 60),
                burn=t["burn"] if a.burn_capable else "",
            )
        )
    return lines or [f"- {t['no_hospitals']}"]


def _quantity(record: IncidentRecord) -> str | None:
    if record.quantity_kg.effective:
        return f"{_number(record.quantity_kg.effective)} kg"
    if record.quantity_m3.effective:
        return f"{record.quantity_m3.effective:g} m³"
    return None


def _weather(lang: str, iap: IncidentActionPlan, conditions: Conditions | None) -> str | None:
    if lang == "ar":
        return iap.weather_summary or None
    if conditions is None:
        return None
    return WEATHER[lang].format(
        speed=f"{conditions.wind_speed_m_s:.1f}",
        deg=round(conditions.wind_from_deg),
        temp=round(conditions.temperature_c),
        stability=conditions.stability,
    )


def _brief(
    lang: str,
    record: IncidentRecord,
    hazard: HazardAssessment,
    exposure: Exposure,
    medical: MedicalPlan,
    iap: IncidentActionPlan,
    conditions: Conditions | None,
    chosen_plan: Any,
) -> tuple[str, str]:
    t = BRIEF[lang]
    klass = _class(record, hazard)
    lines = [
        t["greeting"],
        "",
        t["summary"].format(incident_class=CLASS_LABELS[lang][klass], place=_place(record)),
    ]
    substance = record.substance.effective
    if substance:
        un = record.un_number.effective
        if un and not str(un).upper().startswith("UN"):
            un = f"UN {un}"
        lines.append(t["substance"].format(value=f"{substance} ({un})" if un else substance))
    quantity = _quantity(record)
    if quantity:
        lines.append(t["quantity"].format(value=quantity))
    casualties = record.casualties_reported.effective
    lines.append(
        t["casualties"].format(value=casualties) if casualties is not None else t["casualties_none"]
    )
    lines += ["", t["zones"], *_zone_lines(hazard, exposure, lang)]
    lines += ["", t["hospitals"], *_hospital_lines(medical, lang)]
    lines += ["", t["roads"].format(closures=len(iap.closures), detours=len(iap.detours))]
    weather = _weather(lang, iap, conditions)
    if weather:
        lines.append(t["weather"].format(value=weather))
    if chosen_plan is not None:
        text = INTERVENTION_TEXT[lang].get(chosen_plan.intervention, chosen_plan.description)
        lines.append(t["intervention"].format(value=text))
    lines += ["", t["close"]]
    return t["subject"].format(incident_id=iap.incident_id), "\n".join(lines)


def _public(lang: str, channel: str, record: IncidentRecord, hazard: HazardAssessment) -> str:
    t = PUBLIC[lang]
    klass = _class(record, hazard)
    url = _details_link()
    return t[channel].format(
        incident_class=CLASS_LABELS[lang][klass],
        place=_place(record),
        action=ACTIONS[lang][klass],
        link=t["link"].format(url=url) if url else "",
    )


def run_communications(
    ctx: RunContext,
    record: IncidentRecord,
    hazard: HazardAssessment,
    exposure: Exposure,
    medical: MedicalPlan,
    iap: IncidentActionPlan,
    chosen_plan: Any = None,
    conditions: Conditions | None = None,
) -> CommunicationsPackage:
    """Write the commander brief and the public alerts from this run's plan."""
    sources = [iap.ledger_id]
    briefs: list[AlertMessage] = []
    public: list[AlertMessage] = []
    for lang in LANGUAGES:
        subject, body = _brief(
            lang, record, hazard, exposure, medical, iap, conditions, chosen_plan
        )
        briefs.append(
            AlertMessage(
                audience=AlertAudience.commander,
                channel=AlertChannel.brief,
                lang=lang,
                subject=subject,
                body=body,
                source_ledger_ids=sources,
            )
        )
        for channel in (AlertChannel.sms, AlertChannel.push, AlertChannel.social):
            public.append(
                AlertMessage(
                    audience=AlertAudience.public,
                    channel=channel,
                    lang=lang,
                    subject="",
                    body=_public(lang, channel.value, record, hazard),
                    source_ledger_ids=sources,
                )
            )
    public.append(
        AlertMessage(
            audience=AlertAudience.public,
            channel=AlertChannel.sms,
            lang=DIALECT,
            subject="",
            body=_public(DIALECT, "sms", record, hazard),
            source_ledger_ids=sources,
        )
    )
    entry = ctx.ledger.append(
        "fact",
        producer=PRODUCER,
        payload={"alerts": [a.model_dump(mode="json") for a in briefs + public]},
    )
    return CommunicationsPackage(commander_brief=briefs, public_alerts=public, ledger_id=entry.id)
