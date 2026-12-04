"""Explosion tests. References: US EPA RMP Offsite Consequence Analysis Guidance (2009),
Appendix C Eq. C-1/C-2, Example 16 (p. 5-2) and Reference Table 13; DDESB TP-20 (2018)
Kingery-Bulmash fits, Table 2-4."""

import pytest

from aegis.physics.common import psi_to_kpa
from aegis.physics.explosion import overpressure_kpa, scaled_distance_for, tnt_explosion

LB = 0.45359237
MILE = 1609.344


def test_kingery_bulmash_decreases_with_distance() -> None:
    values = [overpressure_kpa(z) for z in (0.5, 1, 2, 5, 10, 20, 50, 150)]
    assert values == sorted(values, reverse=True)


def test_kingery_bulmash_regression_points() -> None:
    assert overpressure_kpa(10.0) == pytest.approx(14.9, rel=0.02)
    assert overpressure_kpa(50.0) == pytest.approx(1.73, rel=0.02)


def test_one_psi_scaled_distance_close_to_epa_constant() -> None:
    # EPA OCA Eq. C-1 uses 17 m/kg^(1/3) for 1 psi.
    assert scaled_distance_for(psi_to_kpa(1.0)) == pytest.approx(17.0, rel=0.10)


def test_epa_example_16_propane_one_psi_distance() -> None:
    result = tnt_explosion("propane", mass_kg=50_000 * LB)
    one_psi = next(z for z in result.zones if z.threshold == 1.0)
    assert (one_psi.distance_m or 0) / MILE == pytest.approx(0.297, rel=0.10)


@pytest.mark.parametrize(
    ("mass_lb", "miles"),
    [(10_000, 0.2), (100_000, 0.4), (1_000_000, 0.8)],
)
def test_epa_reference_table_13_propane(mass_lb: float, miles: float) -> None:
    result = tnt_explosion("propane", mass_kg=mass_lb * LB)
    one_psi = next(z for z in result.zones if z.threshold == 1.0)
    assert (one_psi.distance_m or 0) / MILE == pytest.approx(miles, abs=0.05 + 0.1 * miles)


def test_zones_use_8_35_1_psi_and_are_ordered() -> None:
    result = tnt_explosion("lpg", mass_kg=500.0)
    assert [(z.level, z.threshold, z.threshold_unit) for z in result.zones] == [
        ("red", 8.0, "psi"),
        ("orange", 3.5, "psi"),
        ("yellow", 1.0, "psi"),
    ]
    d = [z.distance_m or 0 for z in result.zones]
    assert 0 < d[0] < d[1] < d[2]
    assert result.outputs["tnt_equivalent_kg"] == pytest.approx(
        0.1 * 500 * 46_333 / 4_680, rel=1e-6
    )
