"""Jet fire, smoke, traffic and substance table tests."""

import pytest

from aegis.physics.jet_fire import jet_fire, radiated_fraction
from aegis.physics.smoke import buoyancy_flux, plume_rise_m, smoke_plume
from aegis.physics.substances import (
    by_un,
    erg_wind_band,
    match_names,
    un_numbers_in,
)
from aegis.physics.traffic import (
    base_capacity_pc_h_ln,
    capacity_veh_h,
    heavy_vehicle_factor,
    queue_vehicles,
    road_type,
)


def test_jet_radiated_fraction_matches_yellow_book_example() -> None:
    # TNO Yellow Book sec. 6.6.2: u_j = 915.6 m/s gives F_s = 0.12091.
    assert radiated_fraction(915.6) == pytest.approx(0.12091, rel=0.01)


def test_jet_fire_zones_and_unknown_velocity_is_conservative() -> None:
    unknown = jet_fire(
        "propane",
        release_rate_kg_s=5.0,
        exit_velocity_m_s=None,
        ambient_temp_k=296.0,
        rel_humidity_pct=45.0,
    )
    fast = jet_fire(
        "propane",
        release_rate_kg_s=5.0,
        exit_velocity_m_s=300.0,
        ambient_temp_k=296.0,
        rel_humidity_pct=45.0,
    )
    d = [z.distance_m or 0 for z in unknown.zones]
    assert 0 < d[0] < d[1] < d[2]
    assert (unknown.zones[2].distance_m or 0) > (fast.zones[2].distance_m or 0)
    assert any("unknown" in a for a in unknown.assumptions)


def test_smoke_zones_point_downwind_and_are_ordered() -> None:
    result = smoke_plume(
        fuel_burning_rate_kg_s=2.0,
        wind_speed_m_s=3.0,
        wind_from_deg=90.0,
        stability="D",
        urban=True,
        ambient_temp_k=296.0,
    )
    assert result.hazard_class == "large_fire_smoke"
    assert [z.threshold for z in result.zones] == [225.5, 125.5, 55.5]
    d = [z.distance_m or 0 for z in result.zones]
    assert 0 < d[0] < d[1] < d[2]
    poly = result.zones[2].polygon_local or []
    assert min(east for east, _ in poly) < -50  # wind from the east carries smoke west
    assert max(east for east, _ in poly) <= 0.5
    assert d[2] < 10_000


def test_plume_rise_levels_off_and_stable_air_limits_it() -> None:
    flux = buoyancy_flux(80.0 * 40.15e6, 296.0)
    rise = [plume_rise_m(x, flux=flux, u=3.0, stability="D") for x in (10, 100, 1000, 5000)]
    assert rise == sorted(rise)
    assert rise[-1] == rise[-2]  # final rise reached
    stable = plume_rise_m(5000, flux=flux, u=3.0, stability="F")
    assert rise[-1] <= stable + 1e-9


def test_fhwa_base_capacities() -> None:
    assert base_capacity_pc_h_ln("freeway", 70 * 1.609344) == pytest.approx(2400)
    assert base_capacity_pc_h_ln("freeway", 50 * 1.609344) == pytest.approx(2200)
    assert base_capacity_pc_h_ln("multilane", 50 * 1.609344) == pytest.approx(2000)
    assert base_capacity_pc_h_ln("multilane", 65 * 1.609344) == pytest.approx(2200)
    assert heavy_vehicle_factor(10.0) == pytest.approx(1 / 1.05)
    assert capacity_veh_h("freeway", free_flow_kph=120.0, lanes=3) == pytest.approx(7200)
    assert road_type("motorway") == "freeway"
    assert road_type("primary") == "multilane"


def test_queue_grows_only_when_arrivals_exceed_discharge() -> None:
    assert queue_vehicles(3000, 1800, 30) == pytest.approx(600)
    assert queue_vehicles(1000, 1800, 30) == 0


def test_substance_table_is_closed() -> None:
    gasoline = by_un("UN1203")
    assert gasoline is not None
    assert gasoline.erg_guide == 128
    assert by_un("1017") is not None
    assert by_un("UN9999") is None
    assert un_numbers_in("tanker placard UN 1203 and un1202") == ["UN1203", "UN1202"]
    assert un_numbers_in("route 1203") == []


def test_names_match_in_arabic_and_english() -> None:
    assert [s.key for s in match_names("انقلاب سيارة سولار على الدائري")] == ["diesel"]
    assert [s.key for s in match_names("Chlorine leak at the plant")] == ["chlorine"]
    assert {s.key for s in match_names("تسرب أمونيا")} == {"ammonia"}


def test_erg_wind_bands() -> None:
    assert erg_wind_band(2.0) == 0
    assert erg_wind_band(4.0) == 1
    assert erg_wind_band(6.0) == 2


def test_large_fuel_fire_smoke_is_capped_and_labelled() -> None:
    result = smoke_plume(
        fuel_burning_rate_kg_s=80.0,
        wind_speed_m_s=3.0,
        wind_from_deg=0.0,
        stability="D",
        urban=True,
        ambient_temp_k=296.0,
    )
    assert result.zones[2].distance_m == 10_000
    assert any("10 km" in a for a in result.assumptions)


def test_a_tanker_of_petroleum_products_is_planned_as_gasoline_in_both_languages() -> None:
    for text in (
        "A tanker carrying petroleum products caught fire",
        "اشتعلت النيران في شاحنة محملة بمواد بترولية",
    ):
        assert [s.key for s in match_names(text)] == ["gasoline"]
