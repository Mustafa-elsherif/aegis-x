"""Street lines around a point, from the installed twin: the local map's real backdrop.

The interface draws these itself, so an incident is shown on its actual streets without
asking a tile server, which would learn the reader's address and the area in view.
"""

from __future__ import annotations

import math
from typing import Literal

import shapely
from pydantic import BaseModel, Field
from shapely.geometry import Point

from aegis.twin.network import M_PER_DEG_LAT, M_PER_DEG_LON_EQUATOR
from aegis.twin.query import Twin

MIN_RADIUS_M = 100.0
MAX_RADIUS_M = 6_000.0
MAX_LINES = 2_500

RoadKind = Literal["motorway", "trunk", "primary", "secondary", "tertiary"]
KINDS: tuple[RoadKind, ...] = ("motorway", "trunk", "primary", "secondary", "tertiary")


class StreetRequest(BaseModel):
    lat: float = Field(ge=-90, le=90)
    lon: float = Field(ge=-180, le=180)
    radius_m: float = Field(default=800.0, ge=MIN_RADIUS_M, le=MAX_RADIUS_M)


class Street(BaseModel):
    kind: RoadKind
    bridge: bool
    name: str | None
    name_ar: str | None
    # East and north of the requested point in whole metres: x0, y0, x1, y1, ...
    xy: list[int]


class StreetMap(BaseModel):
    twin_id: str | None
    radius_m: float
    truncated: bool
    streets: list[Street]
    attribution: str = "© OpenStreetMap contributors, ODbL 1.0"


def _text(value: object) -> str | None:
    if isinstance(value, str) and value.strip():
        return value.strip()[:80]
    return None


def _kind(value: object) -> RoadKind | None:
    base = str(value).removesuffix("_link")
    return next((k for k in KINDS if k == base), None)


def streets_around(twin: Twin | None, request: StreetRequest) -> StreetMap:
    """Streets within the radius, widest first, each two-way street once."""
    if twin is None:
        return StreetMap(twin_id=None, radius_m=request.radius_m, truncated=False, streets=[])
    m_lon = M_PER_DEG_LON_EQUATOR * math.cos(math.radians(request.lat))
    net = twin.network
    # A little over the radius, so lines run to the edge of the drawing.
    reach = request.radius_m * 1.05
    disc = shapely.transform(
        Point(0, 0).buffer(reach, quad_segs=8),
        lambda c: c / [m_lon, M_PER_DEG_LAT] + [request.lon, request.lat],
    )
    found: dict[tuple[int, int], Street] = {}
    for row in net.edges_intersecting(disc):
        attr = net.edge_attr(row)
        kind = _kind(attr["highway"])
        if kind is None:
            continue
        u, v = sorted((int(attr["u"]), int(attr["v"])))
        if (u, v) in found:
            continue
        clipped = shapely.intersection(net.edge_geometry(row), disc)
        lines = [g for g in shapely.get_parts(clipped) if g.geom_type == "LineString"]
        if not lines:
            continue
        line = max(lines, key=lambda g: float(g.length))
        xy = [
            round(value)
            for lon, lat in shapely.get_coordinates(line)
            for value in ((lon - request.lon) * m_lon, (lat - request.lat) * M_PER_DEG_LAT)
        ]
        if len(xy) < 4:
            continue
        found[(u, v)] = Street(
            kind=kind,
            bridge=bool(attr.get("bridge")) and str(attr.get("bridge")).lower() != "no",
            name=_text(attr.get("name")),
            name_ar=_text(attr.get("name_ar")),
            xy=xy,
        )
    ordered = sorted(found.values(), key=lambda s: KINDS.index(s.kind))
    return StreetMap(
        twin_id=net.manifest.twin_id,
        radius_m=request.radius_m,
        truncated=len(ordered) > MAX_LINES,
        streets=ordered[:MAX_LINES],
    )
