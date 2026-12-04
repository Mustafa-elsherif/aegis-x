"""Pool fire tests. Published reference: TNO Yellow Book (CPR 14E, 3rd ed. 2005),
section 6.6.3 worked example "Pool fires on land (confined)", pp. 6.105-6.110:
benzene, D = 42.445 m, u_w = 5 m/s, target 100 m from pool centre, q'' = 4.581 kW/m2."""

import math

import pytest

from aegis.physics.pool_fire import (
    burning_rate,
    flame_geometry,
    heat_flux_at,
    max_view_factor,
    pool_fire,
    transmissivity,
    water_vapour_pressure,
)

YB_D = 42.445
YB_WIND = 5.0
YB_RHO_AIR = 1.2243
YB_NU = 7.5133e-6


def test_burning_rate_large_pool_reaches_asymptote() -> None:
    assert burning_rate("benzene", YB_D) == pytest.approx(0.085, rel=1e-3)
    assert burning_rate("gasoline", 1.0) < burning_rate("gasoline", 5.0) < 0.055


def test_flame_geometry_matches_yellow_book_example() -> None:
    geom = flame_geometry(0.085, YB_D, YB_WIND, rho_air=YB_RHO_AIR, nu_air=YB_NU)
    assert geom.length_m / YB_D == pytest.approx(1.101938, rel=0.01)
    assert math.degrees(geom.tilt_rad) == pytest.approx(50.8286, rel=0.01)


def test_view_factor_matches_yellow_book_example() -> None:
    radius = YB_D / 2
    f = max_view_factor(radius, length_m=46.7725, tilt_rad=math.radians(50.8286), distance_m=100)
    assert f == pytest.approx(0.0964, rel=0.10)


def test_transmissivity_matches_yellow_book_example() -> None:
    assert transmissivity(11.93e4 / 100, 100) == pytest.approx(0.71474, rel=0.05)


def test_heat_flux_matches_yellow_book_example() -> None:
    q = heat_flux_at(
        100.0,
        diameter_m=YB_D,
        sep_w_m2=6.6e4,
        length_m=46.7725,
        tilt_rad=math.radians(50.8286),
        vapour_pressure_pa=11.93e4 / 100,
    )
    assert q / 1000 == pytest.approx(4.581, rel=0.10)


def test_water_vapour_pressure_is_plausible() -> None:
    # ALOHA (Thibodeaux) form: about 3.1 kPa saturated at 25 C.
    assert water_vapour_pressure(298.15, 100.0) == pytest.approx(3100, rel=0.05)


def test_zone_distances_ordered_and_grow_with_volume() -> None:
    small = pool_fire(
        "gasoline",
        volume_m3=5.0,
        confinement_width_m=None,
        wind_speed_m_s=3.0,
        ambient_temp_k=296.0,
        rel_humidity_pct=45.0,
    )
    large = pool_fire(
        "gasoline",
        volume_m3=30.0,
        confinement_width_m=None,
        wind_speed_m_s=3.0,
        ambient_temp_k=296.0,
        rel_humidity_pct=45.0,
    )
    for result in (small, large):
        d = [z.distance_m or 0.0 for z in result.zones]
        assert [z.level for z in result.zones] == ["red", "orange", "yellow"]
        assert 0 < d[0] < d[1] < d[2]
    assert all(
        (b.distance_m or 0) > (a.distance_m or 0)
        for a, b in zip(small.zones, large.zones, strict=True)
    )


def test_road_confinement_limits_pool_and_is_recorded() -> None:
    open_pool = pool_fire(
        "gasoline",
        volume_m3=15.0,
        confinement_width_m=None,
        wind_speed_m_s=3.0,
        ambient_temp_k=296.0,
        rel_humidity_pct=45.0,
    )
    road = pool_fire(
        "gasoline",
        volume_m3=15.0,
        confinement_width_m=24.0,
        wind_speed_m_s=3.0,
        ambient_temp_k=296.0,
        rel_humidity_pct=45.0,
    )
    assert road.outputs["pool_area_m2"] == pytest.approx(open_pool.outputs["pool_area_m2"])
    assert road.outputs["pool_length_m"] == pytest.approx(15.0 / 0.01 / 24.0)
    assert any("road width" in a for a in road.assumptions)


def test_diesel_uses_labelled_proxy() -> None:
    result = pool_fire(
        "diesel",
        volume_m3=15.0,
        confinement_width_m=None,
        wind_speed_m_s=3.0,
        ambient_temp_k=296.0,
        rel_humidity_pct=45.0,
    )
    assert any("kerosene" in a for a in result.assumptions)
    assert result.hazard_class == "flammable_liquid_fire"
    assert result.zones[0].threshold == 10.0
    assert result.zones[0].threshold_unit == "kW/m2"


def test_unknown_fuel_rejected() -> None:
    with pytest.raises(KeyError):
        pool_fire(
            "water",
            volume_m3=1.0,
            confinement_width_m=None,
            wind_speed_m_s=1.0,
            ambient_temp_k=290.0,
            rel_humidity_pct=50.0,
        )
