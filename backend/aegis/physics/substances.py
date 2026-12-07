"""Closed table of substances the system can model.

UN numbers and ERG guide numbers come only from this table, never from a language model.
Source: Emergency Response Guidebook 2024 (PHMSA / Transport Canada / SICT / CIQUIME),
yellow section, pp. 29-47; isolation and protective-action distances from Table 1
(p. 290) and Table 3 (p. 341). Copy used:
https://tc.canada.ca/sites/default/files/2024-04/2024-emergency-response-guidebook.pdf
"""

from __future__ import annotations

import re
import unicodedata
from dataclasses import dataclass
from typing import Literal

from aegis.physics.types import HazardClass

ERG_URL = "https://tc.canada.ca/sites/default/files/2024-04/2024-emergency-response-guidebook.pdf"
Model = Literal["pool_fire", "fireball", "jet_fire", "explosion", "gaussian_plume"]


@dataclass(frozen=True)
class ErgLargeSpill:
    """ERG2024 Table 3, highway tank truck or trailer. Distances in metres."""

    isolate_m: float
    day_m: tuple[float, float, float]  # low, moderate, high wind
    night_m: tuple[float, float, float]


@dataclass(frozen=True)
class Substance:
    key: str
    un: str
    erg_guide: int
    name_en: str
    name_ar: str
    hazard_class: HazardClass
    models: tuple[Model, ...]
    aliases: tuple[str, ...]
    large_spill_truck: ErgLargeSpill | None = None


SUBSTANCES: tuple[Substance, ...] = (
    Substance(
        "gasoline",
        "UN1203",
        128,
        "Gasoline",
        "بنزين",
        "flammable_liquid_fire",
        ("pool_fire",),
        (
            "gasoline",
            "petrol",
            "motor spirit",
            "petroleum products",
            "بنزين",
            "بنزينة",
            "مواد بترولية",
            "منتجات بترولية",
        ),
    ),
    Substance(
        "diesel",
        "UN1202",
        128,
        "Diesel fuel",
        "سولار",
        "flammable_liquid_fire",
        ("pool_fire",),
        ("diesel", "gas oil", "سولار", "ديزل", "سولر"),
    ),
    Substance(
        "lpg",
        "UN1075",
        115,
        "Liquefied petroleum gas",
        "غاز البترول المسال",
        "pressurised_gas",
        ("fireball", "jet_fire", "explosion"),
        ("lpg", "liquefied petroleum gas", "butane", "بوتاجاز", "غاز مسال", "غاز البترول المسال"),
    ),
    Substance(
        "propane",
        "UN1978",
        115,
        "Propane",
        "بروبان",
        "pressurised_gas",
        ("fireball", "jet_fire", "explosion"),
        ("propane", "بروبان"),
    ),
    Substance(
        "chlorine",
        "UN1017",
        124,
        "Chlorine",
        "كلور",
        "toxic_release",
        ("gaussian_plume",),
        ("chlorine", "كلور", "الكلور"),
        ErgLargeSpill(600, (5600, 3300, 2500), (6400, 4700, 3800)),
    ),
    Substance(
        "ammonia",
        "UN1005",
        125,
        "Ammonia, anhydrous",
        "أمونيا",
        "toxic_release",
        ("gaussian_plume",),
        ("ammonia", "أمونيا", "امونيا", "نشادر"),
        ErgLargeSpill(150, (800, 500, 400), (1800, 700, 600)),
    ),
)
BY_KEY = {s.key: s for s in SUBSTANCES}
BY_UN = {s.un: s for s in SUBSTANCES}
_UN_PATTERN = re.compile(r"\bUN\s?(\d{4})\b", re.IGNORECASE)


def _fold(text: str) -> str:
    text = unicodedata.normalize("NFKC", text).casefold()
    return text.translate(str.maketrans("أإآة", "اااه"))  # noqa: RUF001 (Arabic letter folding)


def by_un(code: str) -> Substance | None:
    digits = re.sub(r"\D", "", code)
    return BY_UN.get(f"UN{digits}") if len(digits) == 4 else None


def un_numbers_in(text: str) -> list[str]:
    """UN numbers written explicitly in a report (e.g. "UN1203"), in order."""
    return [f"UN{m}" for m in _UN_PATTERN.findall(text)]


def match_names(text: str) -> list[Substance]:
    """Substances whose name or alias appears in the text (Arabic or English)."""
    folded = _fold(text)
    return [s for s in SUBSTANCES if any(_fold(a) in folded for a in s.aliases)]


def erg_wind_band(wind_m_s: float) -> int:
    """ERG Table 3 wind bands: low < 10 km/h, moderate 10-20 km/h, high > 20 km/h."""
    kph = wind_m_s * 3.6
    return 0 if kph < 10 else (1 if kph <= 20 else 2)
