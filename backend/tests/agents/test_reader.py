"""What the rules read out of a report, and what they leave alone."""

from __future__ import annotations

from typing import Any

import pytest

from aegis.agents.reader import number, read


def values(text: str) -> dict[str, Any]:
    return {field: reading.value for field, reading in read(text).items()}


@pytest.mark.parametrize(
    ("text", "injured"),
    [
        ("About 20 people injured.", 20),
        ("20 injured, 3 dead", 20),
        ("there are twenty-five people hurt here", 25),
        ("Injured: 12", 12),
        ("15 to 20 passengers were badly burned", 20),
        ("two men are wounded", 2),
        ("في حوالي ٢٠ مصاب على الكوبري", 20),
        ("عدد المصابين 14", 14),
        ("خمسة وعشرين مصاب", 25),
        ("إصابة 7 أشخاص", 7),
        ("فيه عشرين شخص مصابين", 20),
        ("من 10 إلى 15 جريح", 15),
        ("une vingtaine de voitures, 8 blessés", 8),
        ("12 Verletzte auf der Brücke", 12),
        ("ci sono 9 feriti", 9),
    ],
)
def test_injured_people(text: str, injured: int) -> None:
    assert values(text)["casualties_reported"] == injured


@pytest.mark.parametrize(
    "text",
    [
        "Three people died",
        "8 قتلى",
        "People are injured, no idea how many",
        "فيه ناس مصابة",
        "20 cars in the queue",
        "fire at number 20",
    ],
)
def test_no_count_of_injured_is_made_up(text: str) -> None:
    assert "casualties_reported" not in read(text)


@pytest.mark.parametrize(
    ("text", "field", "amount"),
    [
        ("carrying 30,000 litres of diesel", "quantity_m3", 30.0),
        ("carrying 30 thousand litres of diesel", "quantity_m3", 30.0),
        ("a 45 m3 tank", "quantity_m3", 45.0),
        ("محملة ٣٠ ألف لتر سولار", "quantity_m3", 30.0),
        ("حوالي 15 متر مكعب", "quantity_m3", 15.0),
        ("25 tonnes of chlorine", "quantity_kg", 25_000.0),
        ("٢٥ طن كلور", "quantity_kg", 25_000.0),
        ("500 kg of propane", "quantity_kg", 500.0),
    ],
)
def test_amounts(text: str, field: str, amount: float) -> None:
    assert values(text)[field] == pytest.approx(amount)


def test_the_weight_of_a_truck_is_not_its_load() -> None:
    assert "quantity_kg" not in read("a 20 ton truck hit the barrier")


@pytest.mark.parametrize(
    ("text", "kind"),
    [
        ("A diesel tanker is on fire", "flammable_liquid_fire"),
        ("عربية بنزين بتولع", "flammable_liquid_fire"),
        ("Chlorine is leaking from a tank", "toxic_release"),
        ("تسرب غاز الكلور", "toxic_release"),
        ("A butane truck is burning", "pressurised_gas"),
        ("Big explosion in the station", "explosion"),
        ("Smoke over a warehouse", "large_fire_smoke"),
        ("Bus crash, 12 injured", "mass_casualty"),
    ],
)
def test_the_kind_of_incident(text: str, kind: str) -> None:
    assert values(text)["incident_class"] == kind


def test_a_denied_word_is_not_a_fact() -> None:
    assert "incident_class" not in read("The tanker overturned, there is no fire")
    assert "incident_class" not in read("العربية اتقلبت بس مفيش نار")


def test_time_vehicles_and_quotes() -> None:
    found = read("Crash at 16:40, 6 cars involved and 3 people hurt")
    assert found["time"].value == "16:40"
    assert found["vehicles_involved"].value == 6
    assert found["casualties_reported"].quote == "3 people hurt"


def test_an_empty_report_reads_as_nothing() -> None:
    assert read("Something happened near the station") == {}


@pytest.mark.parametrize(
    ("text", "value"), [("1,200", 1200), ("fifty two", 52), ("خمسة وعشرين", 25), ("a dozen", 12)]
)
def test_numbers(text: str, value: float) -> None:
    assert number(text) == value
