"""Read and write the compact twin artifacts (parquet tables plus a JSON manifest)."""

from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime
from pathlib import Path
from typing import Any

import geopandas as gpd
import networkx as nx
import pandas as pd
from pydantic import BaseModel

NODES_FILE = "nodes.parquet"
EDGES_FILE = "edges.parquet"
FACILITIES_FILE = "facilities.parquet"
POPULATION_FILE = "population_h3r9.parquet"
MANIFEST_FILE = "manifest.json"


class SourceRecord(BaseModel):
    name: str
    url: str
    licence: str
    downloaded_at: datetime
    snapshot: str | None = None


class TwinManifest(BaseModel):
    twin_id: str
    built_at: datetime
    bbox: tuple[float, float, float, float]
    sources: list[SourceRecord]
    notes: list[str] = []


def save_twin(
    root: Path,
    *,
    nodes: gpd.GeoDataFrame,
    edges: gpd.GeoDataFrame,
    facilities: gpd.GeoDataFrame,
    population: pd.DataFrame,
    manifest: TwinManifest,
) -> None:
    root.mkdir(parents=True, exist_ok=True)
    nodes.to_parquet(root / NODES_FILE, compression="zstd")
    edges.to_parquet(root / EDGES_FILE, compression="zstd")
    facilities.to_parquet(root / FACILITIES_FILE, compression="zstd")
    population.to_parquet(root / POPULATION_FILE, compression="zstd", index=False)
    (root / MANIFEST_FILE).write_text(manifest.model_dump_json(indent=2), encoding="utf-8")


def _build_graph(nodes: gpd.GeoDataFrame, edges: gpd.GeoDataFrame) -> nx.MultiDiGraph:
    graph: nx.MultiDiGraph = nx.MultiDiGraph(crs="EPSG:4326")
    for node_id, x, y in zip(nodes.index, nodes["x"], nodes["y"], strict=True):
        graph.add_node(int(node_id), x=float(x), y=float(y))
    attr_cols = [c for c in edges.columns if c not in ("u", "v", "key")]
    for row in edges[["u", "v", "key", *attr_cols]].itertuples(index=False, name=None):
        u, v, key, *values = row
        attrs: dict[str, Any] = {
            col: (val.item() if hasattr(val, "item") else val)
            for col, val in zip(attr_cols, values, strict=True)
        }
        graph.add_edge(int(u), int(v), key=int(key), **attrs)
    return graph


@dataclass(frozen=True)
class TwinStore:
    """One twin loaded in memory. Immutable after load; agents only read it."""

    root: Path
    manifest: TwinManifest
    nodes: gpd.GeoDataFrame
    edges: gpd.GeoDataFrame
    facilities: gpd.GeoDataFrame
    population: pd.DataFrame
    graph: nx.MultiDiGraph

    @classmethod
    def load(cls, root: Path) -> TwinStore:
        nodes = gpd.read_parquet(root / NODES_FILE)
        edges = gpd.read_parquet(root / EDGES_FILE)
        return cls(
            root=root,
            manifest=TwinManifest.model_validate_json(
                (root / MANIFEST_FILE).read_text(encoding="utf-8")
            ),
            nodes=nodes,
            edges=edges,
            facilities=gpd.read_parquet(root / FACILITIES_FILE),
            population=pd.read_parquet(root / POPULATION_FILE),
            graph=_build_graph(nodes, edges),
        )
