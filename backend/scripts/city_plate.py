"""Draw the default twin as one small file for the interface: Cairo's main roads, where its
residents live and its recorded hospitals.

    uv run --with rasterio python scripts/city_plate.py

The Nile comes from the water body mask of the Copernicus GLO-30 elevation model, downloaded
from its open bucket. Everything else is read from data/twin/cairo, and the result is
written to frontend/src/assets/cairo-plate.json. The interface uses it as the backdrop of the
entry page and as the map on which an analyst picks a location, so neither needs a tile server.
"""

from __future__ import annotations

import json
import math
from pathlib import Path

import h3
import numpy as np
import pyarrow.parquet as pq
import shapely
import shapely.geometry
from shapely.ops import linemerge

ROOT = Path(__file__).resolve().parents[2]
TWIN = ROOT / "data/twin/cairo"
OUT = ROOT / "frontend/src/assets/cairo-plate.json"
# Greater Cairo from the Ring Road's western edge to New Cairo.
WEST, SOUTH, EAST, NORTH = 31.02, 29.90, 31.56, 30.19
WIDTH = 1600
COS = math.cos(math.radians((SOUTH + NORTH) / 2))
SCALE = WIDTH / ((EAST - WEST) * COS)  # pixels per degree of latitude
HEIGHT = round((NORTH - SOUTH) * SCALE)
CLASSES = {
    "motorway": ("motorway", "trunk"),
    "primary": ("primary",),
    "secondary": ("secondary",),
    "tertiary": ("tertiary",),
}
# Degrees of simplification and the shortest merged line kept, by class.
DETAIL = {
    "motorway": (0.00012, 0.0),
    "primary": (0.00016, 0.002),
    "secondary": (0.0002, 0.004),
    "tertiary": (0.0003, 0.007),
}


def project(lonlat: np.ndarray) -> np.ndarray:
    return np.column_stack([(lonlat[:, 0] - WEST) * COS * SCALE, (NORTH - lonlat[:, 1]) * SCALE])


def path(line: shapely.LineString) -> str:
    """One line as relative integer moves, a third of the size of absolute coordinates."""
    pts = np.rint(project(shapely.get_coordinates(line))).astype(int)
    keep = [0] + [i for i in range(1, len(pts)) if (pts[i] != pts[i - 1]).any()]
    pts = pts[keep]
    if len(pts) < 2:
        return ""
    steps = " ".join(f"{dx} {dy}" for dx, dy in np.diff(pts, axis=0))
    return f"M{pts[0][0]} {pts[0][1]}l{steps}".replace(" -", "-")


WATER_TILES = [
    f"https://copernicus-dem-30m.s3.amazonaws.com/Copernicus_DSM_COG_10_N{n}_00_E031_00_DEM"
    f"/AUXFILES/Copernicus_DSM_COG_10_N{n}_00_E031_00_WBM.tif"
    for n in (29, 30)
]


def water() -> str:
    """Rivers and lakes of the water body mask as one filled path, islands cut out."""
    import rasterio
    import rasterio.features
    from rasterio.merge import merge

    sources = [rasterio.open(url) for url in WATER_TILES]
    margin = 0.004
    bounds = (WEST - margin, SOUTH - margin, EAST + margin, NORTH + margin)
    mask, transform = merge(sources, bounds=bounds)
    wet = (mask[0] > 0).astype(np.uint8)
    shapes = [
        shapely.geometry.shape(geometry)
        for geometry, _ in rasterio.features.shapes(wet, mask=wet == 1, transform=transform)
    ]
    # Close the gaps that bridges leave in the mask, then smooth the pixel steps.
    body = shapely.union_all(shapes).buffer(0.0006).buffer(-0.0006)
    body = shapely.simplify(body, 0.0003)
    rings = []
    for polygon in shapely.get_parts(body):
        if polygon.area < 4e-6:
            continue
        holes = [ring for ring in polygon.interiors if shapely.Polygon(ring).area > 1.5e-6]
        rings += [polygon.exterior, *holes]
    return "".join(path(shapely.LineString(ring)) + "z" for ring in rings)


def main() -> None:
    edges = pq.read_table(TWIN / "edges.parquet", columns=["u", "v", "highway", "geometry"])
    geoms = shapely.from_wkb(edges.column("geometry").to_numpy(zero_copy_only=False))
    kinds = np.array(edges.column("highway").to_pylist())
    u, v = edges.column("u").to_numpy(), edges.column("v").to_numpy()
    _, once = np.unique(
        np.column_stack([np.minimum(u, v), np.maximum(u, v)]), axis=0, return_index=True
    )
    single = np.zeros(len(u), dtype=bool)
    single[once] = True
    frame = shapely.box(WEST, SOUTH, EAST, NORTH)
    roads = {}
    for name, members in CLASSES.items():
        picked = geoms[single & np.isin(kinds, members)]
        inside = shapely.intersection(picked, frame)
        parts = shapely.get_parts(inside)
        lines = [g for g in parts if g.geom_type == "LineString" and not g.is_empty]
        merged = linemerge(shapely.MultiLineString(lines))
        tolerance, shortest = DETAIL[name]
        parts = [
            shapely.simplify(g, tolerance)
            for g in shapely.get_parts(merged)
            if g.length >= shortest
        ]
        roads[name] = "".join(path(g) for g in parts)

    cells = pq.read_table(TWIN / "population_h3r9.parquet", columns=["h3", "pop_central"])
    people: dict[str, float] = {}
    ids, counts = (cells.column(c).to_pylist() for c in ("h3", "pop_central"))
    for cell, count in zip(ids, counts, strict=True):
        index = cell if isinstance(cell, str) else h3.int_to_str(cell)
        parent = h3.cell_to_parent(index, 8)
        people[parent] = people.get(parent, 0.0) + count
    dots = []
    for index, count in people.items():
        lat, lon = h3.cell_to_latlng(index)
        if count >= 150 and WEST < lon < EAST and SOUTH < lat < NORTH:
            x, y = project(np.array([[lon, lat]]))[0]
            # Radius grows with the square root, so the area shows the residents.
            dots.append([round(x), round(y), round(min(math.sqrt(count) / 22, 7.5), 1)])

    places = pq.read_table(TWIN / "facilities.parquet", columns=["kind", "geometry"])
    points = shapely.from_wkb(places.column("geometry").to_numpy(zero_copy_only=False))
    at = shapely.get_coordinates(shapely.centroid(points))
    hospital = np.array(places.column("kind").to_pylist()) == "hospital"
    shown = (
        hospital & (at[:, 0] > WEST) & (at[:, 0] < EAST) & (at[:, 1] > SOUTH) & (at[:, 1] < NORTH)
    )
    plate = {
        "bbox": [WEST, SOUTH, EAST, NORTH],
        "size": [WIDTH, HEIGHT],
        "water": water(),
        "roads": roads,
        "people": sorted(dots),
        "hospitals": np.rint(project(at[shown])).astype(int).tolist(),
        "attribution": "© OpenStreetMap contributors, ODbL 1.0; WorldPop, CC BY 4.0; "
        "Copernicus GLO-30 © DLR e.V. 2010-2014, © Airbus Defence and Space GmbH 2014-2018",
    }
    OUT.write_text(json.dumps(plate, ensure_ascii=False, separators=(",", ":")) + "\n", "utf-8")
    sizes = {k: len(d) for k, d in roads.items()}
    print(f"{OUT.stat().st_size:,} bytes, {sizes}, {len(dots)} cells, {shown.sum()} hospitals")


if __name__ == "__main__":
    main()
