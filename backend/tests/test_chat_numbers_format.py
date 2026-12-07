"""Counts in chat answers carry the reader's thousands separator and digits."""

from __future__ import annotations

import pytest

from aegis.api.chat import format_numbers


@pytest.mark.parametrize(
    ("lang", "text", "expected"),
    [
        ("en", "The cordon puts 4176 at risk.", "The cordon puts 4,176 at risk."),
        ("en", "From 569 to 126986 people.", "From 569 to 126,986 people."),
        ("en", "Already grouped: 4,176 and 1,500.", "Already grouped: 4,176 and 1,500."),
        ("en", "An area of 12345.6 m2.", "An area of 12,345.6 m2."),
        ("fr", "4176 habitants", "4 176 habitants"),
        ("de", "4176 Einwohner, 1234,5 m", "4.176 Einwohner, 1.234,5 m"),
        ("it", "4176 residenti", "4.176 residenti"),
        ("ar", "يتعرض 4176 مقيمًا للخطر", "يتعرض ٤٬١٧٦ مقيمًا للخطر"),
        ("ar", "يتعرض ٤١٧٦ مقيمًا، والمسافة 1.5 كم", "يتعرض ٤٬١٧٦ مقيمًا، والمسافة ١٫٥ كم"),
        ("ar-EG", "٤٬١٧٦ مقيم", "٤٬١٧٦ مقيم"),
    ],
)
def test_counts_are_grouped_for_the_reader(lang: str, text: str, expected: str) -> None:
    assert format_numbers(text, lang) == expected


@pytest.mark.parametrize(
    ("lang", "text"),
    [
        ("en", "Gasoline (UN 1203), code UN1203, AEGL-3."),
        ("fr", "Essence (ONU 1203)."),
        ("en", "Reported at 14:30 on 2026-03-14, in 2026."),
        ("en", "Short numbers stay: 5 hospitals, 569 people, 1.5 km."),
    ],
)
def test_codes_dates_times_and_years_stay_as_written(lang: str, text: str) -> None:
    assert format_numbers(text, lang) == text


def test_arabic_un_number_keeps_its_digits_ungrouped() -> None:
    out = format_numbers("المادة: بنزين (رقم الأمم المتحدة 1203).", "ar")
    assert out == "المادة: بنزين (رقم الأمم المتحدة ١٢٠٣)."
