"""Result types shared by every hazard model."""

from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator

ZoneLevel = Literal["red", "orange", "yellow"]
HazardClass = Literal[
    "flammable_liquid_fire",
    "pressurised_gas",
    "explosion",
    "toxic_release",
    "large_fire_smoke",
    "mass_casualty",
]
_LEVEL_ORDER: dict[str, int] = {"red": 0, "orange": 1, "yellow": 2}


class ZoneRing(BaseModel):
    """One threat zone. Circular models set `distance_m`; plume models also set
    `polygon_local`, vertices as (east_m, north_m) from the source."""

    model_config = ConfigDict(frozen=True)

    level: ZoneLevel
    threshold: float = Field(gt=0)
    threshold_unit: str
    distance_m: float | None = Field(default=None, ge=0)
    polygon_local: list[tuple[float, float]] | None = None


class HazardResult(BaseModel):
    model_config = ConfigDict(frozen=True)

    model: str
    hazard_class: HazardClass
    inputs: dict[str, float | str]
    outputs: dict[str, float]
    zones: list[ZoneRing]
    assumptions: list[str]
    references: list[str]
    screening: bool

    @field_validator("zones")
    @classmethod
    def _inner_to_outer(cls, zones: list[ZoneRing]) -> list[ZoneRing]:
        return sorted(zones, key=lambda z: _LEVEL_ORDER[z.level])
