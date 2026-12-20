"""Build a twin from open data.

Usage: python -m aegis.twin.build --twin cairo

Needs the `twin` dependency group (OSMnx, rasterio) and internet access. Downloads are
cached under data/cache/ so a rebuild does not fetch the same files again.
"""

from __future__ import annotations

import argparse
import logging
import re
from datetime import UTC, datetime
from pathlib import Path
from typing import Any

import geopandas as gpd
import h3
import numpy as np
import pandas as pd
import requests

from aegis.config import get_settings
from aegis.twin.coverage import ROAD_CLASSES, TWINS, Coverage
from aegis.twin.store import SourceRecord, TwinManifest, save_twin

log = logging.getLogger("aegis.twin.build")

H3_RESOLUTION = 9
# One raster per country; {ISO} and {iso} are its alpha-3 code in upper and lower case.
WORLDPOP_RASTERS: dict[str, str] = {
    # Central estimate: WorldPop Global2 R2025A, 2025, constrained to built-up areas.
    "2025_constrained": "https://data.worldpop.org/GIS/Population/Global_2015_2030/R2025A/2025/"
    "{ISO}/v1/100m/constrained/{iso}_pop_2025_CN_100m_R2025A_v1.tif",
    # Second estimate for the range: 2020, unconstrained, adjusted to UN national totals.
    "2020_unconstrained_unadj": "https://data.worldpop.org/GIS/Population/Global_2000_2020/2020/"
    "{ISO}/{iso}_ppp_2020_UNadj.tif",
}


def worldpop_urls(cov: Coverage) -> dict[str, list[str]]:
    """Each estimate's raster URLs, one per country the twin reaches into."""
    return {
        label: [template.format(ISO=c.upper(), iso=c.lower()) for c in cov.countries]
        for label, template in WORLDPOP_RASTERS.items()
    }


FACILITY_TAGS: dict[str, bool | str | list[str]] = {
    "amenity": ["hospital", "fire_station", "police"],
    "healthcare": "hospital",
    "emergency": "ambulance_station",
}
EXTRA_WAY_TAGS = ("name:ar", "name:en")
DEDUPE_NAMED_M = 300.0
DEDUPE_UNNAMED_M = 50.0


def _first(value: Any) -> Any:
    return value[0] if isinstance(value, list) and value else value


def _join(value: Any) -> str:
    if isinstance(value, list):
        return " / ".join(str(v) for v in value if isinstance(v, str) and v)
    return value if isinstance(value, str) else ""


def _parse_lanes(value: Any) -> int | None:
    values = value if isinstance(value, list) else [value]
    numbers = [int(m) for v in values if isinstance(v, str) for m in re.findall(r"\d+", v)]
    return max(numbers) if numbers else None


def _truthy_tag(value: Any) -> bool:
    values = value if isinstance(value, list) else [value]
    return any(isinstance(v, str) and v not in ("no", "") for v in values)


def build_roads(cov: Coverage) -> tuple[gpd.GeoDataFrame, gpd.GeoDataFrame]:
    import osmnx as ox

    ox.settings.useful_tags_way = list({*ox.settings.useful_tags_way, *EXTRA_WAY_TAGS})
    road_filter = f'["highway"~"^({"|".join(ROAD_CLASSES)})$"]'
    log.info("downloading road graph for %s", cov.twin_id)
    graph = ox.graph_from_bbox(cov.bbox, custom_filter=road_filter, simplify=True)
    # Use fallback speeds since many regions don't have maxspeed tags
    graph = ox.routing.add_edge_speeds(graph, fallback=50)
    graph = ox.routing.add_edge_travel_times(graph)
    nodes, edges = ox.graph_to_gdfs(graph)

    edges = edges.reset_index()
    out = gpd.GeoDataFrame(
        {
            "u": edges["u"].astype("int64"),
            "v": edges["v"].astype("int64"),
            "key": edges["key"].astype("int64"),
            "way_id": edges["osmid"].map(lambda v: int(_first(v))),
            "highway": edges["highway"].map(lambda v: str(_first(v))),
            "name": edges.get("name", pd.Series("", index=edges.index)).map(_join),
            "name_ar": edges.get("name:ar", pd.Series("", index=edges.index)).map(_join),
            "name_en": edges.get("name:en", pd.Series("", index=edges.index)).map(_join),
            "ref": edges.get("ref", pd.Series("", index=edges.index)).map(_join),
            "lanes": edges.get("lanes", pd.Series(None, index=edges.index))
            .map(_parse_lanes)
            .astype("Int64"),
            "oneway": edges["oneway"].astype(bool),
            "bridge": edges.get("bridge", pd.Series(None, index=edges.index)).map(_truthy_tag),
            "tunnel": edges.get("tunnel", pd.Series(None, index=edges.index)).map(_truthy_tag),
            "length": edges["length"].astype(float).round(1),
            "speed_kph": edges["speed_kph"].astype(float).round(1),
            "speed_source": edges.get("maxspeed", pd.Series(None, index=edges.index)).map(
                lambda v: "osm_maxspeed" if isinstance(_first(v), str) else "imputed_by_class"
            ),
            "travel_time": edges["travel_time"].astype(float).round(1),
        },
        geometry=edges.geometry.values,
        crs="EPSG:4326",
    )
    node_out = gpd.GeoDataFrame(
        {"x": nodes["x"].astype(float), "y": nodes["y"].astype(float)},
        geometry=nodes.geometry.values,
        index=nodes.index.astype("int64"),
        crs="EPSG:4326",
    )
    node_out.index.name = "osmid"
    log.info("roads: %d nodes, %d edges", len(node_out), len(out))
    return node_out, out


def _facility_kind(row: pd.Series) -> str:
    if row.get("amenity") == "hospital" or row.get("healthcare") == "hospital":
        return "hospital"
    if row.get("amenity") == "fire_station":
        return "fire_station"
    if row.get("amenity") == "police":
        return "police"
    return "ambulance_station"


def _dedupe(facilities: gpd.GeoDataFrame) -> gpd.GeoDataFrame:
    metric = facilities.to_crs(facilities.estimate_utm_crs())
    keep: list[int] = []
    for kind, group in metric.groupby("kind"):
        taken: list[tuple[str, Any]] = []
        for idx, row in group.iterrows():
            name = str(row["name"]).strip().lower()
            limit = DEDUPE_NAMED_M if name else DEDUPE_UNNAMED_M
            duplicate = any(
                (n == name) and geom.distance(row.geometry) < limit for n, geom in taken
            )
            if not duplicate:
                taken.append((name, row.geometry))
                keep.append(idx)
        log.info("facilities %s: kept %d of %d", kind, len(taken), len(group))
    return facilities.loc[keep]


def build_facilities(cov: Coverage) -> gpd.GeoDataFrame:
    import osmnx as ox
    from osmnx._errors import InsufficientResponseError

    try:
        raw = ox.features_from_bbox(cov.bbox, tags=FACILITY_TAGS).reset_index()
    except InsufficientResponseError:
        log.warning("No OSM facilities found for %s, returning empty GeoDataFrame", cov.twin_id)
        return gpd.GeoDataFrame(
            columns=[
                "fac_id",
                "kind",
                "name",
                "name_ar",
                "name_en",
                "operator",
                "beds",
                "emergency",
            ],
            geometry=[],
            crs="EPSG:4326",
        )
    metric = raw.to_crs(raw.estimate_utm_crs())
    points = metric.geometry.representative_point().to_crs("EPSG:4326")

    def col(name: str) -> pd.Series:
        return raw[name].fillna("").astype(str) if name in raw else pd.Series("", index=raw.index)

    public = ~col("access").isin(["private", "no", "military"]) & ~col("military").astype(bool)
    public &= ~col("police").isin(["barracks", "training_area", "offices", "checkpoint"])
    out = gpd.GeoDataFrame(
        {
            "fac_id": [f"osm-{t}-{i}" for t, i in zip(raw["element"], raw["id"], strict=True)],
            "kind": raw.apply(_facility_kind, axis=1),
            "name": col("name"),
            "name_ar": col("name:ar"),
            "name_en": col("name:en"),
            "operator": col("operator"),
            "beds": col("beds"),
            "emergency": col("emergency"),
        },
        geometry=points.values,
        crs="EPSG:4326",
    )
    return _dedupe(out.loc[public]).reset_index(drop=True)


def _download(url: str, dest: Path) -> Path:
    if dest.exists() and dest.stat().st_size > 0:
        return dest
    dest.parent.mkdir(parents=True, exist_ok=True)
    tmp = dest.with_suffix(".part")
    with requests.get(url, stream=True, timeout=120) as resp:
        resp.raise_for_status()
        with tmp.open("wb") as fh:
            for chunk in resp.iter_content(chunk_size=1 << 20):
                fh.write(chunk)
    tmp.replace(dest)
    return dest


def _raster_to_h3(path: Path, bbox: tuple[float, float, float, float]) -> pd.Series:
    import rasterio
    from rasterio.windows import from_bounds

    with rasterio.open(path) as src:
        window = from_bounds(*bbox, transform=src.transform).round_offsets().round_lengths()
        data = src.read(1, window=window, masked=True)
        transform = src.window_transform(window)
    rows, cols = np.nonzero(~np.ma.getmaskarray(data) & (np.ma.filled(data, 0) > 0))
    values = np.ma.filled(data, 0)[rows, cols].astype(float)
    xs = transform.c + (cols + 0.5) * transform.a
    ys = transform.f + (rows + 0.5) * transform.e
    cells = [h3.latlng_to_cell(lat, lon, H3_RESOLUTION) for lat, lon in zip(ys, xs, strict=True)]
    return pd.Series(values, index=pd.Index(cells, name="h3")).groupby(level=0).sum()


def build_population(cov: Coverage, cache_dir: Path) -> pd.DataFrame:
    series = {}
    for label, urls in worldpop_urls(cov).items():
        # Country rasters are blank outside their borders, so summing them per cell is exact.
        parts = [
            _raster_to_h3(_download(url, cache_dir / "worldpop" / url.rsplit("/", 1)[1]), cov.bbox)
            for url in urls
        ]
        series[label] = pd.concat(parts).groupby(level=0).sum()
    frame = pd.DataFrame(series).fillna(0.0)
    out = pd.DataFrame(
        {
            "h3": frame.index,
            "pop_low": frame.min(axis=1).round(1).values,
            "pop_central": frame["2025_constrained"].round(1).values,
            "pop_high": frame.max(axis=1).round(1).values,
        }
    )
    log.info("population: %d H3 cells, central total %.0f", len(out), out["pop_central"].sum())
    return out


def build(twin_id: str) -> Path:
    settings = get_settings()
    cov = TWINS[twin_id]
    cache_dir = settings.data_dir / "cache"
    import osmnx as ox

    ox.settings.cache_folder = str(cache_dir / "osmnx")
    ox.settings.requests_timeout = 600

    started = datetime.now(UTC)
    nodes, edges = build_roads(cov)
    facilities = build_facilities(cov)
    population = build_population(cov, cache_dir)
    osm_record = SourceRecord(
        name="OpenStreetMap (Overpass API via OSMnx)",
        url="https://www.openstreetmap.org/copyright",
        licence="ODbL-1.0",
        downloaded_at=started,
    )
    pop_records = [
        SourceRecord(name=f"WorldPop {label}", url=url, licence="CC-BY-4.0", downloaded_at=started)
        for label, urls in worldpop_urls(cov).items()
        for url in urls
    ]
    manifest = TwinManifest(
        twin_id=twin_id,
        built_at=datetime.now(UTC),
        bbox=cov.bbox,
        sources=[osm_record, *pop_records],
        notes=[
            f"Roads: {', '.join(ROAD_CLASSES)}.",
            "speed_kph comes from OSM maxspeed where tagged; elsewhere OSMnx imputes the mean "
            "tagged speed of the same road class (speed_source says which).",
            "Population: pop_central is WorldPop 2025 constrained; pop_low and pop_high are the "
            "minimum and maximum of that and WorldPop 2020 unconstrained UN-adjusted, per H3 "
            f"resolution {H3_RESOLUTION} cell.",
        ],
    )
    out_dir = settings.data_dir / "twin" / twin_id
    save_twin(
        out_dir,
        nodes=nodes,
        edges=edges,
        facilities=facilities,
        population=population,
        manifest=manifest,
    )
    return out_dir


def main() -> None:
    parser = argparse.ArgumentParser(description="Build a twin from open data.")
    parser.add_argument("--twin", choices=sorted(TWINS), required=True)
    args = parser.parse_args()
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(name)s %(message)s")
    out = build(args.twin)
    for f in sorted(out.iterdir()):
        log.info("%s %.1f MB", f.name, f.stat().st_size / 1e6)


if __name__ == "__main__":
    main()
