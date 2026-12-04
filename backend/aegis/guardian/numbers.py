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
