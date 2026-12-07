"""Find numbers in generated text, in any of the five languages, and check each one
against the values recorded in the ledger."""

from __future__ import annotations

import math
import re
from collections.abc import Iterable
from typing import NamedTuple

# One-to-one character mapping, so match offsets in the normalised text are valid in the
# original text too.
_NORMALISE = str.maketrans(
    {
        **{chr(0x0660 + i): str(i) for i in range(10)},  # Arabic-Indic digits
        **{chr(0x06F0 + i): str(i) for i in range(10)},  # Extended Arabic-Indic digits
        "٫": ".",  # Arabic decimal separator
        "٬": ",",  # Arabic thousands separator
    }
)
_TIME = re.compile(r"(?<![\d.,])\d{1,2}:\d{2}(?![\d])")
_PATTERNS: dict[str, re.Pattern[str]] = {
    "dot_decimal": re.compile(r"\d{1,3}(?:,\d{3})+(?:\.\d+)?|\d+(?:\.\d+)?"),
    "space_thousands": re.compile(r"\d{1,3}(?:[   ]\d{3})+(?:,\d+)?|\d+(?:,\d+)?"),
    "dot_thousands": re.compile(r"\d{1,3}(?:\.\d{3})+(?:,\d+)?|\d+(?:,\d+)?"),
}
_LANG_STYLE = {
    "en": "dot_decimal",
    "ar": "dot_decimal",
    "fr": "space_thousands",
    "de": "dot_thousands",
    "it": "dot_thousands",
}
_LATIN = re.compile(r"[A-Za-z]")


class NumberToken(NamedTuple):
    raw: str
    value: float
    decimals: int


def extract_times(text: str) -> list[str]:
    return [m.group(0).zfill(5) for m in _TIME.finditer(text.translate(_NORMALISE))]


def _is_identifier(text: str, start: int) -> bool:
    """True for codes such as UN1203, AEGL-3 or R-014, which are vocabulary, not numbers."""
    if start == 0:
        return False
    prev = text[start - 1]
    if _LATIN.match(prev):
        return True
    return prev == "-" and start >= 2 and bool(_LATIN.match(text[start - 2]))


def extract_numbers(text: str, lang: str) -> list[NumberToken]:
    normalised = _TIME.sub(lambda m: " " * len(m.group(0)), text.translate(_NORMALISE))
    style = _LANG_STYLE[lang]
    decimal_sep = "." if style == "dot_decimal" else ","
    tokens: list[NumberToken] = []
    for match in _PATTERNS[style].finditer(normalised):
        if _is_identifier(normalised, match.start()):
            continue
        body = match.group(0)
        integer, _, fraction = body.partition(decimal_sep)
        digits = re.sub(r"\D", "", integer)
        value = float(f"{digits}.{fraction}") if fraction else float(digits)
        tokens.append(NumberToken(text[match.start() : match.end()], value, len(fraction)))
    return tokens


def _round_sig(value: float, figures: int) -> float:
    if value == 0:
        return 0.0
    return round(value, figures - 1 - math.floor(math.log10(abs(value))))


def _close(a: float, b: float) -> bool:
    return abs(a - b) <= 1e-9 * max(1.0, abs(a), abs(b))


def is_supported(token: NumberToken, ledger_values: Iterable[float]) -> bool:
    """A number is supported when some ledger value, rounded either to the token's
    decimal places or to 1-3 significant figures, equals it."""
    for v in ledger_values:
        if _close(round(v, token.decimals), token.value):
            return True
        if any(_close(_round_sig(v, k), token.value) for k in (1, 2, 3)):
            return True
    return False


def unsupported_numbers(text: str, lang: str, *, ledger_values: Iterable[float]) -> list[str]:
    known = list(ledger_values)
    return [t.raw for t in extract_numbers(text, lang) if not is_supported(t, known)]


# Numbers spelled out in words slip past the digit checks above, and past the Arabic digit
# rendering, so an answer must write them as digits. "One" and its kin are left out: they
# are as often a pronoun or an article as a count.
_EN_WORDS = (
    "zero|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|"
    "fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty|forty|fifty|sixty|seventy|"
    "eighty|ninety|hundreds?|thousands?|millions?|billions?"
)
_AR_WORDS = (
    "(?:ثلاث|أربع|اربع|خمس|ست|سبع|ثمان|تسع)(?:مائة|مئة)|"
    "صفر|اثنان|اثنين|اثنتان|اثنتين|ثلاث|ثلاثة|أربع|اربع|أربعة|اربعة|خمس|خمسة|ستة|سبع|سبعة|"
    "ثمان|ثماني|ثمانية|تسع|تسعة|عشر|عشرة|إحدى عشرة|أحد عشر|عشرون|عشرين|ثلاثون|ثلاثين|"
    "أربعون|أربعين|اربعين|خمسون|خمسين|ستون|ستين|سبعون|سبعين|ثمانون|ثمانين|تسعون|تسعين|"
    "مائة|مئة|مئتان|مئتين|مائتين|مئات|ألف|الف|ألفا|ألفان|ألفين|آلاف|الاف|مليون|"
    "ملايين|مليونا|مليار|مليارات"
)
_WORD_PATTERNS: dict[str, re.Pattern[str]] = {
    "en": re.compile(rf"(?<!\w)(?:{_EN_WORDS})(?!\w)", re.IGNORECASE),
    "ar": re.compile(rf"(?<!\w)(?:و|ب|ل|ال|وال|بال|لل)?(?:{_AR_WORDS})(?!\w)"),
    "fr": re.compile(
        r"(?<!\w)(?:vingt|trente|quarante|cinquante|soixante|(?<!pour )cents?|mille|"
        r"millions?|milliards?)(?!\w)",
        re.IGNORECASE,
    ),
    "de": re.compile(
        r"(?<!\w)(?:(?:ein|zwei|drei|vier|fünf|sechs|sieben|acht|neun|zehn)?"
        r"(?:hundert|tausend)|zwanzig|dreißig|vierzig|fünfzig|sechzig|siebzig|achtzig|"
        r"neunzig|millionen?|milliarden?)(?!\w)",
        re.IGNORECASE,
    ),
    "it": re.compile(
        r"(?<!\w)(?:venti|trenta|quaranta|cinquanta|sessanta|settanta|ottanta|novanta|"
        r"(?<!per )cento|mille|mila|milion[ei]|miliard[oi])(?!\w)",
        re.IGNORECASE,
    ),
}


_NEIGHBOUR_BEFORE = re.compile(r"(\w+)\s+$")
_NEIGHBOUR_AFTER = re.compile(r"^\s+(\w+)")


def _in_a_name(text: str, m: re.Match[str], context: str) -> bool:
    """A number word quoted with the same neighbour the context gives it is part of a name,
    such as the Ring Road's "نفق عشرة" (Tunnel Ten), not a count written out."""
    word = m.group(0)
    before = _NEIGHBOUR_BEFORE.search(text[: m.start()])
    after = _NEIGHBOUR_AFTER.search(text[m.end() :])
    pairs = []
    if before:
        # An Arabic neighbour may carry a clinging prefix (بنفق) that the context lacks.
        prev = before.group(1)
        pairs += [f"{p} {word}" for p in (prev, prev[1:], prev[2:]) if len(p) >= 2]
    if after:
        pairs.append(f"{word} {after.group(1)}")
    folded = context.casefold()
    return any(p.casefold() in folded for p in pairs)


def number_words(text: str, lang: str, context: str = "") -> list[str]:
    """Numbers written out in words, which an answer must write in digits instead. A word
    that is part of a name the context holds is left alone."""
    pattern = _WORD_PATTERNS.get("ar" if lang.startswith("ar") else lang)
    if not pattern:
        return []
    return [m.group(0) for m in pattern.finditer(text) if not _in_a_name(text, m, context)]
