"""Areas covered by twins. Bounding boxes are (west, south, east, north) in degrees."""

from typing import NamedTuple


class Coverage(NamedTuple):
    twin_id: str
    bbox: tuple[float, float, float, float]
    label_en: str
    label_ar: str
    # ISO 3166-1 alpha-3 codes of every country the box reaches into. WorldPop publishes one
    # raster per country, each blank outside its borders, so the population is their sum.
    countries: tuple[str, ...] = ("EGY",)


TWINS: dict[str, Coverage] = {
    "cairo": Coverage(
        twin_id="cairo",
        bbox=(30.85, 29.80, 31.65, 30.30),
        label_en="Greater Cairo and Giza",
        label_ar="القاهرة الكبرى والجيزة",
    ),
    "aqaba-2022": Coverage(
        twin_id="aqaba-2022",
        bbox=(34.80, 29.25, 35.15, 29.50),
        label_en="Aqaba port area (chlorine release, 2022)",
        label_ar="منطقة ميناء العقبة (تسرب الكلور، 2022)",
        # The head of the gulf: Aqaba, Eilat, Taba and Haql share the box.
        countries=("JOR", "ISR", "EGY", "SAU"),
    ),
    "majiya-2024": Coverage(
        twin_id="majiya-2024",
        bbox=(9.30, 12.15, 9.65, 12.45),
        label_en="Majiya fuel tanker explosion (2024)",
        label_ar="انفجار شاحنة الوقود في ماجيا (2024)",
        countries=("NGA",),
    ),
    "ramses-2019": Coverage(
        twin_id="ramses-2019",
        bbox=(31.20, 30.03, 31.30, 30.09),
        label_en="Ramses Station crash and fire (2019)",
        label_ar="حادث محطة رمسيس (2019)",
    ),
    "tleil-2021": Coverage(
        twin_id="tleil-2021",
        bbox=(36.05, 34.54, 36.20, 34.66),
        label_en="Al-Tleil fuel tank explosion (2021)",
        label_ar="انفجار خزان الوقود في التليل (2021)",
        # The north edge of the box crosses the Nahr al-Kabir into Syria.
        countries=("LBN", "SYR"),
    ),
    "warraq-2026": Coverage(
        twin_id="warraq-2026",
        bbox=(31.10, 30.05, 31.30, 30.15),
        label_en="Al-Warraq Ring Road fuel tanker fire (2026)",
        label_ar="حريق شاحنة الوقود في الطريق الدائري، الوراق (2026)",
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
