"""Toxic gas release: Gaussian plume from a continuous ground-level source.

Sources
- [Turner] D.B. Turner, Workbook of Atmospheric Dispersion Estimates (1970), Eqs. 3.1-3.4
  (plume with ground reflection).
- [MMG] US EPA, Meteorological Monitoring Guidance for Regulatory Modeling Applications
  (2000), sec. 6.4.1, Tables 6-4 to 6-6: Pasquill class from the net radiation index.
- [ALOHA] Jones et al., ALOHA 5.4.4 Technical Documentation (2013): Briggs (1973) sigma
  coefficients, Table 13 (with the corrected urban E-F value 0.0015); not valid below
  1 m/s wind (sec. 1.2); 10 km display limit.
- [AEGL] US EPA AEGL program, final 60-minute values (pages updated 5 May 2026).
"""

from __future__ import annotations

import math
from collections.abc import Callable
from dataclasses import dataclass
from datetime import UTC, datetime
from typing import Literal

from aegis.physics.common import distance_to_threshold
from aegis.physics.types import HazardResult, ZoneLevel, ZoneRing

Stability = Literal["A", "B", "C", "D", "E", "F"]
MODEL = "gaussian_plume_briggs"
MIN_WIND_M_S = 1.0  # [ALOHA] sec. 1.2
MAX_DISTANCE_M = 10_000.0  # [ALOHA] display limit
MOLAR_VOLUME_L = 24.45  # ideal gas at 25 C, 1 atm
KNOT_M_S = 0.514444
REFERENCES = [
    "Turner, Workbook of Atmospheric Dispersion Estimates (1970), Eqs. 3.1-3.4",
    "US EPA Meteorological Monitoring Guidance (2000), Tables 6-4 to 6-6",
    "NOAA ALOHA 5.4.4 Technical Documentation (2013), Table 13 (Briggs 1973)",
    "US EPA AEGL program, final 60-minute values",
]


@dataclass(frozen=True)
class ToxicGas:
    molecular_weight: float  # g/mol, EPA OCA Appendix B Exhibit B-1
    aegl_60min_ppm: tuple[float, float, float]  # AEGL-3, AEGL-2, AEGL-1
    source_url: str


GASES: dict[str, ToxicGas] = {
    "chlorine": ToxicGas(
        70.91, (20.0, 2.0, 0.5), "https://www.epa.gov/aegl/chlorine-results-aegl-program"
    ),
    "ammonia": ToxicGas(
        17.03, (1100.0, 160.0, 30.0), "https://www.epa.gov/aegl/ammonia-results-aegl-program"
    ),
    "hydrogen_sulfide": ToxicGas(
        34.08,
        (50.0, 27.0, 0.51),
        "https://www.epa.gov/aegl/hydrogen-sulfide-results-aegl-program",
    ),
    "sulfur_dioxide": ToxicGas(
        64.07, (30.0, 0.75, 0.20), "https://www.epa.gov/aegl/sulfur-dioxide-results-aegl-program"
    ),
    "hydrogen_chloride": ToxicGas(
        36.46,
        (100.0, 22.0, 1.8),
        "https://www.epa.gov/aegl/hydrogen-chloride-results-aegl-program",
    ),
}
LEVELS: tuple[tuple[ZoneLevel, str], ...] = (
    ("red", "AEGL-3"),
    ("orange", "AEGL-2"),
    ("yellow", "AEGL-1"),
)

# [ALOHA] Table 13. sigma_y = sy1 x / sqrt(1 + sy2 x); sigma_z = sz1 x (1 + sz2 x)^sz3
SY1: dict[str, float] = {"A": 0.22, "B": 0.16, "C": 0.11, "D": 0.08, "E": 0.06, "F": 0.04}
SY2 = 0.0001
SZ_RURAL: dict[str, tuple[float, float, float]] = {
    "A": (0.20, 0.0, 0.0),
    "B": (0.12, 0.0, 0.0),
    "C": (0.08, 0.0002, -0.5),
    "D": (0.06, 0.0015, -0.5),
    "E": (0.03, 0.0003, -1.0),
    "F": (0.016, 0.0003, -1.0),
}
SZ_URBAN: dict[str, tuple[float, float, float]] = {
    "A": (0.24, 0.001, 0.5),
    "B": (0.24, 0.001, 0.5),
    "C": (0.20, 0.0, 0.0),
    "D": (0.14, 0.0003, -0.5),
    "E": (0.08, 0.0015, -0.5),
    "F": (0.08, 0.0015, -0.5),
}

# [MMG] Table 6-4. Rows by wind speed in whole knots (upper bound inclusive); columns
# for net radiation index 4, 3, 2, 1, 0, -1, -2. Class 1 = A ... 7 = G (G reported as F).
_NRI_COLUMNS = (4, 3, 2, 1, 0, -1, -2)
_NRI_TABLE: tuple[tuple[int, tuple[int, ...]], ...] = (
    (1, (1, 1, 2, 3, 4, 6, 7)),
    (3, (1, 2, 2, 3, 4, 6, 7)),
    (5, (1, 2, 3, 4, 4, 5, 6)),
    (6, (2, 2, 3, 4, 4, 5, 6)),
    (7, (2, 2, 3, 4, 4, 4, 5)),
    (9, (2, 3, 3, 4, 4, 4, 5)),
    (10, (3, 3, 4, 4, 4, 4, 5)),
    (11, (3, 3, 4, 4, 4, 4, 4)),
    (10**6, (3, 4, 4, 4, 4, 4, 4)),
)
_CLASSES: tuple[Stability, ...] = ("A", "B", "C", "D", "E", "F", "F")


def solar_altitude_deg(lat: float, lon: float, when: datetime) -> float:
    """Solar elevation angle (NOAA general solar position approximation)."""
    t = when.astimezone(UTC)
    day = t.timetuple().tm_yday
    hour = t.hour + t.minute / 60 + t.second / 3600
    g = 2 * math.pi / 365 * (day - 1 + (hour - 12) / 24)
    eqtime = 229.18 * (
        0.000075
        + 0.001868 * math.cos(g)
        - 0.032077 * math.sin(g)
        - 0.014615 * math.cos(2 * g)
        - 0.040849 * math.sin(2 * g)
    )
    decl = (
        0.006918
        - 0.399912 * math.cos(g)
        + 0.070257 * math.sin(g)
        - 0.006758 * math.cos(2 * g)
        + 0.000907 * math.sin(2 * g)
        - 0.002697 * math.cos(3 * g)
        + 0.00148 * math.sin(3 * g)
    )
    true_solar_min = hour * 60 + eqtime + 4 * lon
    hour_angle = math.radians(true_solar_min / 4 - 180)
    phi = math.radians(lat)
    cos_zenith = math.sin(phi) * math.sin(decl) + math.cos(phi) * math.cos(decl) * math.cos(
        hour_angle
    )
    return 90.0 - math.degrees(math.acos(max(-1.0, min(1.0, cos_zenith))))


def net_radiation_index(*, is_day: bool, solar_altitude: float, cloud_fraction: float) -> int:
    """[MMG] Table 6-6. Total cloud is the only cloud input available (Open-Meteo), so a
    fully overcast sky is treated as a low ceiling (NRI 0), and day cloud above 5/10 as a
    middle ceiling (subtract 1)."""
    if round(cloud_fraction * 10) >= 10:
        return 0
    if not is_day:
        return -2 if cloud_fraction <= 0.4 else -1
    if solar_altitude > 60:
        insolation = 4
    elif solar_altitude > 35:
        insolation = 3
    elif solar_altitude > 15:
        insolation = 2
    else:
        insolation = 1
    if cloud_fraction <= 0.5:
        return insolation
    return max(insolation - 1, 1)


def pasquill_class(
    wind_m_s: float, *, is_day: bool, solar_altitude: float, cloud_fraction: float
) -> Stability:
    nri = net_radiation_index(
        is_day=is_day, solar_altitude=solar_altitude, cloud_fraction=cloud_fraction
    )
    knots = round(wind_m_s / KNOT_M_S)
    row = next(values for upper, values in _NRI_TABLE if knots <= upper)
    return _CLASSES[row[_NRI_COLUMNS.index(nri)] - 1]


def briggs_sigmas(x_m: float, stability: str, *, urban: bool) -> tuple[float, float]:
    sigma_y = SY1[stability] * x_m / math.sqrt(1 + SY2 * x_m)
    sz1, sz2, sz3 = (SZ_URBAN if urban else SZ_RURAL)[stability]
    sigma_z = sz1 * x_m * (1 + sz2 * x_m) ** sz3
    return sigma_y, sigma_z


def plume_concentration_g_m3(
    q_g_s: float, *, u: float, sigma_y: float, sigma_z: float, y: float, h: float
) -> float:
    """Ground-level concentration, [Turner] Eq. 3.2 (3.3 and 3.4 as special cases)."""
    return (
        q_g_s
        / (math.pi * sigma_y * sigma_z * u)
        * math.exp(-0.5 * (y / sigma_y) ** 2)
        * math.exp(-0.5 * (h / sigma_z) ** 2)
    )


def ppm_to_g_m3(ppm: float, molecular_weight: float) -> float:
    return ppm * molecular_weight / MOLAR_VOLUME_L / 1000.0


def plume_footprint(
    centreline: float,
    threshold_g_m3: float,
    *,
    q_g_s: float,
    u: float,
    stability: Stability,
    urban: bool,
    wind_from_deg: float,
    height_m: Callable[[float], float] | None = None,
) -> list[tuple[float, float]]:
    """Outline of the area above the threshold, as (east_m, north_m) from the source.
    `height_m(x)` gives the plume centre height (plume rise); ground release if None."""
    down = (-math.sin(math.radians(wind_from_deg)), -math.cos(math.radians(wind_from_deg)))
    cross = (-down[1], down[0])
    n = 48
    xs = [centreline * (i / n) ** 1.5 for i in range(1, n + 1)]
    half: list[tuple[float, float]] = []
    for x in xs:
        sy, sz = briggs_sigmas(x, stability, urban=urban)
        h = height_m(x) if height_m else 0.0
        c0 = plume_concentration_g_m3(q_g_s, u=u, sigma_y=sy, sigma_z=sz, y=0.0, h=h)
        w = sy * math.sqrt(2 * math.log(c0 / threshold_g_m3)) if c0 > threshold_g_m3 else 0.0
        half.append((x, w))
    outline = [(0.0, 0.0)] + half + [(x, -w) for x, w in reversed(half)]
    return [
        (round(x * down[0] + y * cross[0], 1), round(x * down[1] + y * cross[1], 1))
        for x, y in outline
    ]


def gaussian_plume(
    substance: str,
    *,
    release_rate_kg_s: float,
    wind_speed_m_s: float,
    wind_from_deg: float,
    stability: Stability,
    urban: bool,
) -> HazardResult:
    gas = GASES[substance]
    assumptions = [
        "Continuous release at ground level; neutrally buoyant gas (Gaussian plume). "
        "Heavy gases such as chlorine spread lower and wider near the source.",
        "Briggs dispersion coefficients for "
        + ("urban" if urban else "rural")
        + f" terrain, Pasquill class {stability}.",
        "Thresholds are the 60-minute AEGL values (US EPA).",
        "Screening estimate. It does not replace an on-site hazardous-materials assessment.",
    ]
    u = wind_speed_m_s
    if u < MIN_WIND_M_S:
        u = MIN_WIND_M_S
        assumptions.append(
            "Wind below 1 m/s: the model is not valid in calm air, so 1 m/s is used. "
            "In calm air gas can spread in all directions; treat the zone as a circle "
            "of the downwind distance."
        )
    q = release_rate_kg_s * 1000.0

    def centreline(x: float) -> float:
        sy, sz = briggs_sigmas(x, stability, urban=urban)
        return plume_concentration_g_m3(q, u=u, sigma_y=sy, sigma_z=sz, y=0.0, h=0.0)

    zones = []
    capped = False
    for (level, _label), ppm in zip(LEVELS, gas.aegl_60min_ppm, strict=True):
        threshold = ppm_to_g_m3(ppm, gas.molecular_weight)
        d = distance_to_threshold(centreline, threshold, r_min=1.0, r_max=MAX_DISTANCE_M)
        distance = d if d is not None else 0.0
        capped = capped or distance >= MAX_DISTANCE_M
        zones.append(
            ZoneRing(
                level=level,
                threshold=ppm,
                threshold_unit="ppm",
                distance_m=round(distance, 1),
                polygon_local=plume_footprint(
                    distance,
                    threshold,
                    q_g_s=q,
                    u=u,
                    stability=stability,
                    urban=urban,
                    wind_from_deg=wind_from_deg,
                )
                if distance > 0
                else None,
            )
        )
    if capped:
        assumptions.append("At least one zone reaches the 10 km model limit; shown at 10 km.")
    return HazardResult(
        model=MODEL,
        hazard_class="toxic_release",
        inputs={
            "substance": substance,
            "release_rate_kg_s": release_rate_kg_s,
            "wind_speed_m_s": wind_speed_m_s,
            "wind_speed_used_m_s": u,
            "wind_from_deg": wind_from_deg,
            "stability": stability,
            "terrain": "urban" if urban else "rural",
        },
        outputs={
            "concentration_at_100m_ppm": round(
                centreline(100.0) / ppm_to_g_m3(1.0, gas.molecular_weight), 2
            ),
        },
        zones=zones,
        assumptions=assumptions,
        references=[*REFERENCES, gas.source_url],
        screening=True,
    )
