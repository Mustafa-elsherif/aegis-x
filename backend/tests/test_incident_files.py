"""Every reference-incident timeline must follow the schema and cite a source per line."""

from pathlib import Path
from typing import Literal

import pytest
import yaml
from pydantic import BaseModel, ConfigDict, HttpUrl

INCIDENTS = Path(__file__).resolve().parents[2] / "data" / "incidents"
EXPECTED = {"warraq-2026", "ramses-2019", "tleil-2021", "aqaba-2022", "majiya-2024"}
Confidence = Literal["official", "press", "conflicting"]


class Strict(BaseModel):
    model_config = ConfigDict(extra="forbid")


class Bilingual(Strict):
    en: str
    ar: str


class Location(Strict):
    lat: float
    lon: float
    description: Bilingual
    location_source_url: HttpUrl


class Entry(Strict):
    time: str
    fact: Bilingual
    source_url: HttpUrl
    confidence: Confidence


class Figure(Strict):
    name: str
    value: str
    source_url: HttpUrl
    confidence: Confidence
    note: str | None = None


class Incident(Strict):
    id: str
    title: Bilingual
    date: str
    timezone: str
    hazard_class: Literal[
        "flammable_liquid_fire",
        "pressurised_gas",
        "explosion",
        "toxic_release",
        "large_fire_smoke",
        "mass_casualty",
    ]
    first_report: int
    location: Location
    timeline: list[Entry]
    key_figures: list[Figure]


def load(path: Path) -> Incident:
    raw = yaml.safe_load(path.read_text(encoding="utf-8"))
    raw["hazard_class"] = raw.pop("class")
    return Incident.model_validate(raw)


def test_all_reference_incidents_present() -> None:
    assert {p.stem for p in INCIDENTS.glob("*.yaml")} == EXPECTED


@pytest.mark.parametrize("name", sorted(EXPECTED))
def test_incident_file_follows_schema(name: str) -> None:
    incident = load(INCIDENTS / f"{name}.yaml")
    assert incident.id == name
    assert len(incident.timeline) >= 5
    assert all(e.fact.ar.strip() and e.fact.en.strip() for e in incident.timeline)
    assert 0 <= incident.first_report < len(incident.timeline)
    # The evaluation sends this line as the first call: it must not name the class.
    first = incident.timeline[incident.first_report].fact.en.lower()
    assert incident.hazard_class.replace("_", " ") not in first


def test_warraq_load_is_recorded_as_conflicting() -> None:
    incident = load(INCIDENTS / "warraq-2026.yaml")
    conflicting = [e.fact.en.lower() for e in incident.timeline if e.confidence == "conflicting"]
    assert any("diesel" in f for f in conflicting)
    assert any("gasoline" in f or "petrol" in f or "benzine" in f for f in conflicting)
