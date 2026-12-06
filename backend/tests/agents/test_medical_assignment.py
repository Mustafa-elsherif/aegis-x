"""The hospital assignment is an OR-Tools minimum-cost flow."""

from aegis.agents.medical import _unnamed, min_cost_assignment


def test_cheapest_hospital_fills_first() -> None:
    # 30 patients; the 600 s hospital holds 20, the 900 s one takes the rest.
    assert min_cost_assignment(30, [(900.0, 50), (600.0, 20)]) == [10, 20]


def test_burn_penalty_moves_patients_to_burn_unit() -> None:
    # A nearer hospital with a 1800 s no-burn penalty loses to a farther burn unit.
    assert min_cost_assignment(10, [(300.0 + 1800.0, 50), (1200.0, 50)]) == [0, 10]


def test_overflow_stays_unassigned() -> None:
    flows = min_cost_assignment(100, [(600.0, 20), (700.0, 30)])
    assert flows == [20, 30]
    assert 100 - sum(flows) == 50


def test_no_patients_or_no_hospitals() -> None:
    assert min_cost_assignment(0, [(600.0, 20)]) == [0]
    assert min_cost_assignment(5, []) == []


def test_unnamed_facility_reads_as_an_osm_reference() -> None:
    assert _unnamed("osm-node-687745925") == "OSM node 687745925"
    assert _unnamed("osm-way-12") == "OSM way 12"
    assert _unnamed("local7") == "OSM local7"
