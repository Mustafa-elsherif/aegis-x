# Decisions

One line per decision, newest last.

- 2026-12-04: Project licence is MIT; any detector must be Apache-2.0 or MIT licensed (no AGPL code).
- 2026-12-04: Python dependencies managed with uv; Python pinned to 3.12.
- 2026-12-04: The version lives only in `VERSION`; the backend reads it through package metadata.
- 2026-12-04: Twin-building libraries (OSMnx, rasterio) sit in a separate `twin` dependency group so the runtime image stays small.
