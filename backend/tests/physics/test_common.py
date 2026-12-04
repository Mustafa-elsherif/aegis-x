import math

import pytest

from aegis.physics.common import distance_to_threshold, kpa_to_psi, psi_to_kpa
from aegis.physics.types import HazardResult, ZoneRing


def test_psi_kpa_roundtrip() -> None:
    assert psi_to_kpa(1.0) == pytest.approx(6.894757, rel=1e-6)
    assert kpa_to_psi(psi_to_kpa(3.5)) == pytest.approx(3.5)


def test_distance_to_threshold_inverse_square() -> None:
    def flux(r: float) -> float:
        return 100.0 / r**2

    assert distance_to_threshold(flux, 4.0, r_min=0.1, r_max=1000.0) == pytest.approx(5.0, rel=1e-4)


def test_distance_to_threshold_none_when_never_reached() -> None:
    def flux(r: float) -> float:
        return 1.0 / r

    assert distance_to_threshold(flux, 50.0, r_min=1.0, r_max=100.0) is None


def test_distance_to_threshold_caps_at_r_max() -> None:
    def flux(r: float) -> float:
        return 1e9 / r

    assert distance_to_threshold(flux, 1.0, r_min=1.0, r_max=500.0) == 500.0


def test_zone_ring_rejects_negative_distance() -> None:
    with pytest.raises(ValueError, match="greater than or equal to 0"):
        ZoneRing(level="red", threshold=10.0, threshold_unit="kW/m2", distance_m=-1.0)


def test_hazard_result_orders_zones_inner_to_outer() -> None:
    zones = [
        ZoneRing(level="yellow", threshold=2.0, threshold_unit="kW/m2", distance_m=90.0),
        ZoneRing(level="red", threshold=10.0, threshold_unit="kW/m2", distance_m=40.0),
        ZoneRing(level="orange", threshold=5.0, threshold_unit="kW/m2", distance_m=60.0),
    ]
    result = HazardResult(
        model="test",
        hazard_class="flammable_liquid_fire",
        inputs={},
        outputs={},
        zones=zones,
        assumptions=[],
        references=[],
        screening=False,
    )
    assert [z.level for z in result.zones] == ["red", "orange", "yellow"]
    assert not math.isnan(result.zones[0].distance_m or 0.0)
