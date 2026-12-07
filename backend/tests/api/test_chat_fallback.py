"""The offline answers: right topic, the reader's language, and never the same words twice."""

from typing import Any

from aegis.api.chat import _distance, _place, fallback


def _state() -> dict[str, Any]:
    return {
        "record": {
            "substance": {"value": "gasoline", "status": "confirmed"},
            "un_number": {"value": "1203", "status": "confirmed"},
            "place": {"value": "Nafaq 10", "status": "confirmed"},
            "casualties_reported": {"value": None, "status": "unknown"},
        },
        "exposure": {
            "zones": [
                {"level": "red", "population_low": 569, "population_high": 1500},
                {"level": "yellow", "population_low": 1584, "population_high": 4176},
            ]
        },
        "medical": {
            "casualties_planned": 0,
            "assignments": [
                {
                    "name": "مستشفى الشروق",
                    "name_en": "El Shorouk Hospital",
                    "patients": 0,
                    "travel_time_s": 180,
                },
                {"name": "OSM node 687745925", "patients": 0, "travel_time_s": 240},
            ],
        },
    }


def test_casualty_question_is_answered_with_casualties_not_hospitals() -> None:
    out = fallback(_state(), "How many people are affected?", "en")
    assert out["response"].startswith("No casualties reported yet.")
    assert "1,584 to 4,176 people" in out["response"]
    assert "record.casualties_reported" in out["sources"]


def test_hospital_names_follow_the_reader_and_unnamed_ones_are_labelled() -> None:
    en = fallback(_state(), "Which hospitals are ready?", "en")["response"]
    assert "El Shorouk Hospital" in en
    assert "An unnamed hospital" in en
    assert "OSM" not in en
    ar = fallback(_state(), "ما المستشفيات الجاهزة؟", "ar")["response"]
    assert "مستشفى الشروق" in ar
    assert "٣ دقائق" in ar


def test_substance_is_translated() -> None:
    assert "Benzin" in fallback(_state(), "Welcher Stoff?", "de")["response"]
    assert "essence" in fallback(_state(), "Quelle substance ?", "fr")["response"]
    assert "gasoline" not in fallback(_state(), "ما المادة؟", "ar")["response"]


def test_an_unidentified_substance_is_said_plainly() -> None:
    state = _state()
    del state["record"]["substance"], state["record"]["un_number"]
    english = fallback(state, "What substance is it?", "en")["response"]
    arabic = fallback(state, "ما المادة؟", "ar")["response"]
    assert "not identified yet" in english
    assert "unknown" not in english
    assert "لم تُحدَّد المادة بعد" in arabic
    assert "غير متوفر" not in arabic


def test_plural_hospital_words_reach_the_hospital_answer() -> None:
    assert "El Shorouk" in fallback(_state(), "Quels hôpitaux ?", "fr")["response"]
    assert "El Shorouk" in fallback(_state(), "Welche Krankenhäuser?", "de")["response"]


def test_a_repeated_question_gets_new_words() -> None:
    for lang, q in (("en", "How many people are affected?"), ("ar", "كم عدد المصابين؟")):
        first = fallback(_state(), q, lang)["response"]
        history = [{"role": "user", "content": q}, {"role": "assistant", "content": first}]
        second = fallback(_state(), q, lang, history)["response"]
        assert second != first


def test_distances_and_coordinates_read_naturally_in_each_language() -> None:
    assert _distance(62.4, "en") == "62 m"
    assert _distance(10000, "en") == "10 km"
    assert _distance(1500, "de") == "1,5 km"
    assert _distance(10000, "ar") == "10 كم"
    record = {"location": {"value": {"lat": 30.105, "lon": 31.205}}}
    assert _place(record, "?", "en") == "30.1050° N, 31.2050° E"
    assert _place(record, "?", "fr") == "30,1050° N; 31,2050° E"
    assert _place(record, "?", "ar") == "30٫1050° ش، 31٫2050° ق"
