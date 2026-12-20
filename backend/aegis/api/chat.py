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
from aegis.api.iap_text import TEXT as IAP_TEXT
from aegis.api.iap_text import normalise_lang
from aegis.guardian.numbers import extract_numbers, number_words, unsupported_numbers
from aegis.llm.client import LlmClient, LlmInvalidOutputError, LlmUnavailableError, Prompt
from aegis.state.labels import hospital_label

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


_GROUP = {"en": ",", "ar": "٬", "fr": " ", "de": ".", "it": "."}


def _grouped(value: Any, lang: str) -> Any:
    """A head count for a reader: whole, with the language's thousands separator."""
    if not isinstance(value, (int, float)):
        return value
    return f"{round(value):,}".replace(",", _GROUP.get(normalise_lang(lang), ","))


def _decimal(value: Any, lang: str, places: int) -> Any:
    """A measurement rounded for reading, with the language's decimal mark."""
    if not isinstance(value, (int, float)):
        return value
    text = f"{value:.{places}f}"
    mark = {"en": ".", "ar": "٫"}.get(normalise_lang(lang), ",")
    return text.replace(".", mark)


def _model_label(model: Any, lang: str) -> str:
    """The hazard model in plain words, never its internal identifier."""
    code = normalise_lang(lang)
    label = str(IAP_TEXT[code]["hazard"].get(model, str(model).replace("_", " ")))
    return label[:1].lower() + label[1:] if code in ("en", "fr", "it") else label


def build_context(state: dict[str, Any], lang: str = "en") -> tuple[list[str], set[str]]:
    """Context lines, each tagged [source key], and the set of keys an answer may cite.

    A hospital the map leaves unnamed is given a plain label in the reader's language, so
    the model never sees, and so never repeats, a map node id."""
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
                f"hospital {_hospital(a, lang)}: {role}, "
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
    "the user asks to compare or try other plans. When the conversation already answered the "
    "same question, never repeat that answer: say in a few words that the plan has not "
    "changed, then give one fact from the context you have not given yet. When the plan "
    "expects 0 patients, say the count is not known yet rather than stating 0 casualties. "
    "No emoji, no markdown.\n\nContext:\n{context}"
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


DIGITS_NOTE = (
    "(Note from the system: your last answer wrote a number in words. Answer again and write "
    "every number in digits.)"
)


SERVICE_INFO = {
    "en": "Egypt only. Police 122 · Ambulance 123 · Fire 180. Nothing sent.",
    "ar": "داخل مصر فقط. النجدة 122 · الإسعاف 123 · الإطفاء 180. لم يُرسل شيء.",
    "fr": "Égypte seulement. Police 122 · Ambulance 123 · Pompiers 180. Aucun envoi.",
    "de": "Nur Ägypten. Polizei 122 · Rettungsdienst 123 · Feuerwehr 180. Nichts gesendet.",
    "it": "Solo Egitto. Polizia 122 · Ambulanza 123 · Vigili del fuoco 180. Nessun invio.",
}


def run_chat(
    run: dict[str, Any], messages: list[dict[str, Any]], lang: str, llm: LlmClient
) -> dict[str, Any]:
    lang = lang if lang in LANGS else "en"
    state = run.get("state") or {}
    lines, keys = build_context(state, lang)
    question = next(
        (str(m.get("content", "")) for m in reversed(messages) if m.get("role") == "user"), ""
    ).strip()
    if not question:
        return {"response": "", "sources": [], "what_if_triggered": False, "lang": lang}
    if re.search(
        r"emergency number|call (?:an? |the )?(?:ambulance|police|fire)|"
        r"رقم (?:الإسعاف|الاسعاف|النجدة|الشرطة|الطوارئ|المطافي)|"
        r"اتصل ب|numéro d.urgence|notruf|numero di emergenza",
        question,
        re.I,
    ):
        return {
            "response": SERVICE_INFO[lang.split("-")[0]],
            "model": False,
            "sources": ["EG-2026-12-20"],
            "lang": lang,
            "what_if_triggered": False,
        }
    prompt = Prompt(
        id="ask_aegis",
        version="7",
        system=SYSTEM.format(language=LANGS[lang], context="\n".join(lines) or "(nothing yet)"),
    )
    try:
        user = _transcript(messages)
        context = "\n".join(lines)
        answer = llm.generate(prompt, user=user, schema=ChatAnswer, tier="fast").data
        words = number_words(answer.response, lang, context)
        if words:
            # A number written in words escapes both the digit check and the reader's digits,
            # so the model gets one chance to write it again in digits.
            answer = llm.generate(
                prompt, user=f"{user}\n\n{DIGITS_NOTE}", schema=ChatAnswer, tier="fast"
            ).data
            words = number_words(answer.response, lang, context)
        sources = [s for s in dict.fromkeys(answer.sources) if s in keys]
        text = answer.response.strip()
        blocked = unsupported_numbers(
            text, _number_lang(lang), ledger_values=allowed_numbers(lines, messages, lang)
        )
        if text and (blocked or words):
            # The Guardian withholds a worded answer that carries a number the plan does not
            # hold, or a number it cannot check because it is spelled out, and answers from
            # the plan itself instead.
            out = fallback(state, question, lang, messages)
            out["guardian_blocked"] = blocked + words
            return out
        said = {str(m.get("content", "")).strip() for m in messages if m.get("role") == "assistant"}
        unsafe = re.search(
            r"tel:|https?://|on (?:their|the) way|has been dispatched|help is coming|"
            r"تم إرسال|في الطريق|هيجيلك|en route|unterwegs|in arrivo|"
            r"evacuate (?:now|immediately)|اخرج فور|اتحرك فور|évacuez|evakuieren|evacua",
            text,
            re.I,
        )
        if text and sources and not unsafe and text not in said:
            # Grouping comes after the Guardian, which reads 4176 and 4,176 alike.
            text = format_numbers(text, lang)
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
    return fallback(state, question, lang, messages)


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
        "evakuier",
        "zona",
        "zonen",
        "périmètre",
    ),
    "hospitals": (
        "hospital",
        "ambulance",
        "مستشف",
        "إسعاف",
        "اسعاف",
        "hôpital",
        "hopital",
        "hôpitaux",
        "hopitaux",
        "krankenhaus",
        "krankenhäuser",
        "klinik",
        "ospedal",
    ),
    "casualties": (
        "casualt",
        "injur",
        "victim",
        "wounded",
        "affected",
        "how many people",
        "إصاب",
        "اصاب",
        "مصاب",
        "ضحايا",
        "جرحى",
        "متضرر",
        "blessé",
        "victime",
        "combien de personnes",
        "verletz",
        "opfer",
        "betroffen",
        "wie viele menschen",
        "feriti",
        "vittim",
        "coinvolt",
        "quante persone",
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
    for intent in ("whatif", "zones", "hospitals", "casualties", "substance"):
        if any(k in low for k in KEYWORDS[intent]):
            return intent
    return "summary"


T: dict[str, dict[str, str]] = {
    "en": {
        "unknown": "unknown",
        "sub_un": " Substance: {sub} (UN {un}).",
        "sub_only": " Substance: {sub}.",
        "sub_none": " The substance is not identified yet.",
        "summary": "{cls} at {place}.{subline} {casline}",
        "cas_unknown": "No casualties reported yet.",
        "conflict": " Sources disagree on {name}: {cands}; planning uses {plan}.",
        "zones": (
            "The {level} {kind} reaches {dist} from the source ({model}), with {low} to "
            "{high} residents inside."
        ),
        "no_zones": "No hazard zones have been computed yet.",
        "hosp": "{n} patients go to {name}, {min} min away.",
        "no_hosp": "No hospital assignments yet.",
        "hosp_standby": "{name} is on standby, {min} min away.",
        "cas": "Reported casualties: {cas}.",
        "cas_plan": "The plan prepares for {planned} patients.",
        "cas_none": "Hospitals are ranked by travel time until a count comes in.",
        "cas_pop": "{low} to {high} people live inside the hazard zones.",
        "same": "The plan has not changed since my last answer.",
        "also": "One more point:",
        "sub": "{subline} Wind {ws} m/s from {wd}°, {t} °C.",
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
        "sub_un": " المادة: {sub} (رقم الأمم المتحدة {un}).",
        "sub_only": " المادة: {sub}.",
        "sub_none": " لم تُحدَّد المادة بعد.",
        "summary": "{cls} في {place}.{subline} {casline}",
        "cas_unknown": "لم يُبلَّغ عن مصابين بعد.",
        "conflict": " المصادر مختلفة على {name}: {cands}، والخطة تعتمد {plan}.",
        "zones": (
            "يمتد {kind} {level} إلى {dist} من المصدر ({model})، وفيه من {low} إلى {high} ساكن."
        ),
        "no_zones": "لم تُحسب مناطق الخطر بعد.",
        "hosp": "يتجه {n} مصابين إلى {name}، على بعد {mins}.",
        "no_hosp": "لا توزيع على المستشفيات بعد.",
        "hosp_standby": "{name} في وضع الاستعداد، على بعد {mins}.",
        "cas": "المصابون المبلَّغ عنهم: {cas}.",
        "cas_plan": "الخطة تستعد لاستقبال {planned} مصابًا.",
        "cas_none": "المستشفيات مرتبة حسب زمن الوصول إلى أن يصل عدد مؤكد.",
        "cas_pop": "يعيش ما بين {low} و{high} شخصًا داخل مناطق الخطر.",
        "same": "لم تتغير الخطة منذ إجابتي السابقة.",
        "also": "نقطة إضافية:",
        "sub": "{subline} الرياح {ws} م/ث من {wd}°، والحرارة {t} °م.",
        "whatif": (
            "أفضل بديل هو {desc}: تدخل {red} مركبات المنطقة الحمراء ويصل المصابون إلى العلاج "
            "خلال {mins}. افتح «ماذا لو» للمقارنة."
        ),
        "no_whatif": "الخطط البديلة ليست جاهزة بعد.",
        "offline": "الإجابة من حالة الحادث مباشرة دون نموذج لغوي.",
        "empty": "لا توجد بيانات عن الحادث بعد. اسأل مرة أخرى بعد أن ترفع الوكلاء تقاريرها.",
    },
    "ar-EG": {
        "unknown": "مش متوفر",
        "sub_un": " المادة: {sub} (رقم الأمم المتحدة {un}).",
        "sub_only": " المادة: {sub}.",
        "sub_none": " المادة لسه ما اتعرفتش.",
        "summary": "عندنا {cls} في {place}.{subline} {casline}",
        "cas_unknown": "لسه ما اتبلّغش عن مصابين.",
        "conflict": " المصادر مش متفقة على {name}: {cands}، والخطة ماشية على {plan}.",
        "zones": (
            "{kind} {level} واصل لحد {dist} من المصدر ({model})، وجواه من {low} لـ {high} ساكن."
        ),
        "no_zones": "لسه محسبناش مناطق الخطر.",
        "hosp": "{n} مصابين رايحين {name}، المشوار {mins}.",
        "no_hosp": "لسه مفيش توزيع على المستشفيات.",
        "hosp_standby": "{name} مستعد، المشوار {mins}.",
        "cas": "المصابين المبلّغ عنهم: {cas}.",
        "cas_plan": "الخطة جاهزة لـ {planned} مصاب.",
        "cas_none": "المستشفيات مترتبة حسب وقت الوصول لحد ما يوصل عدد مؤكد.",
        "cas_pop": "فيه من {low} لـ {high} شخص ساكنين جوه مناطق الخطر.",
        "same": "الخطة ما اتغيرتش من آخر رد.",
        "also": "ومعلومة كمان:",
        "sub": ("{subline} الهوا {ws} متر في الثانية جاي من {wd}°، والحرارة {t} °م."),
        "whatif": (
            "أحسن بديل {desc}: {red} عربيات بس هيدخلوا المنطقة الحمرا والمصابين هيوصلوا "
            "للعلاج في {mins}. افتح «ماذا لو» وقارن."
        ),
        "no_whatif": "الخطط البديلة لسه مش جاهزة.",
        "offline": "الرد ده من حالة الحادثة على طول من غير نموذج لغوي.",
        "empty": "لسه مفيش بيانات عن الحادثة. اسأل تاني لما الوكلاء يبعتوا تقاريرهم.",
    },
    "fr": {
        "unknown": "non communiqué",
        "sub_un": " Substance : {sub} (ONU {un}).",
        "sub_only": " Substance : {sub}.",
        "sub_none": " La substance n'est pas encore identifiée.",
        "summary": "{cls} à {place}.{subline} {casline}",
        "cas_unknown": "Aucune victime signalée pour l'instant.",
        "conflict": " Les sources divergent sur {name} : {cands} ; le plan retient {plan}.",
        "zones": (
            "La zone {level} ({kind}) s'étend à {dist} de la source ({model}), avec {low} à "
            "{high} habitants."
        ),
        "no_zones": "Les zones de danger ne sont pas encore calculées.",
        "hosp": "{n} patients vont à {name}, à {min} min.",
        "no_hosp": "Aucune affectation hospitalière pour l'instant.",
        "hosp_standby": "{name} est en attente, à {min} min.",
        "cas": "Victimes signalées : {cas}.",
        "cas_plan": "Le plan prévoit {planned} patients.",
        "cas_none": "Les hôpitaux sont classés par temps de trajet en attendant un bilan.",
        "cas_pop": "Entre {low} et {high} personnes vivent dans les zones de danger.",
        "same": "Le plan n'a pas changé depuis ma dernière réponse.",
        "also": "Autre point :",
        "sub": "{subline} Vent {ws} m/s venant de {wd}°, {t} °C.",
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
        "sub_un": " Stoff: {sub} (UN {un}).",
        "sub_only": " Stoff: {sub}.",
        "sub_none": " Der Stoff ist noch nicht bestimmt.",
        "summary": "{cls} in {place}.{subline} {casline}",
        "cas_unknown": "Noch keine Verletzten gemeldet.",
        "conflict": (
            "Die Quellen widersprechen sich bei {name}: {cands}; der Plan rechnet mit {plan}."
        ),
        "zones": (
            "Die {level} Zone ({kind}) reicht {dist} von der Quelle ({model}), mit {low} "
            "bis {high} Bewohnern."
        ),
        "no_zones": "Gefahrenzonen sind noch nicht berechnet.",
        "hosp": "{n} Patienten gehen nach {name}, {min} min entfernt.",
        "no_hosp": "Noch keine Krankenhauszuweisung.",
        "hosp_standby": "{name} ist in Bereitschaft, {min} min entfernt.",
        "cas": "Gemeldete Verletzte: {cas}.",
        "cas_plan": "Der Plan rechnet mit {planned} Patienten.",
        "cas_none": "Bis eine Zahl vorliegt, sind die Krankenhäuser nach Fahrzeit geordnet.",
        "cas_pop": "{low} bis {high} Menschen leben in den Gefahrenzonen.",
        "same": "Der Plan hat sich seit meiner letzten Antwort nicht geändert.",
        "also": "Außerdem:",
        "sub": "{subline} Wind {ws} m/s aus {wd}°, {t} °C.",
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
        "sub_un": " Sostanza: {sub} (ONU {un}).",
        "sub_only": " Sostanza: {sub}.",
        "sub_none": " La sostanza non è ancora identificata.",
        "summary": "{cls} a {place}.{subline} {casline}",
        "cas_unknown": "Nessun ferito segnalato finora.",
        "conflict": " Le fonti non concordano su {name}: {cands}; il piano usa {plan}.",
        "zones": (
            "La zona {level} ({kind}) arriva a {dist} dalla sorgente ({model}), con da "
            "{low} a {high} residenti."
        ),
        "no_zones": "Le zone di pericolo non sono ancora calcolate.",
        "hosp": "{n} pazienti vanno a {name}, a {min} min.",
        "no_hosp": "Nessuna assegnazione ospedaliera per ora.",
        "hosp_standby": "{name} è in attesa, a {min} min.",
        "cas": "Feriti segnalati: {cas}.",
        "cas_plan": "Il piano prevede {planned} pazienti.",
        "cas_none": "Gli ospedali sono ordinati per tempo di viaggio in attesa di un conteggio.",
        "cas_pop": "Tra {low} e {high} persone vivono nelle zone di pericolo.",
        "same": "Il piano non è cambiato dalla mia ultima risposta.",
        "also": "Inoltre:",
        "sub": "{subline} Vento {ws} m/s da {wd}°, {t} °C.",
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


_COMPASS = {
    "en": ("N", "S", "E", "W"),
    "ar": ("ش", "ج", "ق", "غ"),
    "fr": ("N", "S", "E", "O"),
    "de": ("N", "S", "O", "W"),
    "it": ("N", "S", "E", "O"),
}
_KM = {"ar": ("م", "كم"), "ar-EG": ("متر", "كيلو")}


def _distance(metres: float, lang: str) -> str:
    """A cordon distance in metres below a kilometre, else in kilometres."""
    m, km = _KM.get(lang, _KM["ar"] if _arabic(lang) else ("m", "km"))
    if metres < 1000:
        return f"{round(metres)} {m}"
    k = metres / 1000
    return f"{_decimal(k, lang, 0 if abs(k - round(k)) < 0.05 else 1)} {km}"


def _casline(record: dict[str, Any], t: dict[str, str]) -> str:
    """The reported casualty count, or a plain sentence when none has come in."""
    cas = _v(record, "casualties_reported", None)
    return t["cas_unknown"] if cas is None else t["cas"].format(cas=cas)


def _place(record: dict[str, Any], unknown: str, lang: str = "en") -> Any:
    """The named place, else the pin the reports gave."""
    place = _v(record, "place", None)
    if place:
        return place
    loc = _v(record, "location", None)
    if isinstance(loc, dict) and loc.get("lat") is not None and loc.get("lon") is not None:
        lat, lon = float(loc["lat"]), float(loc["lon"])
        n, s, e, w = _COMPASS.get(normalise_lang(lang), _COMPASS["en"])
        ns, ew = n if lat >= 0 else s, e if lon >= 0 else w
        comma_decimal = normalise_lang(lang) in ("fr", "de", "it")
        sep = "، " if _arabic(lang) else ("; " if comma_decimal else ", ")
        return f"{_decimal(abs(lat), lang, 4)}° {ns}{sep}{_decimal(abs(lon), lang, 4)}° {ew}"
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


SUBSTANCE_NAMES: dict[str, dict[str, str]] = {
    "gasoline": {"en": "gasoline", "ar": "بنزين", "fr": "essence", "de": "Benzin", "it": "benzina"},
    "diesel": {"en": "diesel", "ar": "سولار", "fr": "gazole", "de": "Diesel", "it": "gasolio"},
    "lpg": {"en": "LPG", "ar": "غاز البترول المسال", "fr": "GPL", "de": "Flüssiggas", "it": "GPL"},
    "propane": {"en": "propane", "ar": "بروبان", "fr": "propane", "de": "Propan", "it": "propano"},
    "chlorine": {"en": "chlorine", "ar": "كلور", "fr": "chlore", "de": "Chlor", "it": "cloro"},
    "ammonia": {
        "en": "ammonia",
        "ar": "أمونيا",
        "fr": "ammoniac",
        "de": "Ammoniak",
        "it": "ammoniaca",
    },
}
_ARABIC = re.compile(r"[\u0600-\u06FF]")
_ARABIC_DIGITS = str.maketrans("0123456789", "٠١٢٣٤٥٦٧٨٩")


def _arabic(lang: str) -> bool:
    return lang in ("ar", "ar-EG")


_TO_ASCII = str.maketrans({**{chr(0x0660 + i): str(i) for i in range(10)}, "٬": ",", "٫": "."})
# Dates and clock times keep their digits as they are.
_KEEP = r"\d{4}-\d{2}-\d{2}(?:[T ]\d{2}:\d{2}(?::\d{2})?)?|\d{1,2}/\d{1,2}/\d{2,4}|\d{1,2}:\d{2}"
_BARE = re.compile(rf"(?P<keep>{_KEEP})|(?<![\w.,])(?P<n>\d{{4,}})(?![\w:])")
# A code (UN 1203, ONU 1203, رقم الأمم المتحدة 1203) or a year is a name, not a count.
_CODE_CUE = re.compile(r"(?:\bUN|\bONU|الأمم المتحدة)\s*$", re.IGNORECASE)
_YEAR_CUE = re.compile(
    r"(?:\b(?:in|year|since|en|année|depuis|im|jahr|seit|nel|anno|dal)|عام|سنة)\s+$",
    re.IGNORECASE,
)


def format_numbers(text: str, lang: str) -> str:
    """Every whole number of four digits or more gets the reader's thousands separator
    (4,176 · ٤٬١٧٦ · 4 176 · 4.176), and Arabic gets Arabic-Indic digits, so a count reads
    the same in a model's answer as on the console. Codes, dates, times and years stay as
    they are."""
    arabic = _arabic(lang)
    sep = _GROUP.get(normalise_lang(lang), ",")
    if arabic:
        text, sep = text.translate(_TO_ASCII), ","

    def group(m: re.Match[str]) -> str:
        body = m.group(0)
        if m.group("keep"):
            return body
        before = m.string[: m.start()]
        if _CODE_CUE.search(before):
            return body
        if len(body) == 4 and 1900 <= int(body) <= 2100 and _YEAR_CUE.search(before):
            return body
        return f"{int(body):,}".replace(",", sep)

    text = _BARE.sub(group, text)
    if arabic:
        text = re.sub(r"(?<=\d),(?=\d)", "٬", text)
        text = re.sub(r"(?<=\d)\.(?=\d)", "٫", text)
        text = text.translate(_ARABIC_DIGITS)
    return text


def _substance(record: dict[str, Any], lang: str, unknown: str) -> Any:
    """The substance in the reader's language when it is one the physics models know."""
    value = _v(record, "substance", unknown)
    names = SUBSTANCE_NAMES.get(str(value).lower())
    if not names:
        return value
    return names.get("ar" if _arabic(lang) else lang, names["en"])


def _subline(record: dict[str, Any], lang: str, t: dict[str, str]) -> str:
    """The substance sentence: with its UN number, without one, or not yet identified."""
    sub = _substance(record, lang, "")
    if not sub:
        return t["sub_none"]
    un = _un(record, "")
    return t["sub_un"].format(sub=sub, un=un) if un else t["sub_only"].format(sub=sub)


def _hospital(a: dict[str, Any], lang: str) -> str:
    """A hospital name a reader of this language can use: the English name outside Arabic
    when the map has one, and a plain label for a facility the map leaves unnamed."""
    name = a.get("name")
    if not _arabic(lang) and a.get("name_en"):
        name = a["name_en"]
    return hospital_label(name, lang)


def _minutes(n: int, lang: str) -> str:
    """Minutes with the right Arabic noun form; other languages write "min"."""
    if lang == "ar":
        return (
            "دقيقة واحدة"
            if n == 1
            else "دقيقتين"
            if n == 2
            else f"{n} دقائق"
            if 3 <= n <= 10
            else f"{n} دقيقة"
        )
    if lang == "ar-EG":
        return (
            "دقيقة"
            if n == 1
            else "دقيقتين"
            if n == 2
            else f"{n} دقايق"
            if 3 <= n <= 10
            else f"{n} دقيقة"
        )
    return f"{n} min"


def fallback(
    state: dict[str, Any],
    question: str,
    lang: str,
    history: list[dict[str, Any]] | None = None,
) -> dict[str, Any]:
    """An answer read straight from the incident state. A question asked again gets one
    more fact instead of the same words, so the assistant never repeats itself."""
    intent = _intent(question)
    out = _answer(state, intent, lang)
    out["response"] = format_numbers(out["response"], lang)
    said = {
        str(m.get("content", "")).strip() for m in history or [] if m.get("role") == "assistant"
    }
    if out["response"] in said:
        t = T[lang]
        text = t["same"]
        for other in ("summary", "casualties", "zones", "hospitals", "substance"):
            if other == intent:
                continue
            extra = _answer(state, other, lang)
            extra["response"] = format_numbers(extra["response"], lang)
            if extra["response"] not in said and extra["response"] not in out["response"]:
                text += " " + t["also"] + " " + extra["response"]
                out["sources"] = list(dict.fromkeys(out["sources"] + extra["sources"]))
                break
        out["response"] = text
    return out


def _answer(state: dict[str, Any], intent: str, lang: str) -> dict[str, Any]:
    t = T[lang]
    words = LEVELS.get(lang, {})
    record = state.get("record") or {}
    u = t["unknown"]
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
                    dist=_distance(dist, lang) if dist else u,
                    model=_model_label(z.get("model"), lang),
                    low=_grouped(z.get("population_low", u), lang),
                    high=_grouped(z.get("population_high", u), lang),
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
            name = _hospital(a, lang)
            mins = _minutes(minutes, lang)
            if a.get("patients", 0) > 0:
                parts.append(t["hosp"].format(n=a["patients"], name=name, min=minutes, mins=mins))
            else:
                parts.append(t["hosp_standby"].format(name=name, min=minutes, mins=mins))
        sources = ["medical", "record.casualties_reported"] if parts else []
        parts = parts or [t["no_hosp"]]
    elif intent == "casualties":
        med = state.get("medical") or {}
        parts.append(_casline(record, t))
        planned = med.get("casualties_planned") or 0
        parts.append(t["cas_plan"].format(planned=planned) if planned else t["cas_none"])
        zones = (state.get("exposure") or {}).get("zones") or []
        widest = max(zones, key=lambda z: z.get("population_high") or 0, default=None)
        if widest and widest.get("population_high"):
            parts.append(
                t["cas_pop"].format(
                    low=_grouped(widest.get("population_low", u), lang),
                    high=_grouped(widest.get("population_high"), lang),
                )
            )
        sources = ["record.casualties_reported", "medical"] + (["exposure"] if zones else [])
    elif intent == "substance":
        c = state.get("conditions") or {}
        subline = _subline(record, lang, t).strip()
        parts.append(
            subline
            if c.get("wind_speed_m_s") is None
            else t["sub"].format(
                subline=subline,
                ws=_decimal(c.get("wind_speed_m_s", u), lang, 1),
                wd=_decimal(c.get("wind_from_deg", u), lang, 0),
                t=_decimal(c.get("temperature_c", u), lang, 1),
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
                    mins=_minutes(round(p.get("minutes_to_definitive_care") or 0), lang),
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
                    place=_place(record, u, lang),
                    subline=_subline(record, lang, t),
                    casline=_casline(record, t),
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
