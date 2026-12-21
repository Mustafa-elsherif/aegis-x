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

## Physics models (4 Dec 2026)

- Sources are the TNO Yellow Book (2005), NOAA ALOHA technical documentation (2013), US EPA OCA guidance (2009), DDESB TP-20 (2018), Turner (1970), US EPA meteorological guidance (2000), the AEGL programme pages and ERG2024. NUREG-1805 could not be downloaded (NRC server refused access), so none of its values are used.
- The pool-fire view factor is integrated numerically over a tilted flame instead of using the closed-form appendix formulas. It reproduces the Yellow Book example to 0.3 %.
- Explosions use the simplified Kingery-Bulmash fits (DDESB) with EPA TNT equivalence (10 % yield). Zones: 8, 3.5 and 1 psi.
- Toxic gas zones use the 60-minute AEGL-3, AEGL-2 and AEGL-1 values. Pasquill class comes from the EPA net radiation index method with Open-Meteo cloud cover and a computed sun angle. Winds below 1 m/s are raised to 1 m/s and the result says so.
- Smoke uses Briggs plume rise from the Yellow Book (the EPA ISC3 guide could not be downloaded) and the US EPA 2024 PM2.5 categories as contours. Large fuel fires often reach the 10 km model limit; the result says so.
- UN numbers and ERG guide numbers come only from the closed table in `aegis/physics/substances.py`.

## Operations view (4 Dec 2026)

- Map: MapLibre GL 6 with the OpenFreeMap "fiord" style. Arabic map labels use the RTL text plugin 0.3.0 (BSD-2-Clause), bundled locally; it compiles WebAssembly, so the CSP allows `'wasm-unsafe-eval'` (not `'unsafe-eval'`).
- Font: Readex Pro (OFL-1.1), self-hosted. Night palette in slate blue; hazard colours are kept only for hazard zones.
- Medical allocation fills hospitals in order of travel time from one collection point outside the red zone; with one source this is the minimum-cost assignment, so OR-Tools is not needed.

## Reconstruction · 21 December 2026

- Retain a single tested dark theme. The call brief has its own readable paper treatment and print rules.
- Separate unsent observations, practice and submitted analysis. Keep undo and restore in memory to avoid silently recovering personal information on shared devices.
- Keep incident and city coordinates independent. Request street tiles only after disclosure. Do not substitute a default location for missing evidence.
- Use the existing review ledger for revision history. A stale write reloads the current history before a second attempt. No database migration or agency transport is involved.
- Replace the earlier Readex web typography. Keep Readex for PDF rendering and retain its licence. The medical solver now uses the OR-Tools flow implementation in [medical.py](../backend/aegis/agents/medical.py).
- Use upstream LangGraph SDK and LangSmith versions that removed orjson. Recheck the serializer maintenance plan before May 2027.
