"""Jet fire from a leak of flammable gas, point-source screening model.

Sources
- [YB] TNO Yellow Book (2005) Eq. 6.59: fraction of heat radiated
  F_s = 0.21 exp(-0.00323 u_j) + 0.11, u_j the jet exit velocity in m/s.
- [OCA] US EPA OCA Guidance (2009) Appendix D Eq. D-22: point source
  q = f m Hc tau / (4 pi x^2). Applying it to a jet with F_s from [YB] is a screening
  combination, not a published jet-fire method; results are labelled as such.
"""

from __future__ import annotations

import math

from aegis.physics.common import distance_to_threshold
from aegis.physics.pool_fire import transmissivity, water_vapour_pressure
from aegis.physics.types import HazardResult, ZoneLevel, ZoneRing

MODEL = "jet_fire_point_source"
HC_J_KG: dict[str, float] = {
    "methane": 50.0e6,  # [YB] sec. 6.6.2 worked example
    "propane": 46.333e6,  # [OCA] Exhibit C-1
    "lpg": 46.333e6,
}
THRESHOLDS_KW_M2: tuple[tuple[ZoneLevel, float], ...] = (
    ("red", 10.0),
    ("orange", 5.0),
    ("yellow", 2.0),
)
REFERENCES = [
    "TNO Yellow Book CPR 14E (2005), Eq. 6.59",
    "US EPA RMP Offsite Consequence Analysis Guidance (2009), Appendix D, Eq. D-22",
]


def radiated_fraction(exit_velocity_m_s: float) -> float:
    return 0.21 * math.exp(-0.00323 * exit_velocity_m_s) + 0.11


def jet_fire(
    fuel: str,
    *,
    release_rate_kg_s: float,
    exit_velocity_m_s: float | None,
    ambient_temp_k: float,
    rel_humidity_pct: float,
) -> HazardResult:
    hc = HC_J_KG[fuel]
    assumptions = [
        "Point-source model: radiation spreads evenly from one point at the leak.",
        "Screening estimate. It does not replace an on-site hazardous-materials assessment.",
    ]
    if exit_velocity_m_s is None:
        fs = radiated_fraction(0.0)
        assumptions.append(
            f"Exit velocity unknown: radiated fraction {fs:.2f}, the upper end of the "
            "Yellow Book correlation (conservative)."
        )
    else:
        fs = radiated_fraction(exit_velocity_m_s)
    power_w = fs * release_rate_kg_s * hc
    pw = water_vapour_pressure(ambient_temp_k, rel_humidity_pct)

    def flux_kw(x: float) -> float:
        return power_w * transmissivity(pw, x) / (4 * math.pi * x * x) / 1000.0

    zones = []
    for level, threshold in THRESHOLDS_KW_M2:
        d = distance_to_threshold(flux_kw, threshold, r_min=1.0, r_max=10_000.0)
        zones.append(
            ZoneRing(
                level=level,
                threshold=threshold,
                threshold_unit="kW/m2",
                distance_m=round(d if d is not None else 0.0, 1),
            )
        )
    if fuel == "lpg":
        assumptions.append("LPG modelled with the heat of combustion of propane (EPA OCA).")
    return HazardResult(
        model=MODEL,
        hazard_class="pressurised_gas",
        inputs={
            "fuel": fuel,
            "release_rate_kg_s": release_rate_kg_s,
            "exit_velocity_m_s": exit_velocity_m_s if exit_velocity_m_s is not None else "unknown",
            "ambient_temp_k": ambient_temp_k,
            "rel_humidity_pct": rel_humidity_pct,
        },
        outputs={"radiated_fraction": round(fs, 4), "radiated_power_mw": round(power_w / 1e6, 1)},
        zones=zones,
        assumptions=assumptions,
        references=REFERENCES,
        screening=True,
    )
