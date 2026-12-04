# Decisions

One line per decision, newest last.

- 2026-12-04: Project licence is MIT; any detector must be Apache-2.0 or MIT licensed (no AGPL code).
- 2026-12-04: Python dependencies managed with uv; Python pinned to 3.12.
- 2026-12-04: The version lives only in `VERSION`; the backend reads it through package metadata.
- 2026-12-04: Twin-building libraries (OSMnx, rasterio) sit in a separate `twin` dependency group so the runtime image stays small.
- 2026-12-04: Gemini via the google-genai SDK with JSON-schema output and temperature 0. Fast tier `gemini-3.5-flash-lite` (thinking minimal), strong tier `gemini-4-hydrogen` (thinking low); each falls back to the other. Measured on 4 Dec: 1.3 s and 9.4 s for a short extraction; `gemini-3.8-flash` timed out at 45 s and is not used.
- 2026-12-04: Model responses are cached by prompt id, prompt version, inputs, schema and model. Recorded responses for reference incidents are committed so replays and the offline demo work without quota.
- 2026-12-04: UN numbers and ERG guides come from a closed table keyed by substance, never from the model: in a test the fast model added "UN1203" to a report that did not state it.
