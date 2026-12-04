"""Fireball (BLEVE) tests. References: US EPA OCA Guidance (2009) Appendix D Eqs. D-31,
D-32, D-36 and Reference Table 30 (propane); ALOHA 5.4.4 Technical Documentation
sec. 6.3; TNO Yellow Book (2005) sec. 6.6.5 worked example, pp. 6.118-6.121."""

import pytest

from aegis.physics.fireball import (
    epa_burn_distance_m,
    fireball,
    fireball_diameter_m,
    fireball_duration_s,
    fireball_view_factor,
)
from aegis.physics.pool_fire import transmissivity

LB = 0.45359237
MILE = 1609.344


def test_diameter_and_duration() -> None:
    assert fireball_diameter_m(1000.0) == pytest.approx(58.0)
    assert fireball_duration_s(1000.0) == pytest.approx(4.5)
    assert fireball_duration_s(64_000.0) == pytest.approx(2.6 * 64_000 ** (1 / 6))


@pytest.mark.parametrize(
    ("mass_lb", "duration_s", "miles"),
    [(1_000, 3.5, 0.05), (10_000, 7.5, 0.1), (50_000, 12.7, 0.3), (200_000, 17.4, 0.5)],
)
def test_epa_reference_table_30_propane(mass_lb: float, duration_s: float, miles: float) -> None:
    mass = mass_lb * LB
    assert fireball_duration_s(mass) == pytest.approx(duration_s, abs=0.1)
    assert epa_burn_distance_m("propane", mass) / MILE == pytest.approx(miles, abs=0.05)


def test_yellow_book_fireball_flux_at_200_m() -> None:
    # Inputs from the worked example: r = 80.68 m, centre height 161.366 m, SEP 280.2 kW/m2.
    view = fireball_view_factor(80.68, centre_height_m=161.366, ground_distance_m=200.0)
    assert view == pytest.approx(0.09856, rel=0.01)
    tau = transmissivity(21.04e4 / 176.296, 176.296)
    q = 280.2 * view * tau
    assert q == pytest.approx(20.361, rel=0.10)


def test_zones_ordered_and_labelled() -> None:
    result = fireball("lpg", mass_kg=20_000.0, ambient_temp_k=296.0, rel_humidity_pct=45.0)
    assert result.hazard_class == "pressurised_gas"
    assert [z.threshold for z in result.zones] == [10.0, 5.0, 2.0]
    d = [z.distance_m or 0 for z in result.zones]
    assert 0 < d[0] < d[1] < d[2]
    assert result.outputs["fireball_diameter_m"] == pytest.approx(5.8 * 20_000 ** (1 / 3), rel=1e-3)
    assert result.outputs["second_degree_burn_distance_m"] > 0
