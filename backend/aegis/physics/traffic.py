"""Road capacity and queues for closures and diversions.

Sources
- [FHWA] FHWA, Simplified Highway Capacity Calculation Method for the HPMS, PL-18-003
  (2017), Figures 2 and 4, following the Highway Capacity Manual:
  freeway base capacity 2,200 + 10 (min(70, FFS) - 50) pc/h/ln (FFS in mph);
  multilane base capacity 1,000 + 20 FFS for FFS <= 60 mph, else 2,200 pc/h/ln;
  heavy-vehicle factor f_HV = 1 / (1 + P_T (E_T - 1)), E_T = 1.5 on urban or level roads.
- Queue growth is deterministic arithmetic: (arrivals - discharge) x time.
"""

from __future__ import annotations

from typing import Literal

KPH_PER_MPH = 1.609344
E_T_URBAN = 1.5
RoadType = Literal["freeway", "multilane"]

# OSM highway classes that are built as freeways (motorway) or multilane arterials.
FREEWAY_CLASSES = frozenset({"motorway", "motorway_link"})


def road_type(highway: str) -> RoadType:
    return "freeway" if highway in FREEWAY_CLASSES else "multilane"


def base_capacity_pc_h_ln(kind: RoadType, free_flow_kph: float) -> float:
    ffs = free_flow_kph / KPH_PER_MPH
    if kind == "freeway":
        return 2_200 + 10 * (min(70.0, ffs) - 50)
    return 1_000 + 20 * ffs if ffs <= 60 else 2_200.0


def heavy_vehicle_factor(heavy_pct: float, e_t: float = E_T_URBAN) -> float:
    return 1.0 / (1.0 + heavy_pct / 100.0 * (e_t - 1.0))


def capacity_veh_h(
    kind: RoadType, *, free_flow_kph: float, lanes: int, heavy_pct: float = 0.0
) -> float:
    return base_capacity_pc_h_ln(kind, free_flow_kph) * heavy_vehicle_factor(heavy_pct) * lanes


def queue_vehicles(arrival_veh_h: float, discharge_veh_h: float, minutes: float) -> float:
    """Vehicles waiting after `minutes` when arrivals exceed discharge (0 otherwise)."""
    return max(0.0, (arrival_veh_h - discharge_veh_h) * minutes / 60.0)
