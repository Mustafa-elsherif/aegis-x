"""Fireball from a boiling liquid expanding vapour explosion (BLEVE) of a pressurised
liquefied gas, solid-flame model.

Sources
- [ALOHA] ALOHA 5.4.4 Technical Documentation (2013), sec. 6.3: maximum diameter
  5.8 m^(1/3) (Roberts 1982); surface emissive power 350 kW/m2 scaled by heat of
  combustion relative to propane (AIChE 1994); sphere whose surface touches the ground.
- [OCA] US EPA RMP Offsite Consequence Analysis Guidance (2009), Appendix D: duration
  Eqs. D-31/D-32 (CCPS 1994); second-degree-burn distance Eq. D-36 with dose
  3,420,000 (W/m2)^(4/3) s, R = 0.4, tau = 1; heat of combustion Exhibit C-1.
- [YB] TNO Yellow Book (2005) Eq. 6.93: view factor (r/X)^2 for a target facing the sphere.
"""

from __future__ import annotations

import math

from aegis.physics.common import distance_to_threshold
from aegis.physics.pool_fire import transmissivity, water_vapour_pressure
from aegis.physics.types import HazardResult, ZoneLevel, ZoneRing

MODEL = "fireball_solid_flame"
HC_J_KG: dict[str, float] = {"propane": 46.333e6, "lpg": 46.333e6}  # [OCA] Exhibit C-1
HC_PROPANE = 46.333e6
SEP_PROPANE_W_M2 = 350e3  # [ALOHA] sec. 6.3.1
BURN_DOSE = 3_420_000.0  # (W/m2)^(4/3) s, [OCA] Eq. D-33
RADIATIVE_FRACTION_EPA = 0.4  # [OCA] p. D-22
THRESHOLDS_KW_M2: tuple[tuple[ZoneLevel, float], ...] = (
    ("red", 10.0),
    ("orange", 5.0),
    ("yellow", 2.0),
)
REFERENCES = [
    "NOAA ALOHA 5.4.4 Technical Documentation (2013), sec. 6.3",
    "US EPA RMP Offsite Consequence Analysis Guidance (2009), Appendix D, Eqs. D-31, D-32, D-36",
    "TNO Yellow Book CPR 14E (2005), Eq. 6.93",
]


def fireball_diameter_m(mass_kg: float) -> float:
    return 5.8 * math.cbrt(mass_kg)


def fireball_duration_s(mass_kg: float) -> float:
    if mass_kg < 30_000:
        return 0.45 * math.cbrt(mass_kg)
    return 2.6 * math.pow(mass_kg, 1 / 6)


def epa_burn_distance_m(fuel: str, mass_kg: float) -> float:
    """Distance from the fireball centre to a second-degree-burn dose. [OCA] Eq. D-36."""
    t = fireball_duration_s(mass_kg)
    q = math.pow(BURN_DOSE / t, 0.75)
    return math.sqrt(
        2.2 * RADIATIVE_FRACTION_EPA * HC_J_KG[fuel] * math.pow(mass_kg, 0.67) / (4 * math.pi * q)
    )


def fireball_view_factor(
    radius_m: float, *, centre_height_m: float, ground_distance_m: float
) -> float:
    """View factor from a sphere to a target facing it. [YB] Eq. 6.93."""
    distance_sq = centre_height_m**2 + ground_distance_m**2
    return min(1.0, radius_m**2 / distance_sq)


def fireball(
    fuel: str, *, mass_kg: float, ambient_temp_k: float, rel_humidity_pct: float
) -> HazardResult:
    hc = HC_J_KG[fuel]
    diameter = fireball_diameter_m(mass_kg)
    radius = diameter / 2
    duration = fireball_duration_s(mass_kg)
    sep = SEP_PROPANE_W_M2 * hc / HC_PROPANE
    pw = water_vapour_pressure(ambient_temp_k, rel_humidity_pct)

    def flux_kw(x: float) -> float:
        slant = math.hypot(radius, x) - radius
        tau = transmissivity(pw, max(slant, 1.0))
        view = fireball_view_factor(radius, centre_height_m=radius, ground_distance_m=x)
        return sep * view * tau / 1000.0

    zones = []
    for level, threshold in THRESHOLDS_KW_M2:
        d = distance_to_threshold(flux_kw, threshold, r_min=1.0, r_max=20_000.0)
        zones.append(
            ZoneRing(
                level=level,
                threshold=threshold,
                threshold_unit="kW/m2",
                distance_m=round(d if d is not None else radius, 1),
            )
        )
    assumptions = [
        "The whole quantity in the vessel is assumed to feed the fireball (worst case).",
        "Fireball modelled as a sphere touching the ground (ALOHA); target faces the fireball.",
        f"The fireball lasts about {duration:.0f} s; the zones use heat flux levels for "
        "60 s exposure and are therefore conservative.",
        "Screening estimate. It does not replace an on-site hazardous-materials assessment.",
    ]
    if fuel == "lpg":
        assumptions.append("LPG modelled with the heat of combustion of propane (EPA OCA).")
    return HazardResult(
        model=MODEL,
        hazard_class="pressurised_gas",
        inputs={
            "fuel": fuel,
            "mass_kg": mass_kg,
            "ambient_temp_k": ambient_temp_k,
            "rel_humidity_pct": rel_humidity_pct,
        },
        outputs={
            "fireball_diameter_m": round(diameter, 1),
            "fireball_duration_s": round(duration, 1),
            "surface_emissive_power_kw_m2": round(sep / 1000, 1),
            "second_degree_burn_distance_m": round(epa_burn_distance_m(fuel, mass_kg), 1),
        },
        zones=zones,
        assumptions=assumptions,
        references=REFERENCES,
        screening=True,
    )
