"""Unit conversions and numeric helpers used by the hazard models."""

from collections.abc import Callable

PA_PER_PSI = 6894.757
G = 9.81  # m/s2


def psi_to_kpa(psi: float) -> float:
    return psi * PA_PER_PSI / 1000.0


def kpa_to_psi(kpa: float) -> float:
    return kpa * 1000.0 / PA_PER_PSI


def distance_to_threshold(
    effect: Callable[[float], float],
    threshold: float,
    *,
    r_min: float,
    r_max: float,
    rel_tol: float = 1e-5,
) -> float | None:
    """Largest distance in [r_min, r_max] where a decreasing `effect(r)` still reaches
    `threshold`, found by bisection.

    Returns None when the effect is below the threshold already at r_min, and r_max
    when it is still above the threshold at r_max (the caller reports the cap).
    """
    if effect(r_min) < threshold:
        return None
    if effect(r_max) >= threshold:
        return r_max
    lo, hi = r_min, r_max
    while hi - lo > rel_tol * hi:
        mid = 0.5 * (lo + hi)
        if effect(mid) >= threshold:
            lo = mid
        else:
            hi = mid
    return lo
