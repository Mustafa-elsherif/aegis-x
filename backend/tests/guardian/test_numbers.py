import pytest

from aegis.guardian.numbers import (
    extract_numbers,
    extract_times,
    number_words,
    unsupported_numbers,
)


def values(text: str, lang: str) -> list[float]:
    return [t.value for t in extract_numbers(text, lang)]


def test_arabic_indic_digits() -> None:
    assert values("أغلق الطريق على بعد ١٥٠ متر", "ar") == [150.0]
    assert values("على بعد ۱۵۰ متر", "ar") == [150.0]


def test_arabic_decimal_and_thousands_separators() -> None:
    assert values("حمولة ١٥٬٠٠٠ لتر ومسافة ٢٫٥ كم", "ar") == [15000.0, 2.5]


def test_arabic_text_with_western_digits_and_prefix() -> None:
    assert values("نحو 15,000 لتر و2.5 كم", "ar") == [15000.0, 2.5]


def test_english_separators() -> None:
    assert values("15,000 litres over 2.5 km.", "en") == [15000.0, 2.5]


@pytest.mark.parametrize("sep", [" ", " ", " "])
def test_french_separators(sep: str) -> None:
    assert values(f"15{sep}000 litres sur 2,5 km", "fr") == [15000.0, 2.5]


@pytest.mark.parametrize("lang", ["de", "it"])
def test_german_italian_separators(lang: str) -> None:
    assert values("15.000 Liter, 2,5 km", lang) == [15000.0, 2.5]


def test_identifiers_are_not_numbers() -> None:
    assert values("UN1203 under AEGL-3, see report R-014", "en") == []


def test_times_are_separate_tokens() -> None:
    assert extract_times("Fire reported at 18:08, ١٨:١٥ second call") == ["18:08", "18:15"]
    assert values("Fire reported at 18:08", "en") == []


def test_unsupported_number_is_reported() -> None:
    text = "Close the road 41 m from the tanker; 300 vehicles may enter."
    assert unsupported_numbers(text, "en", ledger_values=[41.37, 2.0]) == ["300"]


def test_number_rounded_for_display_is_supported() -> None:
    assert unsupported_numbers("about 1,200 m", "en", ledger_values=[1234.0]) == []
    assert unsupported_numbers("about 1,300 m", "en", ledger_values=[1234.0]) == ["1,300"]


def test_arabic_number_matches_ledger_value() -> None:
    text = "منطقة الخطر ٤١ متر"
    assert unsupported_numbers(text, "ar", ledger_values=[41.37]) == []
    assert unsupported_numbers(text, "ar", ledger_values=[45.0]) == ["٤١"]


def test_english_number_words_are_found() -> None:
    found = number_words("Node six hundred eighty-seven thousand, two roads.", "en")
    assert found == ["six", "hundred", "eighty", "seven", "thousand", "two"]


def test_one_and_ordinary_words_are_not_numbers() -> None:
    assert number_words("One road is closed; someone often waits at the tent.", "en") == []


def test_arabic_number_words_are_found_with_prefixes() -> None:
    found = number_words("العقدة ستمائة وسبعة وثمانين ألفا", "ar")
    assert found == ["ستمائة", "وسبعة", "وثمانين", "ألفا"]


def test_egyptian_everyday_words_are_not_numbers() -> None:
    assert number_words("الست دي شربت مية", "ar-EG") == []


def test_percent_is_not_a_spelled_number() -> None:
    assert number_words("50 pour cent", "fr") == []
    assert number_words("il 50 per cento", "it") == []
    assert number_words("vierhundert Menschen", "de") == ["vierhundert"]


def test_a_number_word_inside_a_place_name_from_the_context_is_allowed() -> None:
    context = "place: الطريق الدائري أعلى نفق عشرة، دائرة الوراق"
    assert number_words("اشتعل الحريق أعلى نفق عشرة على الدائري.", "ar", context) == []
    assert number_words("وقع الحادث بنفق عشرة.", "ar", context) == []
    assert number_words("Fire above Tunnel Ten.", "en", "place: Tunnel Ten, Warraq") == []


def test_the_same_word_as_a_count_is_still_caught() -> None:
    context = "place: الطريق الدائري أعلى نفق عشرة، دائرة الوراق"
    assert number_words("أصيب عشرة أشخاص أعلى نفق عشرة.", "ar", context) == ["عشرة"]
    assert number_words("Ten people were hurt.", "en", "place: Tunnel Ten") == ["Ten"]
