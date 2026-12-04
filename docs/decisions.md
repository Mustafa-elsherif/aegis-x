# Decisions

One line per decision, newest last.

- 2026-12-04: Project licence is MIT; any detector must be Apache-2.0 or MIT licensed (no AGPL code).
- 2026-12-04: Python dependencies managed with uv; Python pinned to 3.12.
- 2026-12-04: The version lives only in `VERSION`; the backend reads it through package metadata.
- 2026-12-04: Twin-building libraries (OSMnx, rasterio) sit in a separate `twin` dependency group so the runtime image stays small.
- 2026-12-04: Gemini via the google-genai SDK with JSON-schema output and temperature 0. Fast tier `gemini-3.5-flash-lite` (thinking minimal), strong tier `gemini-4-hydrogen` (thinking low); each falls back to the other. Measured on 4 Dec: 1.3 s and 9.4 s for a short extraction; `gemini-3.8-flash` timed out at 45 s and is not used.
- 2026-12-04: Model responses are cached by prompt id, prompt version, inputs, schema and model. Recorded responses for reference incidents are committed so replays and the offline demo work without quota.
- 2026-12-04: UN numbers and ERG guides come from a closed table keyed by substance, never from the model: in a test the fast model added "UN1203" to a report that did not state it.
- 2026-12-04: Deploy to Render's free plan (one Docker web service, 0.1 CPU, 512 MB RAM) instead of Hugging Face Spaces, whose Docker hosting is no longer free. Interface and API stay on one origin.
- 2026-12-04: Measured in the container at 0.1 CPU / 512 MB: the server starts in about 15 s using 102 MiB, but loading the Cairo twin through GeoPandas and NetworkX peaks at 362 MB and takes 21.5 s. The runtime therefore loads roads into NumPy arrays and routes with SciPy's sparse-graph Dijkstra; GeoPandas and NetworkX are used only to build the twin.
- 2026-12-04: Render region Frankfurt (closest available region to Cairo).
- 2026-12-04: A GitHub Actions job calls /api/v1/health every 10 minutes so the free service does not sleep during judging (Render stops it after 15 minutes without traffic; 750 free hours a month cover one service).
