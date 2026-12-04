from datetime import UTC, datetime
from pathlib import Path

import geopandas as gpd
import h3
import pandas as pd
import pytest
from shapely.geometry import LineString, Point

from aegis.twin.store import SourceRecord, TwinManifest, save_twin

# Four nodes near Al-Warraq. Two routes 1 -> 3: via 2 (144 s) and via 4 (200 s).
NODES = {1: (31.20, 30.10), 2: (31.21, 30.10), 3: (31.22, 30.11), 4: (31.21, 30.12)}
EDGES = [
    # u, v, key, travel_time_s, length_m
    (1, 2, 0, 43.2, 960.0),
    (1, 2, 1, 60.0, 990.0),
    (2, 3, 0, 100.8, 1400.0),
    (1, 4, 0, 100.0, 2400.0),
    (4, 3, 0, 100.0, 1500.0),
]


@pytest.fixture
def tiny_twin_dir(tmp_path: Path) -> Path:
    nodes = gpd.GeoDataFrame(
        {"x": [p[0] for p in NODES.values()], "y": [p[1] for p in NODES.values()]},
        geometry=[Point(*p) for p in NODES.values()],
        index=pd.Index(list(NODES), name="osmid", dtype="int64"),
        crs="EPSG:4326",
    )
    edges = gpd.GeoDataFrame(
        {
            "u": [e[0] for e in EDGES],
            "v": [e[1] for e in EDGES],
            "key": [e[2] for e in EDGES],
            "highway": ["trunk"] * len(EDGES),
            "name": ["Ring Road", "Ring Road", "", "", ""],
            "name_ar": ["الطريق الدائري", "الطريق الدائري", "", "", ""],
            "lanes": pd.array([3, 3, None, 2, 2], dtype="Int64"),
            "length": [e[4] for e in EDGES],
            "speed_kph": [80.0] * len(EDGES),
            "speed_source": ["osm_maxspeed"] * len(EDGES),
            "travel_time": [e[3] for e in EDGES],
            "bridge": [True, True, False, False, False],
            "tunnel": [False] * len(EDGES),
        },
        geometry=[LineString([NODES[e[0]], NODES[e[1]]]) for e in EDGES],
        crs="EPSG:4326",
    )
    facilities = gpd.GeoDataFrame(
        {"fac_id": ["osm-node-9"], "kind": ["hospital"], "name": ["Test"]},
        geometry=[Point(31.205, 30.105)],
        crs="EPSG:4326",
    )
    population = pd.DataFrame(
        {
            "h3": [h3.latlng_to_cell(30.105, 31.205, 9), h3.latlng_to_cell(30.30, 31.60, 9)],
            "pop_low": [100.0, 5.0],
            "pop_central": [200.0, 5.0],
            "pop_high": [300.0, 5.0],
        }
    )
    stamp = datetime(2026, 12, 4, tzinfo=UTC)
    manifest = TwinManifest(
        twin_id="tiny",
        built_at=stamp,
        bbox=(31.19, 30.09, 31.23, 30.13),
        sources=[SourceRecord(name="OSM", url="u", licence="ODbL-1.0", downloaded_at=stamp)],
    )
    save_twin(
        tmp_path,
        nodes=nodes,
        edges=edges,
        facilities=facilities,
        population=population,
        manifest=manifest,
    )
    return tmp_path
