"""Reads the counts, amounts and kind of incident out of a report without a language model.

The language model is an outside service and can be missing when it is needed most. These
rules cover the phrases callers use for the figures a plan depends on, in the five languages
of the interface. They read only what is written: a number counts as injured people only when
a word for the injured stands next to it, and the dead are never counted as patients.
"""

from __future__ import annotations

import re
from dataclasses import dataclass
from typing import Any

from aegis.physics.substances import match_names
from aegis.physics.types import HazardClass

_DIGITS = str.maketrans({**{chr(0x0660 + i): str(i) for i in range(10)}, "٫": ".", "٬": ","})

_UNITS_EN = (
    *("zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"),
    *("eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen"),
    *("eighteen", "nineteen"),
)
_TENS_EN = ("twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety")
_WORDS: dict[str, int] = {
    **{w: i for i, w in enumerate(_UNITS_EN)},
    **{w: 10 * i for i, w in enumerate(_TENS_EN, 2)},
    "dozen": 12,
    "hundred": 100,
}
_AR_UNITS = {
    1: "واحد واحدة",
    2: "اثنين اثنان اتنين",
    3: "ثلاثة ثلاث تلاتة تلات",
    4: "أربعة اربعة أربع اربع",
    5: "خمسة خمس",
    6: "ستة ست",
    7: "سبعة سبع",
    8: "ثمانية ثماني تمانية تمن تمنية",
    9: "تسعة تسع",
    10: "عشرة عشر",
    11: "حداشر",
    12: "اتناشر",
    13: "تلتاشر",
    14: "أربعتاشر اربعتاشر",
    15: "خمستاشر",
    16: "ستاشر",
    17: "سبعتاشر",
    18: "تمنتاشر",
    19: "تسعتاشر",
}
_AR_TENS = {
    20: "عشرين عشرون",
    30: "ثلاثين ثلاثون تلاتين",
    40: "أربعين اربعين أربعون",
    50: "خمسين خمسون",
    60: "ستين ستون",
    70: "سبعين سبعون",
    80: "ثمانين ثمانون تمانين",
    90: "تسعين تسعون",
    100: "مئة مائة مية ميه",
}
for _table in (_AR_UNITS, _AR_TENS):
    _WORDS.update({w: n for n, words in _table.items() for w in words.split()})

_DIGIT = r"\d{1,3}(?:,\d{3})+(?:\.\d+)?|\d+(?:\.\d+)?"
_TEEN = "|".join(sorted((re.escape(w) for w in _WORDS), key=len, reverse=True))
# "twenty-five" and "خمسة وعشرين" are one number each.
_WORDED = rf"(?:{_TEEN})(?:(?:-|\s+و\s?)(?:{_TEEN}))?"
_N = rf"(?:{_DIGIT}|{_WORDED})"
# A range is planned for at its upper end.
_UPTO = "-|\u2013|to|or|إلى|الى|أو|او|à|ou|bis|oder|o"
_COUNT = rf"(?<![\w.,])(?P<n>{_N})(?:\s*(?:{_UPTO})\s*(?P<m>{_N}))?"
_PEOPLE = (
    r"(?:(?:more|other|others|people|persons?|passengers?|workers?|drivers?|men|women|children|"
    r"شخص|اشخاص|أشخاص|شخصا|راكب|ركاب|عامل|عمال|مواطن|مواطنين|فرد|أفراد|افراد|واحد|"
    r"personnes?|passagers?|ouvriers?|menschen|personen|persone|passeggeri)\s+){0,2}"
)
_LINK = (
    r"(?:(?:are|were|is|was|have been|got|with|اتصابوا|اتصاب|sont|ont été|sono|stati|wurden|"
    r"sind)\s+){0,2}"
)
_HURT = (
    r"(?:injured|injuries|wounded|hurt|burned|burnt|casualties|مصابا|مصابين|مصابون|مصاب|جرحى|جريحا|"
    r"جريح|إصابات|اصابات|إصابة|اصابة|blessée?s?|verletzte[nr]?|verletzt|feriti|ferite|ferito)"
)
_INJURED = [
    re.compile(rf"{_COUNT}\s+{_PEOPLE}{_LINK}(?:\w+ly\s+)?{_HURT}(?!\w)", re.IGNORECASE),
    re.compile(
        rf"(?:injured|casualties|المصابين|المصابون|مصابين|إصابات|اصابات|إصابة|اصابة|عدد المصابين|"
        rf"blessés|verletzte|feriti)\s*[:=]?\s*(?:about|around|حوالي|نحو|environ|etwa|circa)?\s*{_COUNT}",
        re.IGNORECASE,
    ),
]
_VEHICLES = re.compile(
    rf"{_COUNT}\s+(?:\w+\s+)?(?:cars|vehicles|trucks|lorries|buses|tankers|سيارات|سيارة|عربيات|عربية|"
    rf"مركبات|مركبة|شاحنات|أتوبيسات|voitures|véhicules|camions|fahrzeuge|autos|lkw|veicoli|auto)(?!\w)",
    re.IGNORECASE,
)
_AMOUNT = re.compile(
    rf"(?<![\w.,])(?P<n>{_DIGIT})\s*(?P<k>thousand|k|ألف|الف|آلاف|mille|tausend|mila)?[\s-]*"
    r"(?P<u>litres?|liters?|litri|litro|لترات|لتر|l|cubic met(?:re|er)s?|m3|m³|متر مكعب|م٣|م³|"
    r"mètres? cubes?|kubikmeter|metri cubi|tonnes?|tons?|tonnen?|tonnellate|أطنان|اطنان|طن|"
    r"kilograms?|kilos?|kg|كيلوجرام|كيلو|كجم)(?!\w)"
    r"(?![\s-]*(?:truck|lorry|tanker|crane|شاحنة|عربية|سيارة|ناقلة))",
    re.IGNORECASE,
)
_UNIT = [
    (re.compile(r"cubic|m3|m³|مكعب|م٣|م³|cube|kubik|cubi", re.IGNORECASE), "quantity_m3", 1.0),
    (re.compile(r"tonn|ton|طن", re.IGNORECASE), "quantity_kg", 1000.0),
    (re.compile(r"kg|kilo|كيلو|كجم", re.IGNORECASE), "quantity_kg", 1.0),
    (re.compile(r"l|لتر", re.IGNORECASE), "quantity_m3", 0.001),
]
_CLOCK = re.compile(r"(?<![\d.,:])(?:[01]?\d|2[0-3]):[0-5]\d(?!\d)")

_BLAST = re.compile(
    r"explo(?:sion|ded|des|ding|sé)|blast|انفجار|انفجر|بتنفجر|esplos|explodiert", re.IGNORECASE
)
_FIRE = re.compile(
    r"\bfire\b|\bburn(?:s|ing|ed)?\b|flames?|smoke|حريق|نار|نيران|بتولع|بيولع|ولعت|مولعة|اشتعل|"
    r"تشتعل|دخان|incendie|feu|fumée|brand|brennt|feuer|rauch|incendio|fuoco|fumo",
    re.IGNORECASE,
)
_LEAK = re.compile(
    r"leak|release|spill|smell|تسرب|تسريب|بيسرب|ريحة|رائحة|fuite|odeur|leck|geruch|perdita|odore",
    re.IGNORECASE,
)
_NOT = re.compile(
    r"(?:\bno|\bnot|\bwithout|بدون|مفيش|لا يوجد|لا توجد|aucune?|keine?|nessun[ao]?)\W+(?:\w+\W+)?$",
    re.IGNORECASE,
)


@dataclass(frozen=True)
class Reading:
    """A value and the words it was read from."""

    value: Any
    quote: str


def number(text: str) -> float:
    """The value of a number written in digits or in words."""
    text = text.strip().casefold()
    if text[0].isdigit():
        return float(text.replace(",", ""))
    return float(sum(_WORDS[w] for w in re.split(r"-|\s+و\s?|\s+", text) if w in _WORDS))


def _count(match: re.Match[str]) -> int:
    return int(max(number(match[g]) for g in ("n", "m") if match[g]))


def _said(pattern: re.Pattern[str], text: str) -> str | None:
    """The first mention that the words before it do not deny."""
    for m in pattern.finditer(text):
        if not _NOT.search(text[max(0, m.start() - 24) : m.start()]):
            return m.group(0)
    return None


def _kind(text: str, injured: bool) -> Reading | None:
    hazards = {s.hazard_class for s in match_names(text)}
    fire, leak, blast = (_said(p, text) for p in (_FIRE, _LEAK, _BLAST))
    kind: HazardClass
    if blast:
        kind, quote = "explosion", blast
    elif leak and "toxic_release" in hazards:
        kind, quote = "toxic_release", leak
    elif fire and "flammable_liquid_fire" in hazards:
        kind, quote = "flammable_liquid_fire", fire
    elif (fire or leak) and "pressurised_gas" in hazards:
        kind, quote = "pressurised_gas", fire or leak or ""
    elif fire:
        kind, quote = "large_fire_smoke", fire
    elif injured:
        kind, quote = "mass_casualty", ""
    else:
        return None
    return Reading(kind, quote)


def read(text: str) -> dict[str, Reading]:
    """What the report states, field by field. A field that is not stated is left out."""
    plain = text.translate(_DIGITS)
    found: dict[str, Reading] = {}

    def quote(m: re.Match[str]) -> str:
        return text[m.start() : m.end()]

    injured = [Reading(_count(m), quote(m)) for p in _INJURED for m in p.finditer(plain)]
    if injured:
        found["casualties_reported"] = max(injured, key=lambda r: r.value)
    vehicles = [Reading(_count(m), quote(m)) for m in _VEHICLES.finditer(plain)]
    if vehicles:
        found["vehicles_involved"] = max(vehicles, key=lambda r: r.value)
    for m in _AMOUNT.finditer(plain):
        value = number(m["n"]) * (1000 if m["k"] else 1)
        field, factor = next((f, k) for p, f, k in _UNIT if p.search(m["u"]))
        if value and (field not in found or value * factor > found[field].value):
            found[field] = Reading(value * factor, quote(m))
    if clock := _CLOCK.search(plain):
        found["time"] = Reading(quote(clock), quote(clock))
    if kind := _kind(plain, bool(injured)):
        found["incident_class"] = kind
    return found
