"""Typed state of one incident run."""

from __future__ import annotations

from datetime import datetime
from enum import StrEnum
from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, Field

from aegis.physics.types import HazardClass, HazardResult, ZoneLevel
from aegis.state.facts import Fact

Lang = Literal["ar", "en", "fr", "de", "it"]
Channel = Literal["call", "field", "social", "official"]
GateStatus = Literal["pass", "return", "block"]


class Report(BaseModel):
    model_config = ConfigDict(frozen=True)

    text: str = Field(min_length=1, max_length=4000)
    lang: Lang = "ar"
    channel: Channel = "call"
    received_at: datetime
    lat: float | None = Field(default=None, ge=-90, le=90)
    lon: float | None = Field(default=None, ge=-180, le=180)
    # A photo uploaded through POST /photos, read by the vision agent.
    photo_id: str | None = Field(default=None, pattern=r"^[0-9a-f]{32}$")


class LatLon(BaseModel):
    model_config = ConfigDict(frozen=True)

    lat: float
    lon: float


def _unknown[T](reason: str = "not yet assessed") -> Fact[T]:
    return Fact[T].unknown(reason)


class IncidentRecord(BaseModel):
    model_config = ConfigDict(frozen=True)

    location: Fact[LatLon] = Field(default_factory=lambda: _unknown())
    place: Fact[str] = Field(default_factory=lambda: _unknown())
    incident_class: Fact[HazardClass] = Field(default_factory=lambda: _unknown())
    substance: Fact[str] = Field(default_factory=lambda: _unknown())
    un_number: Fact[str] = Field(default_factory=lambda: _unknown())
    quantity_m3: Fact[float] = Field(default_factory=lambda: _unknown())
    quantity_kg: Fact[float] = Field(default_factory=lambda: _unknown())
    casualties_reported: Fact[int] = Field(default_factory=lambda: _unknown())
    vehicles_involved: Fact[int] = Field(default_factory=lambda: _unknown())
    time_reported: Fact[str] = Field(default_factory=lambda: _unknown())


class Conditions(BaseModel):
    """Weather and derived stability used by the hazard models."""

    model_config = ConfigDict(frozen=True)

    observed_at: datetime
    temperature_c: float
    relative_humidity_pct: float
    wind_speed_m_s: float
    wind_from_deg: float
    cloud_cover_pct: float
    is_day: bool
    solar_altitude_deg: float
    stability: Literal["A", "B", "C", "D", "E", "F"]
    source: str
    source_url: str
    ledger_id: str


class GeoZone(BaseModel):
    """One zone of one model. Cordon zones close roads; advisory zones (smoke) ask people
    to stay indoors."""

    model_config = ConfigDict(frozen=True)

    model: str
    hazard_class: HazardClass
    kind: Literal["cordon", "advisory"]
    level: ZoneLevel
    threshold: float
    threshold_unit: str
    distance_m: float | None
    polygon: list[tuple[float, float]]  # (lon, lat), closed ring not repeated


class HazardAssessment(BaseModel):
    model_config = ConfigDict(frozen=True)

    source: LatLon
    results: list[HazardResult]
    zones: list[GeoZone]
    ledger_ids: list[str]
    notes: list[str] = []


class ZoneExposure(BaseModel):
    model_config = ConfigDict(frozen=True)

    model: str
    kind: Literal["cordon", "advisory"]
    level: ZoneLevel
    population_low: float
    population_central: float
    population_high: float
    facilities: list[dict[str, str | float]]
    closed_roads: list[str]
    closed_edge_count: int


class Exposure(BaseModel):
    model_config = ConfigDict(frozen=True)

    zones: list[ZoneExposure]
    blocked_edges: list[int]
    ledger_id: str


class HospitalAssignment(BaseModel):
    model_config = ConfigDict(frozen=True)

    hospital_id: str
    name: str
    lat: float
    lon: float
    patients: int
    travel_time_s: float
    burn_capable: bool | None
    capacity: int
    capacity_source: str
    name_en: str = ""


class MedicalPlan(BaseModel):
    model_config = ConfigDict(frozen=True)

    casualties_planned: int
    casualties_basis: str
    assignments: list[HospitalAssignment]
    unassigned: int
    ledger_id: str
    notes: list[str] = []


class Verdict(BaseModel):
    model_config = ConfigDict(frozen=True)

    gate: Literal["gate1", "gate2", "gate3"]
    status: GateStatus
    attempt: int
    reasons: list[str]
    checked_ids: list[str]


class CounterfactualPlan(BaseModel):
    model_config = ConfigDict(frozen=True)

    rank: int
    intervention: str
    description: str
    vehicles_entering_red: int
    population_in_orange_low: int
    population_in_orange_high: int
    minutes_to_definitive_care: float
    secondary_transfers: int
    score: float
    ledger_id: str


class IncidentActionPlan(BaseModel):
    model_config = ConfigDict(frozen=True)

    incident_id: str
    timestamp: str
    closures: list[dict[str, Any]]
    detours: list[dict[str, Any]]
    response_routes: list[dict[str, Any]]
    sector_assignments: list[dict[str, Any]]
    weather_summary: str
    resources: dict[str, int]
    command: dict[str, str]
    notes: list[str]
    ledger_id: str


class AlertAudience(StrEnum):
    commander = "commander"
    public = "public"


class AlertChannel(StrEnum):
    brief = "brief"
    sms = "sms"
    push = "push"
    social = "social"


class AlertMessage(BaseModel):
    model_config = ConfigDict(frozen=True)

    audience: AlertAudience
    channel: AlertChannel
    lang: str
    subject: str
    body: str
    source_ledger_ids: list[str]


class CommunicationsPackage(BaseModel):
    model_config = ConfigDict(frozen=True)

    commander_brief: list[AlertMessage]
    public_alerts: list[AlertMessage]
    ledger_id: str
