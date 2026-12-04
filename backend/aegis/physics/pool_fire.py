"""Pool fire (burning spill of flammable liquid): solid-flame model.

Sources
- [YB] TNO, Methods for the calculation of physical effects ("Yellow Book"), CPR 14E,
  3rd ed. 2005, chapter 6: burning rate Eq. 6.66 and Table 6.5 (Babrauskas 1983); flame
  length Eqs. 6.12-6.14 (Thomas 1963, wind form); flame tilt Eqs. 6.68-6.70; flame drag
  Eq. 6.18-2; surface emissive power Eq. 6.19 (Mudan); transmissivity Eq. 6.29 (Bagster).
- [ALOHA] Jones et al., ALOHA 5.4.4 Technical Documentation, NOAA NOS OR&R 43 (2013):
  numerical view factor over the flame surface (pp. 77-79); water-vapour pressure
  (Thibodeaux, p. 69); thermal levels of concern 10, 5, 2 kW/m2 (p. 66); 200 m pool limit.
- [OCA] US EPA, Risk Management Program Guidance for Offsite Consequence Analysis
  (2009), p. 2-2: undiked spill spreads to a depth of 1 cm.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

import numpy as np

from aegis.physics.common import G, distance_to_threshold
from aegis.physics.types import HazardResult, ZoneLevel, ZoneRing

MODEL = "pool_fire_solid_flame"
SPILL_DEPTH_M = 0.01  # [OCA] p. 2-2
MAX_POOL_DIAMETER_M = 200.0  # [ALOHA] p. 77
SEP_MAX_W_M2 = 140e3  # [YB] Eq. 6.19
SEP_SOOT_W_M2 = 20e3  # [YB] Eq. 6.19
SEP_EXTINCTION_PER_M = 0.12  # [YB] Eq. 6.19
TRANSMISSIVITY_C = 2.02  # [YB] Eq. 6.29, (N/m2)^0.09 m^0.09
KINEMATIC_VISCOSITY_AIR = 1.5e-5  # m2/s, dry air near 20 C (standard property)
AIR_GAS_CONSTANT = 287.05  # J/(kg K)
ATMOSPHERIC_PRESSURE_PA = 101_325.0
THRESHOLDS_KW_M2: tuple[tuple[ZoneLevel, float], ...] = (
    ("red", 10.0),
    ("orange", 5.0),
    ("yellow", 2.0),
)
REFERENCES = [
    "TNO Yellow Book CPR 14E (2005), ch. 6, Eqs. 6.12-6.14, 6.18-2, 6.19, 6.29, 6.66-6.70",
    "NOAA ALOHA 5.4.4 Technical Documentation (2013), sec. 6.2, 6.3.3, 6.5",
    "US EPA RMP Offsite Consequence Analysis Guidance (2009), p. 2-2",
]


@dataclass(frozen=True)
class Fuel:
    burning_rate_inf: float  # kg/(m2 s), [YB] Table 6.5
    k_beta: float  # 1/m, [YB] Table 6.5
    proxy_note: str | None = None


FUELS: dict[str, Fuel] = {
    "gasoline": Fuel(0.055, 2.1),
    "kerosene": Fuel(0.039, 3.5),
    "benzene": Fuel(0.085, 2.7),
    "diesel": Fuel(
        0.039,
        3.5,
        "Diesel is modelled with kerosene burning-rate parameters (Yellow Book Table 6.5 "
        "does not list diesel; kerosene is the closest listed fuel).",
    ),
}


@dataclass(frozen=True)
class FlameGeometry:
    length_m: float
    tilt_rad: float
    base_diameter_m: float


def burning_rate(fuel: str, diameter_m: float) -> float:
    """Mass burning rate per area, kg/(m2 s). [YB] Eq. 6.66."""
    f = FUELS[fuel]
    return f.burning_rate_inf * (1.0 - math.exp(-f.k_beta * diameter_m))


def air_density(temp_k: float) -> float:
    return ATMOSPHERIC_PRESSURE_PA / (AIR_GAS_CONSTANT * temp_k)


def water_vapour_pressure(temp_k: float, rel_humidity_pct: float) -> float:
    """Partial pressure of water vapour, Pa. [ALOHA] p. 69 (Thibodeaux 1979)."""
    return 99.89 * (rel_humidity_pct / 100.0) * math.exp(21.66 - 5431.3 / temp_k)


def flame_geometry(
    m: float,
    diameter_m: float,
    wind_m_s: float,
    *,
    rho_air: float,
    nu_air: float = KINEMATIC_VISCOSITY_AIR,
) -> FlameGeometry:
    """Flame length (Thomas, wind form), tilt and drag. [YB] Eqs. 6.12-6.14, 6.68-6.70."""
    u_c = (G * m * diameter_m / rho_air) ** (1 / 3)
    u_star = max(wind_m_s / u_c, 1.0)
    length = diameter_m * 55.0 * (m / (rho_air * math.sqrt(G * diameter_m))) ** 0.67 * u_star**-0.21
    if wind_m_s <= 0:
        return FlameGeometry(length, 0.0, diameter_m)
    froude = wind_m_s**2 / (G * diameter_m)
    reynolds = wind_m_s * diameter_m / nu_air
    c = 0.666 * froude**0.333 * reynolds**0.117
    tilt = math.asin((math.sqrt(4 * c * c + 1) - 1) / (2 * c))
    drag = 1.5 * froude**0.069
    return FlameGeometry(length, tilt, diameter_m * max(drag, 1.0))


def surface_emissive_power(diameter_m: float) -> float:
    """W/m2, [YB] Eq. 6.19 (Mudan): smoke obscures large fires."""
    e = math.exp(-SEP_EXTINCTION_PER_M * diameter_m)
    return SEP_MAX_W_M2 * e + SEP_SOOT_W_M2 * (1 - e)


def transmissivity(vapour_pressure_pa: float, distance_m: float) -> float:
    """[YB] Eq. 6.29 (Bagster). Capped at 1."""
    return min(1.0, TRANSMISSIVITY_C * math.pow(vapour_pressure_pa * distance_m, -0.09))


def max_view_factor(
    radius_m: float,
    *,
    length_m: float,
    tilt_rad: float,
    distance_m: float,
    n_phi: int = 96,
    n_axial: int = 64,
) -> float:
    """Maximum view factor from a ground-level target to a tilted flame, by numerical
    integration over surface tiles as in [ALOHA] pp. 77-79. The flame is a sheared
    cylinder: horizontal circular sections of the pool radius whose centres follow the
    tilted axis, so the base stays on the pool ([YB] tilted-cylinder model). The flame
    leans towards the target (downwind, worst case). Returns sqrt(f1^2 + f2^2 + f3^2)
    over three orthogonal receiver orientations."""
    axis = np.array([math.sin(tilt_rad), 0.0, math.cos(tilt_rad)])
    dphi = 2 * math.pi / n_phi
    ds = length_m / n_axial
    phi = (np.arange(n_phi) + 0.5) * dphi
    s = (np.arange(n_axial) + 0.5) * ds
    pp, ss = np.meshgrid(phi, s)
    ring = np.stack([np.cos(pp), np.sin(pp), np.zeros_like(pp)], axis=-1)
    points = ss[..., None] * axis + radius_m * ring
    d_phi = radius_m * np.stack([-np.sin(pp), np.cos(pp), np.zeros_like(pp)], axis=-1)
    cross = np.cross(d_phi, np.broadcast_to(axis, d_phi.shape))
    area = np.linalg.norm(cross, axis=-1) * dphi * ds
    normal = cross / np.linalg.norm(cross, axis=-1, keepdims=True)
    outward = np.einsum("ijk,ijk->ij", normal, ring) > 0
    normal = np.where(outward[..., None], normal, -normal)
    target = np.array([distance_m, 0.0, 0.0])
    to_target = target - points
    r = np.linalg.norm(to_target, axis=-1)
    cos_surface = np.einsum("ijk,ijk->ij", normal, to_target) / r
    visible = cos_surface > 0
    totals = []
    for receiver in (
        np.array([-1.0, 0.0, 0.0]),
        np.array([0.0, 0.0, 1.0]),
        np.array([0.0, 1.0, 0.0]),
    ):
        cos_receiver = np.einsum("ijk,k->ij", -to_target, receiver) / r
        ok = visible & (cos_receiver > 0)
        totals.append(np.sum(cos_surface * cos_receiver * area / (math.pi * r**2), where=ok))
    return float(math.sqrt(sum(t * t for t in totals)))


def heat_flux_at(
    distance_m: float,
    *,
    diameter_m: float,
    sep_w_m2: float,
    length_m: float,
    tilt_rad: float,
    vapour_pressure_pa: float,
) -> float:
    """Heat flux at a ground-level target, W/m2, distance from pool centre. A target
    under the tilted flame (within its ground footprint) is engulfed and receives the
    full surface emissive power."""
    if distance_m <= diameter_m / 2 + length_m * math.sin(tilt_rad):
        return sep_w_m2
    view = max_view_factor(
        diameter_m / 2, length_m=length_m, tilt_rad=tilt_rad, distance_m=distance_m
    )
    return sep_w_m2 * view * transmissivity(vapour_pressure_pa, distance_m)


def pool_fire(
    fuel: str,
    *,
    volume_m3: float,
    confinement_width_m: float | None,
    wind_speed_m_s: float,
    ambient_temp_k: float,
    rel_humidity_pct: float,
) -> HazardResult:
    FUELS[fuel]  # unknown fuels raise KeyError before any work
    assumptions: list[str] = [
        f"Spill spreads to {SPILL_DEPTH_M * 100:.0f} cm depth (EPA OCA guidance).",
        "Flame tilted downwind towards the target; distances are the downwind (worst) case "
        "and are drawn as circles around the pool centre.",
        "Surface emissive power from the Mudan correlation (Yellow Book Eq. 6.19).",
        "Screening estimate. It does not replace an on-site hazardous-materials assessment.",
    ]
    note = FUELS[fuel].proxy_note
    if note:
        assumptions.append(note)
    area = volume_m3 / SPILL_DEPTH_M
    diameter = math.sqrt(4 * area / math.pi)
    length_on_road = None
    if confinement_width_m is not None:
        length_on_road = area / confinement_width_m
        assumptions.append(
            f"Pool confined by the road width ({confinement_width_m:.0f} m): "
            f"{length_on_road:.0f} m long; radiation computed for a circle of equal area."
        )
    if diameter > MAX_POOL_DIAMETER_M:
        diameter = MAX_POOL_DIAMETER_M
        area = math.pi * diameter**2 / 4
        assumptions.append("Pool diameter capped at 200 m (ALOHA limit).")
    rho_air = air_density(ambient_temp_k)
    m = burning_rate(fuel, diameter)
    geom = flame_geometry(m, diameter, wind_speed_m_s, rho_air=rho_air)
    sep = surface_emissive_power(diameter)
    pw = water_vapour_pressure(ambient_temp_k, rel_humidity_pct)

    def flux_kw(x: float) -> float:
        return (
            heat_flux_at(
                x,
                diameter_m=diameter,
                sep_w_m2=sep,
                length_m=geom.length_m,
                tilt_rad=geom.tilt_rad,
                vapour_pressure_pa=pw,
            )
            / 1000.0
        )

    radius = diameter / 2
    zones = []
    for level, threshold in THRESHOLDS_KW_M2:
        d = distance_to_threshold(flux_kw, threshold, r_min=radius * 1.01, r_max=5000.0)
        zones.append(
            ZoneRing(
                level=level,
                threshold=threshold,
                threshold_unit="kW/m2",
                distance_m=round(d if d is not None else radius, 1),
            )
        )
    outputs = {
        "pool_area_m2": round(area, 1),
        "pool_diameter_m": round(diameter, 1),
        "burning_rate_kg_m2_s": round(m, 4),
        "flame_length_m": round(geom.length_m, 1),
        "flame_tilt_deg": round(math.degrees(geom.tilt_rad), 1),
        "surface_emissive_power_kw_m2": round(sep / 1000, 1),
    }
    if length_on_road is not None:
        outputs["pool_length_m"] = round(length_on_road, 1)
    return HazardResult(
        model=MODEL,
        hazard_class="flammable_liquid_fire",
        inputs={
            "fuel": fuel,
            "volume_m3": volume_m3,
            "confinement_width_m": confinement_width_m if confinement_width_m else "none",
            "wind_speed_m_s": wind_speed_m_s,
            "ambient_temp_k": ambient_temp_k,
            "rel_humidity_pct": rel_humidity_pct,
        },
        outputs=outputs,
        zones=zones,
        assumptions=assumptions,
        references=REFERENCES,
        screening=True,
    )
