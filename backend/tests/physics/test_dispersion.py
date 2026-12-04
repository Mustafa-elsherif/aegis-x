"""Dispersion tests. References: Turner, Workbook of Atmospheric Dispersion Estimates
(1970), Table 3-1 and Chapter 7 Problems 1-3 (p. 45); US EPA Meteorological Monitoring
Guidance (2000), Tables 6-4 to 6-6; ALOHA Technical Documentation (2013), Table 13."""

import math
from datetime import UTC, datetime

import pytest
from shapely.geometry import Point, Polygon

from aegis.physics.dispersion import (
    MIN_WIND_M_S,
    briggs_sigmas,
    gaussian_plume,
    pasquill_class,
    plume_concentration_g_m3,
    solar_altitude_deg,
)


def test_turner_problem_1_ground_source() -> None:
    c = plume_concentration_g_m3(3.0, u=7.0, sigma_y=190.0, sigma_z=65.0, y=0.0, h=0.0)
    assert c == pytest.approx(1.1e-5, rel=0.05)


def test_turner_problem_2_elevated_source_centreline() -> None:
    c = plume_concentration_g_m3(80.0, u=6.0, sigma_y=36.0, sigma_z=18.5, y=0.0, h=60.0)
    assert c == pytest.approx(3.3e-5, rel=0.05)


def test_turner_problem_3_off_centreline() -> None:
    c = plume_concentration_g_m3(80.0, u=6.0, sigma_y=36.0, sigma_z=18.5, y=50.0, h=60.0)
    assert c == pytest.approx(1.3e-5, rel=0.05)


def test_briggs_rural_and_urban_coefficients() -> None:
    sy, sz = briggs_sigmas(1000.0, "D", urban=False)
    assert sy == pytest.approx(0.08 * 1000 / math.sqrt(1.1))
    assert sz == pytest.approx(0.06 * 1000 / math.sqrt(2.5))
    _, sz_urban = briggs_sigmas(1000.0, "F", urban=True)
    assert sz_urban == pytest.approx(0.08 * 1000 / math.sqrt(1 + 0.0015 * 1000))


@pytest.mark.parametrize(
    ("wind", "day", "alt", "cloud", "expected"),
    [
        (1.5, True, 65.0, 0.1, "A"),  # strong insolation, light wind
        (3.0, True, 45.0, 0.2, "B"),  # moderate insolation
        (7.0, False, -10.0, 1.0, "D"),  # overcast night (Turner Problem 1)
        (2.5, False, -20.0, 0.2, "F"),  # clear night, light wind
        (3.34, False, -30.0, 0.41, "E"),  # Al-Warraq evening, 25 Nov 2026 18:00
        (6.5, True, 70.0, 0.0, "C"),
    ],
)
def test_pasquill_class_from_net_radiation_index(
    wind: float, day: bool, alt: float, cloud: float, expected: str
) -> None:
    assert pasquill_class(wind, is_day=day, solar_altitude=alt, cloud_fraction=cloud) == expected


def test_solar_altitude_cairo_noon_and_night() -> None:
    noon = solar_altitude_deg(30.05, 31.23, datetime(2026, 6, 21, 10, 0, tzinfo=UTC))
    assert noon == pytest.approx(83.0, abs=2.0)
    night = solar_altitude_deg(30.05, 31.23, datetime(2026, 11, 25, 16, 8, tzinfo=UTC))
    assert night < 0


def chlorine(wind: float, **kw: object) -> object:
    return gaussian_plume(
        "chlorine",
        release_rate_kg_s=kw.get("rate", 10.0),  # type: ignore[arg-type]
        wind_speed_m_s=wind,
        wind_from_deg=kw.get("wind_from", 0.0),  # type: ignore[arg-type]
        stability=kw.get("stability", "D"),  # type: ignore[arg-type]
        urban=True,
    )


def test_plume_zones_use_aegl_and_are_ordered() -> None:
    result = chlorine(3.0)
    assert [(z.level, z.threshold, z.threshold_unit) for z in result.zones] == [  # type: ignore[attr-defined]
        ("red", 20.0, "ppm"),
        ("orange", 2.0, "ppm"),
        ("yellow", 0.5, "ppm"),
    ]
    d = [z.distance_m for z in result.zones]  # type: ignore[attr-defined]
    assert d[0] < d[1] < d[2]


def test_plume_points_downwind() -> None:
    result = chlorine(3.0, wind_from=0.0)  # wind from the north blows south
    poly = Polygon(result.zones[2].polygon_local)  # type: ignore[attr-defined]
    assert poly.contains(Point(0, -100))
    assert not poly.contains(Point(0, 100))


def test_plume_calm_wind_clamped() -> None:
    result = chlorine(0.0)
    assert result.inputs["wind_speed_used_m_s"] == MIN_WIND_M_S  # type: ignore[attr-defined]
    assert any("1 m/s" in a for a in result.assumptions)  # type: ignore[attr-defined]


def test_more_stable_air_carries_further() -> None:
    d_class = chlorine(3.0, stability="D", rate=1.0).zones[1].distance_m  # type: ignore[attr-defined]
    f_class = chlorine(3.0, stability="F", rate=1.0).zones[1].distance_m  # type: ignore[attr-defined]
    assert 0 < d_class < f_class < 10_000
