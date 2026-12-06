"""Ask AEGIS: answers questions about one run from its live state.

Each answer cites where it came from.

The model only words the answer. Every number it may use is in the context, and every
context line carries a source key. When no model answers, a fixed template in the asker's
language reads the same state, so the assistant still answers offline.
"""

from __future__ import annotations

import re
from typing import Any

from pydantic import BaseModel, Field

from aegis.agents.communications import CLASS_LABELS
from aegis.guardian.numbers import extract_numbers, unsupported_numbers
from aegis.llm.client import LlmClient, LlmInvalidOutputError, LlmUnavailableError, Prompt

HISTORY_TURNS = 6

# Small whole numbers ("two sentences", "the first 3 steps") carry no incident claim.
SMALL_COUNTS = range(11)
_RAW_DIGITS = re.compile(r"\d+(?:\.\d+)?")

LANGS: dict[str, str] = {
    "ar": "Modern Standard Arabic",
    "ar-EG": "colloquial Cairene Egyptian Arabic, as spoken by a Cairo civil-defence officer",
    "en": "English",
    "fr": "French (en français correct, avec tous les accents : é, è, à, ç)",
    "de": "German (auf korrektem Deutsch, mit ä, ö, ü und ß)",
    "it": "Italian (in italiano corretto, con gli accenti: è, à, ù)",
}

FACTS = (
    "place",
    "incident_class",
    "substance",
    "un_number",
    "casualties_reported",
    "time_reported",
)


class ChatAnswer(BaseModel):
    response: str = Field(description="The answer, in the requested language, in plain sentences.")
    sources: list[str] = Field(
        default_factory=list,
        description=(
            "Source keys from the context that the answer relies on, "
            "e.g. hazard or record.substance."
        ),
    )
    what_if_triggered: bool = Field(
        default=False, description="True when the user asks to compare or try alternative plans."
    )


def _fact_line(name: str, fact: dict[str, Any]) -> str:
    value = fact.get("value")
    status = fact.get("status", "unknown")
    line = f"{name} = {value if value is not None else 'unknown'} (status {status}"
    if status == "conflicting":
        cands = "; ".join(
            f"{c.get('value')} per {c.get('source')}" for c in fact.get("candidates", [])
        )
        line += f"; sources disagree: {cands}"
        if fact.get("planning_value") is not None:
            line += f"; planning uses {fact['planning_value']}"
    if fact.get("sources"):
        line += f"; ledger {', '.join(fact['sources'])}"
    return line + ")"


def _count(value: Any) -> Any:
    """A head count as a whole number, so the model never repeats 126986.0."""
    return round(value) if isinstance(value, float) else value


def build_context(state: dict[str, Any]) -> tuple[list[str], set[str]]:
    """Context lines, each tagged [source key], and the set of keys an answer may cite."""
    lines: list[str] = []
    keys: set[str] = set()

    def add(key: str, text: str) -> None:
        keys.add(key)
        lines.append(f"[{key}] {text}")

    record = state.get("record") or {}
    for name in FACTS:
        fact = record.get(name)
        if isinstance(fact, dict):
            add(f"record.{name}", _fact_line(name, fact))
            keys.update(fact.get("sources") or [])
    if c := state.get("conditions"):
        add(
            "conditions",
            f"wind {c.get('wind_speed_m_s')} m/s from {c.get('wind_from_deg')} degrees, "
            f"{c.get('temperature_c')} C, humidity {c.get('relative_humidity_pct')} %, "
            f"stability {c.get('stability')}, source {c.get('source')} at {c.get('observed_at')}",
        )
    if h := state.get("hazard"):
        for z in h.get("zones", []):
            dist = z.get("distance_m")
            add(
                "hazard",
                f"{z.get('kind')} zone {z.get('level')} from model {z.get('model')} "
                f"({z.get('hazard_class')}), {round(dist) if dist else 'polygon'} m, "
                f"threshold {z.get('threshold')} {z.get('threshold_unit')}",
            )
    if e := state.get("exposure"):
        for z in e.get("zones", []):
            add(
                "exposure",
                f"{z.get('level')} {z.get('kind')}: {_count(z.get('population_low'))} to "
                f"{_count(z.get('population_high'))} residents "
                f"(central {_count(z.get('population_central'))}), "
                f"{len(z.get('facilities', []))} facilities, closed roads: "
                f"{', '.join(z.get('closed_roads', [])[:6]) or 'none'}",
            )
    if m := state.get("medical"):
        add(
            "medical",
            f"planned casualties {m.get('casualties_planned')} ({m.get('casualties_basis')})",
        )
        burn = {True: "yes", False: "no", None: "unconfirmed"}
        for a in m.get("assignments", []):
            role = f"{a['patients']} patients" if a.get("patients", 0) > 0 else "standby"
            add(
                "medical",
                f"hospital {a.get('name')}: {role}, "
                f"{round(a.get('travel_time_s', 0) / 60)} min drive, burn unit "
                f"{burn.get(a.get('burn_capable'), 'unconfirmed')}, capacity {a.get('capacity')}",
            )
    for p in (state.get("counterfactual_plans") or [])[:3]:
        add(
            "counterfactual",
            f"plan rank {p.get('rank')} {p.get('intervention')}: {p.get('description')}; "
            f"vehicles entering red {p.get('vehicles_entering_red')}, "
            f"{p.get('minutes_to_definitive_care')} min to definitive care",
        )
        if p.get("ledger_id"):
            keys.add(p["ledger_id"])
    if iap := state.get("iap"):
        r = iap.get("resources", {})
        add(
            "iap",
            f"{len(iap.get('closures', []))} closures, {len(iap.get('detours', []))} detours, "
            f"{r.get('patients_to_transport')} patients to transport, "
            f"{r.get('hospitals_receiving')} receiving and {r.get('hospitals_on_standby')} "
            f"standby hospitals, {r.get('burn_capable_hospitals')} with a confirmed burn unit",
        )
        if iap.get("ledger_id"):
            keys.add(iap["ledger_id"])
    if comms := state.get("communications"):
        n = len(comms.get("public_alerts", []))
        add("communications", f"{n} public alerts drafted, awaiting commander approval")
    return lines, keys


SYSTEM = (
    "You are Ask AEGIS, the assistant inside AEGIS X, a hazmat incident decision-support "
    "system. You answer an incident commander's questions about one live "
    "incident using only the context below. Rules: answer in {language}; two to four short "
    "sentences, with the normal spelling and accents of that language; write every number in "
    "digits, never in words; never invent a number, place or name that is not in the context; "
    "when sources disagree, say so and give each value; when something is unknown, say it is "
    "unknown. A place written in another language is given in {language}: translate a common "
    "noun (a bridge, a square, a ring road), transliterate a proper name, never leave it in "
    "another script and never make up a new name. Write a UN number once, as UN 1202. List in "
    "sources the bracketed keys of the lines you used, and never write a key or a ledger id "
    "such as tool:... in the answer itself. Set what_if_triggered when "
    "the user asks to compare or try other plans. No emoji, no markdown.\n\nContext:\n{context}"
)


def _transcript(messages: list[dict[str, Any]]) -> str:
    turns = [m for m in messages if m.get("role") in ("user", "assistant") and m.get("content")]
    turns = turns[-HISTORY_TURNS:]
    return "\n".join(f"{m['role']}: {str(m['content'])[:1200]}" for m in turns)


def _number_lang(lang: str) -> str:
    return "ar" if lang == "ar-EG" else lang


def allowed_numbers(lines: list[str], messages: list[dict[str, Any]], lang: str) -> set[float]:
    """Every number an answer may state: the values in the context, the numbers the user
    wrote, the same values in kilometres, minutes or km/h, and small counts."""
    context = "\n".join(lines)
    values = {t.value for t in extract_numbers(context, "en")}
    values.update(float(d) for d in _RAW_DIGITS.findall(context))  # codes such as UN1202
    for m in messages:
        if m.get("role") == "user":
            text = str(m.get("content", ""))
            values.update(t.value for t in extract_numbers(text, _number_lang(lang)))
    derived = {v / 1000 for v in values} | {v / 60 for v in values} | {v * 3.6 for v in values}
    counts = {float(n) for n in SMALL_COUNTS}
    counts.update(float(sum(1 for ln in lines if ln.startswith(f"[{k}]"))) for k in _COUNTED)
    return values | derived | counts


_COUNTED = ("hazard", "exposure", "medical", "counterfactual")


def run_chat(
    run: dict[str, Any], messages: list[dict[str, Any]], lang: str, llm: LlmClient
) -> dict[str, Any]:
    lang = lang if lang in LANGS else "en"
    state = run.get("state") or {}
    lines, keys = build_context(state)
    question = next(
        (str(m.get("content", "")) for m in reversed(messages) if m.get("role") == "user"), ""
    ).strip()
    if not question:
        return {"response": "", "sources": [], "what_if_triggered": False, "lang": lang}
    prompt = Prompt(
        id="ask_aegis",
        version="5",
        system=SYSTEM.format(language=LANGS[lang], context="\n".join(lines) or "(nothing yet)"),
    )
    try:
        answer = llm.generate(
            prompt, user=_transcript(messages), schema=ChatAnswer, tier="fast"
        ).data
        sources = [s for s in dict.fromkeys(answer.sources) if s in keys]
        text = answer.response.strip()
        blocked = unsupported_numbers(
            text, _number_lang(lang), ledger_values=allowed_numbers(lines, messages, lang)
        )
        if text and blocked:
            # The Guardian withholds a worded answer that carries a number the plan does not
            # hold, and answers from the plan itself instead.
            out = fallback(state, question, lang)
            out["guardian_blocked"] = blocked
            return out
        if text:
            return {
                "response": text,
                "sources": sources,
                "what_if_triggered": answer.what_if_triggered or _intent(question) == "whatif",
                "lang": lang,
                "model": True,
                "guardian_blocked": [],
            }
    except (LlmUnavailableError, LlmInvalidOutputError):
        pass
    return fallback(state, question, lang)


# --- Offline answers -----------------------------------------------------------------------

KEYWORDS: dict[str, tuple[str, ...]] = {
    "whatif": (
        "what if",
        "what-if",
        "alternative",
        "compare",
        "ماذا لو",
        "طب لو",
        "بديل",
        "سيناريو",
        "et si",
        "was wäre",
        "e se",
        "scenario",
        "szenario",
        "scénario",
    ),
    "zones": (
        "zone",
        "cordon",
        "evacuat",
        "radius",
        "منطقة",
        "مناطق",
        "طوق",
        "إخلاء",
        "اخلاء",
        "نطاق",
        "sperr",
        "évacu",
        "evacu",
        "zona",
        "zonen",
        "périmètre",
    ),
    "hospitals": (
        "hospital",
        "casualt",
        "injur",
        "ambulance",
        "مستشف",
        "إصاب",
        "اصاب",
        "مصاب",
        "إسعاف",
        "اسعاف",
        "hôpital",
        "hopital",
        "blessé",
        "krankenhaus",
        "verletz",
        "ospedal",
        "feriti",
    ),
    "substance": (
        "substance",
        "chemical",
        "fuel",
        "wind",
        "weather",
        "un ",
        "مادة",
        "ماده",
        "رياح",
        "ريح",
        "طقس",
        "الجو",
        "وقود",
        "produit",
        "vent",
        "météo",
        "stoff",
        "wind",
        "wetter",
        "sostanza",
        "vento",
        "meteo",
    ),
}


def _intent(q: str) -> str:
    low = q.lower()
    for intent in ("whatif", "zones", "hospitals", "substance"):
        if any(k in low for k in KEYWORDS[intent]):
            return intent
    return "summary"


T: dict[str, dict[str, str]] = {
    "en": {
        "unknown": "unknown",
        "summary": "{cls} at {place}. Substance: {sub} (UN {un}). Reported casualties: {cas}.",
        "conflict": " Sources disagree on {name}: {cands}; planning uses {plan}.",
        "zones": (
            "The {level} {kind} reaches {dist} m from the source ({model}), with {low} to "
            "{high} residents inside."
        ),
        "no_zones": "No hazard zones have been computed yet.",
        "hosp": "{n} patients go to {name}, {min} min away.",
        "no_hosp": "No hospital assignments yet.",
        "hosp_standby": "{name} is on standby, {min} min away.",
        "sub": "Substance {sub}, UN {un}. Wind {ws} m/s from {wd} degrees, {t} C.",
        "whatif": (
            "The best alternative is {desc}: {red} vehicles enter the red zone and patients "
            "reach care in {min} min. Open What if to compare."
        ),
        "no_whatif": "Alternative plans are not ready yet.",
        "offline": "Answered from the incident state without a language model.",
        "empty": "The incident has no data yet. Ask again once the agents have reported.",
    },
    "ar": {
        "unknown": "غير متوفر",
        "summary": (
            "{cls} في {place}. المادة: {sub} (رقم الأمم المتحدة {un}). عدد المصابين المبلّغ عنهم: "
            "{cas}."
        ),
        "conflict": " المصادر مختلفة على {name}: {cands}، والخطة تعتمد {plan}.",
        "zones": (
            "يمتد {kind} {level} إلى {dist} م من المصدر ({model})، وفيه من {low} إلى {high} ساكن."
        ),
        "no_zones": "لم تُحسب مناطق الخطر بعد.",
        "hosp": "يتجه {n} مصابين إلى {name}، على بعد {min} دقيقة.",
        "no_hosp": "لا توزيع على المستشفيات بعد.",
        "hosp_standby": "{name} في وضع الاستعداد، على بعد {min} دقيقة.",
        "sub": (
            "المادة {sub}، رقم الأمم المتحدة {un}. الرياح {ws} م/ث من {wd} درجة، والحرارة {t} "
            "مئوية."
        ),
        "whatif": (
            "أفضل بديل هو {desc}: تدخل {red} مركبات المنطقة الحمراء ويصل المصابون إلى العلاج "
            "خلال {min} دقيقة. افتح «ماذا لو» للمقارنة."
        ),
        "no_whatif": "الخطط البديلة ليست جاهزة بعد.",
        "offline": "الإجابة من حالة الحادث مباشرة دون نموذج لغوي.",
        "empty": "لا توجد بيانات عن الحادث بعد. اسأل مرة أخرى بعد أن ترفع الوكلاء تقاريرها.",
    },
    "ar-EG": {
        "unknown": "مش متوفر",
        "summary": (
            "عندنا {cls} في {place}. المادة: {sub} (رقم الأمم المتحدة {un}). عدد المصابين اللي "
            "اتبلّغ عنهم: {cas}."
        ),
        "conflict": " المصادر مش متفقة على {name}: {cands}، والخطة ماشية على {plan}.",
        "zones": (
            "{kind} {level} واصل لحد {dist} متر من المصدر ({model})، وجواه من {low} لـ {high} ساكن."
        ),
        "no_zones": "لسه محسبناش مناطق الخطر.",
        "hosp": "{n} مصابين رايحين {name}، المشوار {min} دقيقة.",
        "no_hosp": "لسه مفيش توزيع على المستشفيات.",
        "hosp_standby": "{name} مستعد، المشوار {min} دقيقة.",
        "sub": (
            "المادة {sub}، رقم الأمم المتحدة {un}. الهوا {ws} متر في الثانية جاي من {wd} "
            "درجة، والحرارة {t}."
        ),
        "whatif": (
            "أحسن بديل {desc}: {red} عربيات بس هيدخلوا المنطقة الحمرا والمصابين هيوصلوا "
            "للعلاج في {min} دقيقة. افتح «ماذا لو» وقارن."
        ),
        "no_whatif": "الخطط البديلة لسه مش جاهزة.",
        "offline": "الرد ده من حالة الحادثة على طول من غير نموذج لغوي.",
        "empty": "لسه مفيش بيانات عن الحادثة. اسأل تاني لما الوكلاء يبعتوا تقاريرهم.",
    },
    "fr": {
        "unknown": "non communiqué",
        "summary": "{cls} à {place}. Substance : {sub} (ONU {un}). Victimes signalées : {cas}.",
        "conflict": " Les sources divergent sur {name} : {cands} ; le plan retient {plan}.",
        "zones": (
            "La zone {level} ({kind}) s'étend à {dist} m de la source ({model}), avec {low} à "
            "{high} habitants."
        ),
        "no_zones": "Les zones de danger ne sont pas encore calculées.",
        "hosp": "{n} patients vont à {name}, à {min} min.",
        "no_hosp": "Aucune affectation hospitalière pour l'instant.",
        "hosp_standby": "{name} est en attente, à {min} min.",
        "sub": "Substance {sub}, ONU {un}. Vent {ws} m/s venant de {wd} degrés, {t} C.",
        "whatif": (
            "La meilleure alternative est {desc} : {red} véhicules entrent en zone rouge et "
            "les patients sont pris en charge en {min} min. Ouvrez Et si pour comparer."
        ),
        "no_whatif": "Les plans alternatifs ne sont pas encore prêts.",
        "offline": "Réponse tirée de l'état de l'incident, sans modèle de langage.",
        "empty": (
            "L'incident n'a pas encore de données. Reposez la question quand les agents "
            "auront rendu compte."
        ),
    },
    "de": {
        "unknown": "unbekannt",
        "summary": "{cls} in {place}. Stoff: {sub} (UN {un}). Gemeldete Verletzte: {cas}.",
        "conflict": (
            "Die Quellen widersprechen sich bei {name}: {cands}; der Plan rechnet mit {plan}."
        ),
        "zones": (
            "Die {level} Zone ({kind}) reicht {dist} m von der Quelle ({model}), mit {low} "
            "bis {high} Bewohnern."
        ),
        "no_zones": "Gefahrenzonen sind noch nicht berechnet.",
        "hosp": "{n} Patienten gehen nach {name}, {min} min entfernt.",
        "no_hosp": "Noch keine Krankenhauszuweisung.",
        "hosp_standby": "{name} ist in Bereitschaft, {min} min entfernt.",
        "sub": "Stoff {sub}, UN {un}. Wind {ws} m/s aus {wd} Grad, {t} C.",
        "whatif": (
            "Die beste Alternative ist {desc}: {red} Fahrzeuge fahren in die rote Zone, "
            "Patienten sind in {min} min versorgt. Öffnen Sie Was wäre wenn zum Vergleich."
        ),
        "no_whatif": "Alternative Pläne sind noch nicht fertig.",
        "offline": "Antwort aus dem Lagezustand, ohne Sprachmodell.",
        "empty": (
            "Zum Einsatz gibt es noch keine Daten. Fragen Sie erneut, wenn die Agenten "
            "gemeldet haben."
        ),
    },
    "it": {
        "unknown": "non noto",
        "summary": "{cls} a {place}. Sostanza: {sub} (ONU {un}). Feriti segnalati: {cas}.",
        "conflict": " Le fonti non concordano su {name}: {cands}; il piano usa {plan}.",
        "zones": (
            "La zona {level} ({kind}) arriva a {dist} m dalla sorgente ({model}), con da "
            "{low} a {high} residenti."
        ),
        "no_zones": "Le zone di pericolo non sono ancora calcolate.",
        "hosp": "{n} pazienti vanno a {name}, a {min} min.",
        "no_hosp": "Nessuna assegnazione ospedaliera per ora.",
        "hosp_standby": "{name} è in attesa, a {min} min.",
        "sub": "Sostanza {sub}, ONU {un}. Vento {ws} m/s da {wd} gradi, {t} C.",
        "whatif": (
            "La migliore alternativa è {desc}: {red} veicoli entrano nella zona rossa e i "
            "pazienti arrivano alle cure in {min} min. Apri E se per confrontare."
        ),
        "no_whatif": "I piani alternativi non sono ancora pronti.",
        "offline": "Risposta dallo stato dell'incidente, senza modello linguistico.",
        "empty": (
            "L'incidente non ha ancora dati. Chiedi di nuovo quando gli agenti avranno riferito."
        ),
    },
}

LEVELS: dict[str, dict[str, str]] = {
    "ar": {
        "red": "الأحمر",
        "orange": "البرتقالي",
        "yellow": "الأصفر",
        "cordon": "الطوق",
        "advisory": "التنبيه",
    },
    "ar-EG": {
        "red": "الأحمر",
        "orange": "البرتقاني",
        "yellow": "الأصفر",
        "cordon": "الطوق",
        "advisory": "التنبيه",
    },
    "fr": {
        "red": "rouge",
        "orange": "orange",
        "yellow": "jaune",
        "cordon": "périmètre",
        "advisory": "avis",
    },
    "de": {
        "red": "rote",
        "orange": "orange",
        "yellow": "gelbe",
        "cordon": "Sperrzone",
        "advisory": "Warnzone",
    },
    "it": {
        "red": "rossa",
        "orange": "arancione",
        "yellow": "gialla",
        "cordon": "cordone",
        "advisory": "avviso",
    },
}


def _v(record: dict[str, Any], name: str, unknown: Any) -> Any:
    fact = record.get(name) or {}
    value = fact.get("value")
    if value is None:
        value = fact.get("planning_value")
    return unknown if value is None else value


def _place(record: dict[str, Any], unknown: str) -> Any:
    """The named place, else the pin the reports gave."""
    place = _v(record, "place", None)
    if place:
        return place
    loc = _v(record, "location", None)
    if isinstance(loc, dict) and loc.get("lat") is not None and loc.get("lon") is not None:
        return f"{loc['lat']:.4f}, {loc['lon']:.4f}"
    return unknown


def _un(record: dict[str, Any], unknown: str) -> Any:
    """The UN number without its prefix: the templates already say "UN"."""
    value = _v(record, "un_number", unknown)
    if isinstance(value, str) and value.upper().startswith("UN"):
        return value[2:].strip()
    return value


def _class(state: dict[str, Any], record: dict[str, Any], lang: str) -> str:
    """The reported class, else the class the hazard model ran for, in the reader's language."""
    value = _v(record, "incident_class", "")
    if not value:
        results = (state.get("hazard") or {}).get("results") or []
        value = next((r.get("hazard_class") for r in results if r.get("hazard_class")), "")
    labels = CLASS_LABELS.get(lang, CLASS_LABELS["en"])
    return labels.get(value, labels[""])


def fallback(state: dict[str, Any], question: str, lang: str) -> dict[str, Any]:
    t = T[lang]
    words = LEVELS.get(lang, {})
    record = state.get("record") or {}
    u = t["unknown"]
    intent = _intent(question)
    sources: list[str] = []
    parts: list[str] = []

    if intent == "zones":
        zones = (state.get("exposure") or {}).get("zones") or []
        hz = {
            (z.get("model"), z.get("level")): z
            for z in (state.get("hazard") or {}).get("zones", [])
        }
        for z in zones[:3]:
            h = hz.get((z.get("model"), z.get("level")), {})
            dist = h.get("distance_m")
            parts.append(
                t["zones"].format(
                    level=words.get(z["level"], z["level"]),
                    kind=words.get(z["kind"], z["kind"]),
                    dist=round(dist) if dist else u,
                    model=z.get("model"),
                    low=_count(z.get("population_low", u)),
                    high=_count(z.get("population_high", u)),
                )
            )
        sources = ["hazard", "exposure"] if parts else []
        parts = parts or [t["no_zones"]]
    elif intent == "hospitals":
        med = state.get("medical") or {}
        assignments = med.get("assignments", [])
        receiving = [a for a in assignments if a.get("patients", 0) > 0]
        for a in (receiving or assignments)[:4]:
            minutes = round(a.get("travel_time_s", 0) / 60)
            if a.get("patients", 0) > 0:
                parts.append(t["hosp"].format(n=a["patients"], name=a.get("name"), min=minutes))
            else:
                parts.append(t["hosp_standby"].format(name=a.get("name"), min=minutes))
        sources = ["medical", "record.casualties_reported"] if parts else []
        parts = parts or [t["no_hosp"]]
    elif intent == "substance":
        c = state.get("conditions") or {}
        parts.append(
            t["sub"].format(
                sub=_v(record, "substance", u),
                un=_un(record, u),
                ws=c.get("wind_speed_m_s", u),
                wd=c.get("wind_from_deg", u),
                t=c.get("temperature_c", u),
            )
        )
        sources = ["record.substance", "record.un_number"] + (["conditions"] if c else [])
    elif intent == "whatif":
        plans = state.get("counterfactual_plans") or []
        if plans:
            p = plans[0]
            parts.append(
                t["whatif"].format(
                    desc=p.get("description") or p.get("intervention"),
                    red=p.get("vehicles_entering_red"),
                    min=p.get("minutes_to_definitive_care"),
                )
            )
            sources = ["counterfactual"] + ([p["ledger_id"]] if p.get("ledger_id") else [])
        else:
            parts.append(t["no_whatif"])

    if intent == "summary" or not parts:
        if not record:
            parts = [t["empty"]]
        else:
            parts = [
                t["summary"].format(
                    cls=_class(state, record, lang),
                    place=_place(record, u),
                    sub=_v(record, "substance", u),
                    un=_un(record, u),
                    cas=_v(record, "casualties_reported", u),
                )
            ]
            sources = [
                f"record.{n}"
                for n in ("incident_class", "place", "substance", "casualties_reported")
            ]
            for name in FACTS:
                fact = record.get(name) or {}
                if fact.get("status") == "conflicting" and fact.get("candidates"):
                    cands = ", ".join(
                        f"{c.get('value')} ({c.get('source')})" for c in fact["candidates"]
                    )
                    parts[0] += t["conflict"].format(
                        name=name.replace("_", " "),
                        cands=cands,
                        plan=fact.get("planning_value")
                        if fact.get("planning_value") is not None
                        else u,
                    )
                    sources.extend(fact.get("sources") or [])

    return {
        "response": " ".join(parts),
        "sources": list(dict.fromkeys(sources)),
        "what_if_triggered": intent == "whatif",
        "lang": lang,
        "model": False,
        "note": t["offline"],
    }
