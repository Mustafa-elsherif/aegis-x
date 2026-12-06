"""Lean road network for runtime queries: snapping, routing and spatial lookups.

Loads only the columns it needs into NumPy arrays and routes with SciPy's sparse-graph
Dijkstra, so a city twin fits comfortably in a small container (see docs/decisions.md).
"""

from __future__ import annotations

import itertools
import math
import os
import threading
from dataclasses import dataclass
from pathlib import Path
from typing import Any, Literal

import numpy as np
import numpy.typing as npt
import pyarrow as pa
import pyarrow.feather as pf
import pyarrow.parquet as pq
import shapely
from scipy.sparse import csr_matrix
from scipy.sparse.csgraph import dijkstra
from scipy.spatial import cKDTree
from shapely.strtree import STRtree

from aegis.twin.artifacts import EDGES_FILE, MANIFEST_FILE, NODES_FILE, TwinManifest

M_PER_DEG_LAT = 110_540.0
M_PER_DEG_LON_EQUATOR = 111_320.0
DEFAULT_MAX_SNAP_M = 3_000.0
RUNTIME_NODES = "nodes.arrow"
RUNTIME_EDGES = "edges.arrow"
# Several engines in one process (the test suite starts one per app) load the same twin at
# once; the lock and the write-then-rename keep a reader from mapping a half-written file.
_RUNTIME_LOCK = threading.Lock()
# Geometry simplification for the runtime copy: 2 m (in degrees), far below map and model
# resolution, and it cuts the vertex count by about two thirds.
SIMPLIFY_TOLERANCE_DEG = 0.00002
ATTR_COLUMNS = (
    "u",
    "v",
    "key",
    "highway",
    "name",
    "name_ar",
    "lanes",
    "length",
    "speed_kph",
    "speed_source",
    "travel_time",
    "bridge",
    "tunnel",
)


@dataclass(frozen=True)
class Snap:
    node_id: int
    distance_m: float


@dataclass(frozen=True)
class OutsideCoverage:
    reason: Literal["outside_twin", "no_road_nearby"]
    distance_m: float


@dataclass(frozen=True)
class Route:
    node_ids: list[int]
    edge_rows: list[int]
    travel_time_s: float
    length_m: float


class RoadNetwork:
    def __init__(
        self,
        manifest: TwinManifest,
        node_ids: npt.NDArray[np.int64],
        node_lonlat: npt.NDArray[np.float64],
        attrs: dict[str, list[Any]],
        geometries: npt.NDArray[Any],
    ) -> None:
        self.manifest = manifest
        self.node_ids = node_ids
        self.node_lonlat = node_lonlat
        self._node_index = {int(n): i for i, n in enumerate(node_ids)}
        west, south, east, north = manifest.bbox
        self._lat0 = (south + north) / 2
        self._lon0 = (west + east) / 2
        self._m_per_deg_lon = M_PER_DEG_LON_EQUATOR * math.cos(math.radians(self._lat0))
        self._node_xy = self._project(node_lonlat[:, 0], node_lonlat[:, 1])
        self._kdtree = cKDTree(self._node_xy)
        self._attrs = attrs
        self._u = np.array([self._node_index[int(u)] for u in attrs["u"]], dtype=np.int64)
        self._v = np.array([self._node_index[int(v)] for v in attrs["v"]], dtype=np.int64)
        self._time = np.asarray(attrs["travel_time"], dtype=np.float64)
        self._length = np.asarray(attrs["length"], dtype=np.float64)
        self._geoms = geometries
        self._strtree = STRtree(geometries)
        self._base: tuple[csr_matrix, dict[tuple[int, int], int]] | None = None

    @property
    def segment_count(self) -> int:
        """Directed road segments (graph edges) in the twin."""
        return len(self._time)

    @classmethod
    def load(cls, root: Path) -> RoadNetwork:
        with _RUNTIME_LOCK:
            if not (root / RUNTIME_EDGES).is_file() or not (root / RUNTIME_NODES).is_file():
                prepare_runtime_files(root)
        manifest = TwinManifest.model_validate_json(
            (root / MANIFEST_FILE).read_text(encoding="utf-8")
        )
        nodes = pf.read_table(root / RUNTIME_NODES, memory_map=True)
        edges = pf.read_table(root / RUNTIME_EDGES, memory_map=True)
        attrs = {col: edges.column(col).to_pylist() for col in ATTR_COLUMNS}
        lonlat = np.column_stack(
            [nodes.column("x").to_numpy(), nodes.column("y").to_numpy()]
        ).astype(np.float64)
        geoms = shapely.from_wkb(edges.column("geometry").to_numpy(zero_copy_only=False))
        return cls(manifest, nodes.column("osmid").to_numpy(), lonlat, attrs, geoms)

    def _project(
        self, lon: npt.NDArray[np.float64], lat: npt.NDArray[np.float64]
    ) -> npt.NDArray[np.float64]:
        """Local equirectangular metres around the twin centre (error under 0.5% at city scale)."""
        return np.column_stack(
            [(lon - self._lon0) * self._m_per_deg_lon, (lat - self._lat0) * M_PER_DEG_LAT]
        )

    def _distance_to_bbox_m(self, lat: float, lon: float) -> float:
        west, south, east, north = self.manifest.bbox
        clamped = (min(max(lon, west), east), min(max(lat, south), north))
        dx = (lon - clamped[0]) * self._m_per_deg_lon
        dy = (lat - clamped[1]) * M_PER_DEG_LAT
        return math.hypot(dx, dy)

    def snap(
        self, lat: float, lon: float, *, max_snap_m: float = DEFAULT_MAX_SNAP_M
    ) -> Snap | OutsideCoverage:
        outside = self._distance_to_bbox_m(lat, lon)
        if outside > 0:
            return OutsideCoverage("outside_twin", round(outside, 1))
        point = self._project(np.array([lon]), np.array([lat]))[0]
        distance, index = self._kdtree.query(point)
        if distance > max_snap_m:
            return OutsideCoverage("no_road_nearby", round(float(distance), 1))
        return Snap(int(self.node_ids[index]), round(float(distance), 1))

    def node_position(self, node_id: int) -> tuple[float, float]:
        """(lat, lon) of a node."""
        lon, lat = self.node_lonlat[self._node_index[node_id]]
        return float(lat), float(lon)

    def nodes_outside(
        self, lat: float, lon: float, area: shapely.Geometry, *, count: int = 10, k: int = 400
    ) -> list[int]:
        """Up to `count` nodes nearest to (lat, lon) that lie outside `area` (WGS84)."""
        point = self._project(np.array([lon]), np.array([lat]))[0]
        _, indices = self._kdtree.query(point, k=min(k, len(self.node_ids)))
        found: list[int] = []
        for i in np.atleast_1d(indices):
            x, y = self.node_lonlat[int(i)]
            if not area.contains(shapely.Point(float(x), float(y))):
                found.append(int(self.node_ids[int(i)]))
                if len(found) == count:
                    break
        return found

    def _matrix(self, blocked: list[int] | None) -> tuple[csr_matrix, dict[tuple[int, int], int]]:
        if not blocked and self._base is not None:
            return self._base
        rows = np.arange(len(self._time))
        if blocked:
            rows = np.setdiff1d(rows, np.asarray(blocked, dtype=np.int64))
        # Fastest edge per (u, v): sort by u, v, time and keep the first of each pair.
        order = rows[np.lexsort((self._time[rows], self._v[rows], self._u[rows]))]
        first = np.ones(len(order), dtype=bool)
        first[1:] = (self._u[order][1:] != self._u[order][:-1]) | (
            self._v[order][1:] != self._v[order][:-1]
        )
        chosen = order[first]
        n = len(self.node_ids)
        matrix = csr_matrix((self._time[chosen], (self._u[chosen], self._v[chosen])), shape=(n, n))
        best = {
            (int(a), int(b)): int(r)
            for a, b, r in zip(self._u[chosen], self._v[chosen], chosen, strict=True)
        }
        if not blocked:
            self._base = (matrix, best)
        return matrix, best

    def travel_times_from(
        self, source: int, targets: list[int], *, blocked: list[int] | None = None
    ) -> dict[int, float]:
        matrix, _ = self._matrix(blocked)
        dist = dijkstra(matrix, directed=True, indices=self._node_index[source])
        return {t: float(dist[self._node_index[t]]) for t in targets}

    def route(self, source: int, target: int, *, blocked: list[int] | None = None) -> Route | None:
        matrix, best = self._matrix(blocked)
        src, dst = self._node_index[source], self._node_index[target]
        dist, pred = dijkstra(matrix, directed=True, indices=src, return_predecessors=True)
        if math.isinf(dist[dst]):
            return None
        path = [dst]
        while path[-1] != src:
            path.append(int(pred[path[-1]]))
        path.reverse()
        rows = [best[(a, b)] for a, b in itertools.pairwise(path)]
        return Route(
            node_ids=[int(self.node_ids[i]) for i in path],
            edge_rows=rows,
            travel_time_s=float(dist[dst]),
            length_m=float(self._length[rows].sum()),
        )

    def edges_intersecting(self, geometry: shapely.Geometry) -> list[int]:
        """Edge rows whose geometry intersects `geometry` (WGS84 lon/lat)."""
        hits = self._strtree.query(geometry, predicate="intersects")
        return sorted(int(i) for i in hits)

    def edges_at(self, node_ids: set[int]) -> list[int]:
        """Edge rows that start or end at any of the given nodes."""
        idx = [self._node_index[n] for n in node_ids if n in self._node_index]
        if not idx:
            return []
        hits = np.isin(self._u, idx) | np.isin(self._v, idx)
        return [int(r) for r in np.flatnonzero(hits)]

    def edge_attr(self, row: int) -> dict[str, Any]:
        return {col: values[row] for col, values in self._attrs.items()}

    def edge_geometry(self, row: int) -> shapely.Geometry:
        return self._geoms[row]


def prepare_runtime_files(root: Path) -> None:
    """Write uncompressed Arrow copies of the twin's nodes and edges, with simplified
    geometry, so the server can memory-map them instead of decompressing parquet."""
    nodes = pq.read_table(root / NODES_FILE, columns=["osmid", "x", "y"])
    edges = pq.read_table(root / EDGES_FILE, columns=[*ATTR_COLUMNS, "geometry"])
    geoms = shapely.from_wkb(edges.column("geometry").to_numpy(zero_copy_only=False))
    simple = shapely.simplify(geoms, SIMPLIFY_TOLERANCE_DEG, preserve_topology=True)
    edges = edges.set_column(
        edges.schema.get_field_index("geometry"),
        "geometry",
        pa.array(shapely.to_wkb(simple), type=pa.binary()),
    )
    _write_atomic(nodes, root / RUNTIME_NODES)
    _write_atomic(edges.replace_schema_metadata(None), root / RUNTIME_EDGES)


def _write_atomic(table: pa.Table, path: Path) -> None:
    tmp = path.with_name(f"{path.name}.{os.getpid()}.tmp")
    pf.write_feather(table, tmp, compression="uncompressed")
    os.replace(tmp, path)
