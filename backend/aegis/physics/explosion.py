"""Vapour cloud explosion by TNT equivalence.

Sources
- [OCA] US EPA, RMP Offsite Consequence Analysis Guidance (2009), Appendix C: TNT
  equivalent mass W_TNT = yield x W_f x HC_f / HC_TNT, HC_TNT = 4,680 kJ/kg, yield 10 %
  (Eq. C-1); heats of combustion from Exhibit C-1.
- [KB] DDESB Technical Paper 20 (TP-202c, 2018), Table 2-4: Swisdak simplified
  Kingery-Bulmash fits, hemispherical surface burst, SI units, 0.2 <= Z < 198.5 m/kg^(1/3).
"""

from __future__ import annotations

import math

from aegis.physics.common import kpa_to_psi, psi_to_kpa
from aegis.physics.types import HazardResult, ZoneLevel, ZoneRing

MODEL = "tnt_equivalence_kingery_bulmash"
HC_TNT_KJ_KG = 4_680.0  # [OCA] Eq. C-1
DEFAULT_YIELD = 0.10  # [OCA] p. 5-1, worst case
HEAT_OF_COMBUSTION_KJ_KG: dict[str, float] = {  # [OCA] Exhibit C-1
    "propane": 46_333.0,
    "lpg": 46_333.0,
    "ethylene": 47_145.0,
    "isobutane": 45_576.0,
    "tnt": HC_TNT_KJ_KG,
}
# (Z_min, Z_max, coefficients A..E) for P_so in kPa, Z in m/kg^(1/3). [KB] Eqs. 2-26b..2-28b
KB_SEGMENTS: tuple[tuple[float, float, tuple[float, ...]], ...] = (
    (0.2, 2.9, (7.21060, -2.10690, -0.32290, 0.11170, 0.06850)),
    (2.9, 23.8, (7.59345, -3.05133, 0.40908, 0.02633, -0.01270)),
    (23.8, 198.5, (6.05360, -1.40660)),
)
Z_MIN, Z_MAX = 0.2, 198.5
THRESHOLDS_PSI: tuple[tuple[ZoneLevel, float], ...] = (
    ("red", 8.0),
    ("orange", 3.5),
    ("yellow", 1.0),
)
REFERENCES = [
    "US EPA RMP Offsite Consequence Analysis Guidance (2009), Appendix C, Eq. C-1",
    "DDESB TP-20 (2018), Table 2-4, simplified Kingery-Bulmash fits",
]


def overpressure_kpa(z: float) -> float:
    """Side-on overpressure (kPa) at scaled distance z (m/kg^(1/3)). [KB]"""
    if not Z_MIN <= z <= Z_MAX:
        raise ValueError(f"scaled distance {z:.2f} outside {Z_MIN}-{Z_MAX} m/kg^(1/3)")
    for lo, hi, coef in KB_SEGMENTS:
        if lo <= z < hi or (hi == Z_MAX and z == hi):
            lnz = math.log(z)
            return math.exp(sum(c * lnz**i for i, c in enumerate(coef)))
    raise AssertionError("unreachable")


def scaled_distance_for(pressure_kpa: float) -> float:
    """Inverse of overpressure_kpa by bisection (the fit decreases monotonically)."""
    lo, hi = Z_MIN, Z_MAX
    for _ in range(80):
        mid = math.sqrt(lo * hi)
        if overpressure_kpa(mid) >= pressure_kpa:
            lo = mid
        else:
            hi = mid
    return lo


def tnt_explosion(
    fuel: str, *, mass_kg: float, yield_factor: float = DEFAULT_YIELD
) -> HazardResult:
    hc = HEAT_OF_COMBUSTION_KJ_KG[fuel]
    w_tnt = mass_kg if fuel == "tnt" else yield_factor * mass_kg * hc / HC_TNT_KJ_KG
    cube = w_tnt ** (1 / 3)
    zones = [
        ZoneRing(
            level=level,
            threshold=psi,
            threshold_unit="psi",
            distance_m=round(scaled_distance_for(psi_to_kpa(psi)) * cube, 1),
        )
        for level, psi in THRESHOLDS_PSI
    ]
    assumptions = [
        f"TNT equivalence with {yield_factor:.0%} explosion yield (EPA OCA worst case is 10%).",
        "Hemispherical surface burst at sea level; open terrain without shielding.",
        "Screening estimate. It does not replace an on-site assessment.",
    ]
    if fuel == "lpg":
        assumptions.append("LPG modelled with the heat of combustion of propane (EPA OCA).")
    return HazardResult(
        model=MODEL,
        hazard_class="explosion",
        inputs={"fuel": fuel, "mass_kg": mass_kg, "yield_factor": yield_factor},
        outputs={
            "tnt_equivalent_kg": round(w_tnt, 3),
            "overpressure_at_100m_psi": round(
                kpa_to_psi(overpressure_kpa(min(max(100 / cube, Z_MIN), Z_MAX))), 2
            ),
        },
        zones=zones,
        assumptions=assumptions,
        references=REFERENCES,
        screening=True,
    )
