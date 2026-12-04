"""Areas covered by twins. Bounding boxes are (west, south, east, north) in degrees."""

from typing import NamedTuple


class Coverage(NamedTuple):
    twin_id: str
    bbox: tuple[float, float, float, float]
    label_en: str
    label_ar: str


TWINS: dict[str, Coverage] = {
    "cairo": Coverage(
        twin_id="cairo",
        bbox=(30.85, 29.80, 31.65, 30.30),
        label_en="Greater Cairo and Giza",
        label_ar="القاهرة الكبرى والجيزة",
    ),
}

# Road classes kept in the twin: the arterial network that carries through traffic and
# ambulance runs. Residential streets are left out to keep the twin small; hospitals and
# incidents snap to the nearest arterial node and the snap distance is reported.
ROAD_CLASSES: tuple[str, ...] = (
    "motorway",
    "motorway_link",
    "trunk",
    "trunk_link",
    "primary",
    "primary_link",
    "secondary",
    "secondary_link",
    "tertiary",
    "tertiary_link",
)
