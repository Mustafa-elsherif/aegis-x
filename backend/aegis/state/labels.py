"""Plain labels for things the map leaves unnamed, so a reader never sees a map node id."""

from __future__ import annotations

UNNAMED_HOSPITAL: dict[str, str] = {
    "en": "Unnamed hospital",
    "ar": "مستشفى بدون اسم",
    "ar-EG": "مستشفى من غير اسم",
    "fr": "Hôpital sans nom",
    "de": "Krankenhaus ohne Namen",
    "it": "Ospedale senza nome",
}


def is_unnamed(name: object) -> bool:
    """True for a missing name and for the planner's "OSM node 687745925" placeholder."""
    text = str(name or "").strip()
    return not text or text.startswith(("OSM ", "osm-"))


def hospital_label(name: object, lang: str) -> str:
    """The hospital's own name, or a plain label in the reader's language."""
    if is_unnamed(name):
        return UNNAMED_HOSPITAL.get(lang, UNNAMED_HOSPITAL["en"])
    return str(name).strip()
