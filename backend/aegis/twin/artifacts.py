"""Twin artifact names and manifest model. Kept free of heavy imports so the server can
read a manifest without loading GeoPandas."""

from __future__ import annotations

from datetime import datetime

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
