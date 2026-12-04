from datetime import UTC, datetime
from pathlib import Path

import geopandas as gpd
import pandas as pd
from shapely.geometry import LineString, Point

from aegis.twin.store import SourceRecord, TwinManifest, TwinStore, save_twin


def _tiny_twin(root: Path) -> TwinManifest:
    nodes = gpd.GeoDataFrame(
        {"osmid": [1, 2, 3], "x": [31.20, 31.21, 31.22], "y": [30.10, 30.10, 30.11]},
        geometry=[Point(31.20, 30.10), Point(31.21, 30.10), Point(31.22, 30.11)],
        crs="EPSG:4326",
    ).set_index("osmid")
    edges = gpd.GeoDataFrame(
        {
            "u": [1, 2],
            "v": [2, 3],
            "key": [0, 0],
            "highway": ["trunk", "primary"],
            "lanes": [3, 2],
            "name_ar": ["الطريق الدائري", ""],
            "length": [960.0, 1400.0],
            "speed_kph": [80.0, 50.0],
            "speed_source": ["osm", "imputed"],
            "travel_time": [43.2, 100.8],
            "bridge": [True, False],
            "tunnel": [False, False],
        },
        geometry=[
            LineString([(31.20, 30.10), (31.21, 30.10)]),
            LineString([(31.21, 30.10), (31.22, 30.11)]),
        ],
        crs="EPSG:4326",
    )
    facilities = gpd.GeoDataFrame(
        {"fac_id": ["osm-node-9"], "kind": ["hospital"], "name": ["Test"]},
        geometry=[Point(31.205, 30.105)],
        crs="EPSG:4326",
    )
    population = pd.DataFrame(
        {"h3": ["893e6265a4bffff"], "pop_low": [100.0], "pop_central": [120.0], "pop_high": [150.0]}
    )
    manifest = TwinManifest(
        twin_id="tiny",
        built_at=datetime(2026, 12, 4, tzinfo=UTC),
        bbox=(31.19, 30.09, 31.23, 30.12),
        sources=[
            SourceRecord(
                name="OpenStreetMap",
                url="https://www.openstreetmap.org",
                licence="ODbL-1.0",
                downloaded_at=datetime(2026, 12, 4, tzinfo=UTC),
            )
        ],
    )
    save_twin(
        root,
        nodes=nodes,
        edges=edges,
        facilities=facilities,
        population=population,
        manifest=manifest,
    )
    return manifest


def test_store_roundtrip_keeps_graph(tmp_path: Path) -> None:
    _tiny_twin(tmp_path)
    twin = TwinStore.load(tmp_path)
    assert twin.graph.number_of_nodes() == 3
    assert twin.graph.number_of_edges() == 2
    data = twin.graph.get_edge_data(1, 2, 0)
    assert data["lanes"] == 3
    assert data["name_ar"] == "الطريق الدائري"
    assert data["bridge"] is True
    assert twin.graph.nodes[3]["y"] == 30.11


def test_store_roundtrip_keeps_crs_and_tables(tmp_path: Path) -> None:
    manifest = _tiny_twin(tmp_path)
    twin = TwinStore.load(tmp_path)
    assert twin.edges.crs.to_epsg() == 4326
    assert twin.facilities.crs.to_epsg() == 4326
    assert twin.population["pop_high"].iloc[0] == 150.0
    assert twin.manifest == manifest
