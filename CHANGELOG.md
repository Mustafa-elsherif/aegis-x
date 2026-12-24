# Changelog

All notable changes to this project are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses
[Semantic Versioning](https://semver.org/).

## [Unreleased]

## [3.1.0] - 2026-12-25

### Added

- Rules that read a report when no language model answers: the number of injured people, the amount of substance, the vehicles, the time and the kind of incident, in the five interface languages. Each reading is written to the ledger with the words it came from, so an offline run now plans for the casualties instead of leaving them unknown. 23 tests cover the phrases, and the denials ("no fire", "مفيش نار") that must not become facts.
- A new entry page: the plan of central Cairo drawn from 33,981 open building footprints, the call brief as a white card on it, and the recorded Cairo exercise with its hospitals, patients, ranked plans and per-agent timings.

### Changed

- Typefaces: Readex Pro for reading in Arabic and Latin, Zain for headlines in both scripts, Geist Mono for figures. The PDF and the page now share one family.
- The entry page is dark, as a plan at night; the tools stay on the light operations surface.

## [3.0.0] - 2026-12-24

### Added

- `POST /api/v1/streets`: the main streets of the installed twin around a point, in metres, so the interface can draw an incident on its real streets without a tile provider.
- A street map written for the project: names, closures, numbered hospitals, routes, wind drift and a scale, with zoom, drag, keyboard control and a click that chooses the location.
- Greater Cairo as one bundled drawing of roads, hospitals, residents and the Nile. It is the backdrop of the entry page and the map an analyst starts from.
- An explanation under the first screen with two photographs from Egypt, one recorded engine run, the three barriers and the measured results.
- Browser tests for the maps, and a CI job that runs the whole browser suite before a deploy.
- `CREDITS.md`, `robots.txt`, and scripts that rebuild both drawings.

### Changed

- The interface is rebuilt on a light printed-map palette, Alexandria and IBM Plex Sans. Call numbers and main actions use the orange hazard plate of a fuel tanker.
- The analysis menu is one row on a phone, and the map keeps its height while the page scrolls.
- Photographs, typefaces and water data are credited on the licences page.
- The project is now developed and maintained by Mustafa ElSherif alone. Earlier members are named in `CREDITS.md`.

### Removed

- The drawn contour backdrops, the previous fonts and the text-only map placeholder.

### Fixed

- The commander brief no longer sits beside an empty column on the alerts page.
- The step numbers of the agents have their gap back in Arabic.

## [2.1.0] - 2026-12-21

### Added

- A shared five-language interface for private call preparation, isolated exercises, analysis and methodology.
- In-tab revision restoration, a street map opt-in, source-linked distance changes and a read-only decision timeline.
- Capability discovery and bounded review history under the existing v1 API. Existing session cookies and review revision rules still apply.

### Changed

- Split the map, media tools and reading pages into on-demand bundles. Compress public bundles and keep private responses out of caches.
- Keep city lookups separate from incident coordinates. Accept Arabic numerals and reject incomplete coordinate pairs. Make failure recovery explicit.
- Replace the retired entry screen and its font dependency. Update the walkthrough, architecture, multilingual offline help and test instructions.

### Security

- Update LangGraph SDK and LangSmith to remove orjson from the locked runtime. Exclude private demo files from container builds.
- Report actual configured AI transport when network access is disabled. Street tiles require an explicit action.

Research software. All model outputs and saved reviews require a person to check them. No agency dispatch is available.

## [2.0.0] - 2026-12-20

Research preview. Existing API clients must keep the issuing session cookie for incident and photo resources.

- Added field-level expiry, redacted shift handover, cross-revision dependencies and optional blocked edges.
- Added a local schematic for model zones and route geometry, offline city coverage checks and sensitivity comparisons.
- Added shared camera and voice review, on-device dictation detection and local frame comparison.
- Disabled live response caching and public coordinate lookups for city profiles. Added session cleanup and explicit discard.
- Added a map-independent brief, silent choices, private witness comparison and explicit Egypt contact links.
- Replaced automatic playback with a library and an isolated fictional road exercise.
- Added shortest-path comparisons, evidence and Guardian trace, local directory search and an offline help sheet.
- Added explicit revision-checked scenario reviews and isolated MapLibre startup failures.
- No agency transport or dispatch. Model and data coverage limits remain documented in both guides.

## [1.0.0] - 2026-12-06

First complete release.

### Added
- Eleven-agent LangGraph pipeline: intake, vision and context in parallel, then hazard,
  exposure, medical, what-if, planner and comms, with three Guardian gates that send a stage
  back (up to two returns) when a number cannot be traced to a tool.
- Evidence ledger: every figure on screen links to the tool call that produced it.
- Hazard models: pool fire, fireball and jet fire, TNT-equivalent blast, Gaussian plume and
  puff with AEGL thresholds, and smoke screening; live weather from Open-Meteo.
- City twins from open data (OSM roads and facilities, WorldPop population on H3) for Greater
  Cairo and five documented incidents in Egypt, Jordan, Lebanon and Nigeria; Your city mode
  builds a twin for any point.
- Hospital assignment as an OR-Tools min-cost flow; road closures on links into the cordon.
- Fire and smoke detector (YOLO11n trained on D-Fire, exported to ONNX): mAP50 0.759,
  mAP50-95 0.437, precision 0.774, recall 0.692.
- Voice reports transcribed word for word in the language spoken, Egyptian Arabic kept.
- Ask AEGIS: questions about the live incident answered in Arabic, Egyptian Arabic, English,
  French, German and Italian, grounded in the ledger with sources.
- What-if mode scoring the plan against alternatives on four harm measures.
- Incident action plan PDF in the reader's language (Arabic right to left with joined letters;
  English, French, German and Italian left to right); public alerts sized for GSM-7 and UCS-2
  SMS.
- Map-first console with agent trace, replays of five documented incidents and an Evaluation
  page read from a recorded run.
- FastAPI service at /api/v1 serving the built interface from the same origin; Docker image
  and Render Blueprint.
- Product site with landing, How it works diagram, About page, favicon, social preview and a
  not-found page.
- One-click replay of Al-Warraq from the landing page, and a sample fire photo (a CC0 D-Fire
  test frame) to try the detector in one click.
- Recorded model answers for every report of the five reference incidents (data/llm_cache),
  so replays run in full without a GEMINI_API_KEY; chat falls back to an offline template.
- Guardian counter: chat answers holding numbers the plan does not contain are withheld, and
  the count of blocked claims is shown in Ask and the console.

### Fixed
- Input validation on twin lookup and a sanitised health endpoint.
- Twin population drawn from every country a twin covers.
- Chat answers give whole head counts, digits, correct accents and place names in the answer's
  language.
