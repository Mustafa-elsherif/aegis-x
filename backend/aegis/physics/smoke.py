"""Smoke from a large fire: ground-level fine-particle (PM2.5) footprint.

The fire is a continuous source of soot at ground level whose hot plume rises, spread by
the Gaussian plume in `dispersion`.

- Plume rise: TNO Yellow Book (2005) sec. 4.5.4.2, Briggs (1969): trajectory
  h(x) = 1.60 F^(1/3) x^(2/3) / u (Eq. 4.88); final-rise distance for classes A-D
  x_r = 49 F^(5/8) for F <= 55, 119 F^(2/5) above (Eq. 4.90); for E-F x_r = 87 u
  (Eq. 4.91); in A-D the rise must not exceed the stable-class rise (p. 4.84).
  The buoyancy flux F = g b^2 u_o (1 - rho_o/rho_a) (Eq. 4.89) is written for a fire as
  F = g Q_c / (pi rho_a c_p T_a), with Q_c the convective heat release (derived).
- Convective share 0.65: pool-fire radiative fraction about 0.35 (NIST NISTIR 7013,
  heptane and toluene pools).
- Heat of combustion 40.15 MJ/kg: benzene (Yellow Book sec. 6.6.3), used as a low
  (conservative) proxy for liquid hydrocarbon fuels.

Sources
- Soot yield 0.097 g/g: NIST NISTIR 7013 (Hamins, Maranghides, Mulholland), Table 6,
  Jet A spray fires. It is a measured value for a kerosene-like fuel, used as an estimate
  for hydrocarbon pool fires; pool-fire yields (Tewarson) could not be verified.
- Contours: US EPA 2024 PM2.5 Air Quality Index breakpoints (fact sheet, Feb 2024):
  Hazardous 225.5, Very Unhealthy 125.5, Unhealthy 55.5 ug/m3. These are 24-hour
  categories applied to a short plume; no 1-hour emergency PM2.5 threshold was found.
"""

from __future__ import annotations

import math
from collections.abc import Callable

from aegis.physics.common import G
from aegis.physics.dispersion import (
    MIN_WIND_M_S,
    Stability,
    briggs_sigmas,
    plume_concentration_g_m3,
    plume_footprint,
)
from aegis.physics.types import HazardResult, ZoneLevel, ZoneRing

MODEL = "smoke_pm25_gaussian_plume"
DEFAULT_SOOT_YIELD = 0.097
MAX_DISTANCE_M = 10_000.0
CONVECTIVE_FRACTION = 0.65
HEAT_OF_COMBUSTION_J_KG = 40.15e6
AIR_DENSITY = 1.2
AIR_CP = 1005.0  # J/(kg K), dry air
THRESHOLDS_UG_M3: tuple[tuple[ZoneLevel, float], ...] = (
    ("red", 225.5),
    ("orange", 125.5),
    ("yellow", 55.5),
)
REFERENCES = [
    "NIST NISTIR 7013 (Hamins et al.), Table 6: soot yield of Jet A spray fires",
    "US EPA 2024 AQI for Fine Particle Pollution, breakpoints",
    "Turner (1970) Eq. 3.2; ALOHA 5.4.4 Table 13 (Briggs 1973)",
    "TNO Yellow Book CPR 14E (2005), Eqs. 4.88-4.91 (Briggs 1969 plume rise)",
]


def buoyancy_flux(heat_release_w: float, ambient_temp_k: float) -> float:
    """m4/s3, from the convective heat release of the fire."""
    q_c = CONVECTIVE_FRACTION * heat_release_w
    return G * q_c / (math.pi * AIR_DENSITY * AIR_CP * ambient_temp_k)


def plume_rise_m(x: float, *, flux: float, u: float, stability: Stability) -> float:
    """Rise of the plume centre at downwind distance x. Yellow Book Eqs. 4.88-4.91."""

    def trajectory(d: float) -> float:
        return 1.60 * math.cbrt(flux) * math.pow(d, 2 / 3) / u

    stable_final = trajectory(87.0 * u)
    if stability in ("E", "F"):
        final = stable_final
    else:
        xr = 49.0 * math.pow(flux, 5 / 8) if flux <= 55 else 119.0 * math.pow(flux, 2 / 5)
        final = min(trajectory(xr), stable_final)
    return float(min(trajectory(x), final))


def _last_crossing(effect: Callable[[float], float], threshold: float) -> float:
    """Farthest distance where `effect` still reaches `threshold` (0 if never). The
    effect may rise and then fall, so a log-spaced scan finds the last crossing first."""
    xs = [math.pow(MAX_DISTANCE_M, i / 400) for i in range(401)]
    above = [effect(x) >= threshold for x in xs]
    if not any(above):
        return 0.0
    last = max(i for i, a in enumerate(above) if a)
    if last == len(xs) - 1:
        return MAX_DISTANCE_M
    lo, hi = xs[last], xs[last + 1]
    while hi - lo > 0.5:
        mid = 0.5 * (lo + hi)
        lo, hi = (mid, hi) if effect(mid) >= threshold else (lo, mid)
    return lo


def smoke_plume(
    *,
    fuel_burning_rate_kg_s: float,
    wind_speed_m_s: float,
    wind_from_deg: float,
    stability: Stability,
    urban: bool,
    ambient_temp_k: float,
    soot_yield: float = DEFAULT_SOOT_YIELD,
) -> HazardResult:
    assumptions = [
        f"Soot yield {soot_yield:g} g per g of fuel; all soot counted as PM2.5 (estimate).",
        "The hot smoke rises (Briggs plume rise, Yellow Book); heat from a fuel with "
        "40.15 MJ/kg and 65% convective share (low estimate, so the rise is not overstated).",
        "Contours use the US EPA PM2.5 AQI categories Hazardous, Very Unhealthy and "
        "Unhealthy, which are defined for 24-hour averages.",
        "Screening estimate. It does not replace air-quality monitoring on site.",
    ]
    u = wind_speed_m_s
    if u < MIN_WIND_M_S:
        u = MIN_WIND_M_S
        assumptions.append("Wind below 1 m/s: 1 m/s used (model not valid in calm air).")
    q = fuel_burning_rate_kg_s * soot_yield * 1000.0
    flux = buoyancy_flux(fuel_burning_rate_kg_s * HEAT_OF_COMBUSTION_J_KG, ambient_temp_k)

    def height(x: float) -> float:
        return plume_rise_m(x, flux=flux, u=u, stability=stability)

    def centreline(x: float) -> float:
        sy, sz = briggs_sigmas(x, stability, urban=urban)
        return plume_concentration_g_m3(q, u=u, sigma_y=sy, sigma_z=sz, y=0.0, h=height(x))

    zones = []
    for level, ug in THRESHOLDS_UG_M3:
        threshold = ug * 1e-6
        distance = _last_crossing(centreline, threshold)
        zones.append(
            ZoneRing(
                level=level,
                threshold=ug,
                threshold_unit="ug/m3",
                distance_m=round(distance, 1),
                polygon_local=plume_footprint(
                    distance,
                    threshold,
                    q_g_s=q,
                    u=u,
                    stability=stability,
                    urban=urban,
                    wind_from_deg=wind_from_deg,
                    height_m=height,
                )
                if distance > 0
                else None,
            )
        )
    if any(z.distance_m == MAX_DISTANCE_M for z in zones):
        assumptions.append("At least one zone reaches the 10 km model limit; shown at 10 km.")
    return HazardResult(
        model=MODEL,
        hazard_class="large_fire_smoke",
        inputs={
            "fuel_burning_rate_kg_s": fuel_burning_rate_kg_s,
            "soot_yield": soot_yield,
            "wind_speed_m_s": wind_speed_m_s,
            "wind_speed_used_m_s": u,
            "wind_from_deg": wind_from_deg,
            "ambient_temp_k": ambient_temp_k,
            "stability": stability,
            "terrain": "urban" if urban else "rural",
        },
        outputs={
            "pm25_emission_g_s": round(q, 1),
            "buoyancy_flux_m4_s3": round(flux, 1),
            "final_plume_rise_m": round(height(MAX_DISTANCE_M), 1),
        },
        zones=zones,
        assumptions=assumptions,
        references=REFERENCES,
        screening=True,
    )
