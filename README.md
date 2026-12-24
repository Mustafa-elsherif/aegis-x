<div align="center">

<img src="docs/assets/logo.svg" alt="AEGIS X logo" width="104" height="104">

# AEGIS X

**Prepare the words for an emergency call. Work out an incident on the real streets around it.**

[![CI](https://github.com/Mustafa-elsherif/aegis-x/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/Mustafa-elsherif/aegis-x/actions/workflows/ci.yml)
[![Security](https://github.com/Mustafa-elsherif/aegis-x/actions/workflows/security.yml/badge.svg?branch=main)](https://github.com/Mustafa-elsherif/aegis-x/actions/workflows/security.yml)
[![Version 3.1.0](https://img.shields.io/badge/version-3.1.0-f58220.svg)](CHANGELOG.md)
[![License: MIT](https://img.shields.io/badge/license-MIT-1b2226.svg)](LICENSE)
![Python 3.12](https://img.shields.io/badge/python-3.12-14507a.svg)
![React 19](https://img.shields.io/badge/react-19-14507a.svg)

**[Open the live product](https://aegis-x-juk8.onrender.com)** &nbsp; [العربية](README.ar.md)

</div>

![The entry page: Egypt's three emergency numbers as orange hazard plates beside a drawn map of Cairo and the Nile](frontend/screenshots/landing-en.png)

> **In danger? Call first.** In Egypt, [police 122 and civil protection 180](https://www.moi.gov.eg/home/EmergancyNumber), [ambulance 123](https://eao.gov.eg/media-center-news-details/153). AEGIS X contacts no agency and sends no alert. It is independent research software.

A fuel tanker overturns on a bridge. The first caller says the east entrance, the second says the west. Somebody has to tell the ambulance where to go, and somebody else has to decide which roads to close and how far away people should stand.

AEGIS X does two jobs around that moment, and keeps them apart:

- **For whoever is calling**, it turns what they noticed into a short brief to read out loud. No account, no map and no model are needed. The draft stays in the browser tab.
- **For the analyst**, eleven agents read a report, work out the danger zones, count who lives inside them, choose hospitals over the road network and compare six interventions. Every figure carries its source, and three checkpoints can send the work back.

| The danger, on its own streets | The way to each hospital |
|---|---|
| ![Hot, warm and cold zones of a fictional tanker fire beside 6th October Bridge](frontend/screenshots/agents-en.png) | ![Routes to five hospitals across the Nile](frontend/screenshots/paths-en.png) |

![Writing an observation, reading the brief, then analysing a fictional exercise](docs/assets/walkthrough.gif)

## New in 3.1

- **An entry page built from the city itself.** The plan behind the headline is central Cairo: 33,981 building footprints, the Nile and every street, drawn from open data. The call brief sits on it as the one white thing on the page, because it is the thing a person reads out loud.
- **The engine keeps working when the model is down.** Rules now read the injured count, the amount, the vehicles, the time and the kind of incident straight from the report, in five languages, each with the words it came from in the ledger. The Cairo exercise below is an offline run with no language model at all, and it still places twenty casualties across four hospitals.
- **One voice in two scripts.** Readex Pro carries Arabic and Latin, Zain the headlines, Geist Mono the figures; the PDF and the page share a family for the first time.

[Design](docs/design.md) &nbsp; [API guide](docs/api.md) &nbsp; [Development, testing and deployment](docs/verification.md) &nbsp; [Release notes](docs/release-notes-v3.0.0.md) &nbsp; [Credits](CREDITS.md)

## Try it in two minutes

1. [Open the product](https://aegis-x-juk8.onrender.com/). Write an observation and choose **Continue**, or select **Use choices only**. Mark the facts you have already shared. Refresh clears this in-memory draft.
2. Choose [Try safely](https://aegis-x-juk8.onrender.com/#/demo), then **Start exercise**. Pick smoke and the east entrance. Inspect the supplied D-Fire image separately. Close the crossing and save a call snapshot. Ask a second witness to choose west in another language.
3. **Review evidence** compares both accounts. With the bridge closed, the shortest road starts at B for east and A for west. Open it under **What-if**. A now ranks first for both entrances. The disagreement remains. Restore the baseline to leave the statements unchanged.
4. Open **Agent trace**. Guardian blocks a real geographic analysis of an unlocated exercise. The schematic uses a fictional graph and metres. Availability is unknown. Historical sources are optional and sorted together.
5. For the separate eleven-agent workflow, open **Review evidence**, then **Advanced hazard analysis**. Click a point on Cairo and write a fictional report. Select a plan in **What-if** and use **Save review only** to record a hypothetical choice. Inspect the ledger and download the plan.

| Calling from a phone | A practice bridge, with a real photograph | Two accounts that disagree |
|---|---|---|
| <img src="frontend/screenshots/phone-en.png" alt="The entry page on a phone" width="260"> | <img src="frontend/screenshots/replay-en.png" alt="The exercise chooser" width="420"> | <img src="frontend/screenshots/routes-en.png" alt="Comparing road lengths from two bases" width="420"> |

### Decision API

Send this JSON to `POST /api/v1/practice/review` on a local instance. The response includes possible paths, a revision, dependency IDs and the most useful question. Each question separates pairs of scenarios with different rankings. Ties favor the entrance. These counts are not probabilities.

```json
{"revision":3,"observation":"smoke","entrance":"E","second":"W","crossing":"closed","alternative":"open"}
```

Ask for the streets around a point, in metres east and north of it:

```bash
curl -s http://127.0.0.1:8000/api/v1/streets -H 'content-type: application/json' \
  -d '{"lat":30.05,"lon":31.235,"radius_m":800}'
```

## Contents

- [Try it in two minutes](#try-it-in-two-minutes)
- [What it does](#what-it-does)
- [Design choices](#design-choices)
- [Built with](#built-with)
- [Agent architecture](#agent-architecture)
- [Hallucination control in seven layers](#hallucination-control-in-seven-layers)
- [Physics models](#physics-models)
- [Digital twins for any city](#digital-twins-for-any-city)
- [Languages](#languages)
- [Vision](#vision)
- [Evaluation](#evaluation)
- [Interface](#interface)
- [Deployment](#deployment)
- [Path to deployment](#path-to-deployment)
- [Safety and data](#safety-and-data)
- [Quick start](#quick-start)
- [Repository layout](#repository-layout)
- [License](#license)

## What it does

| Input | Output |
|---|---|
| Free-text field reports in Arabic or English, with time and location | A structured incident record with every field sourced or explicitly marked unknown |
| Substance, quantity and weather (live from Open-Meteo, or archived for a past date) | Red, orange and yellow hazard zones from validated physics models |
| The city's digital twin | Population inside each zone as a low / central / high range, and the roads that cross it |
| Hospital list with capabilities | Casualty assignments solved on the road network, with burn-capable hospitals prioritised |
| The full picture | Six simulated interventions plus a baseline, ranked by a weighted harm score |
| Modelled plan | Draft commander briefing, responder instructions and public messages in five languages plus an Egyptian-dialect SMS |

The plan is advisory. Explicit reviews are recorded. No agency receives a message from this service.

## Design choices

- **Language from the model, numbers from tools.** The language model reads reports and writes
  messages. Every distance, head count, travel time and score comes from a deterministic tool and
  is written to an evidence ledger with its source and confidence.
- **Three gates, not one prompt.** An independent Guardian checks the record, the plan and the
  public messages, and can send work back or stop the run. What it cannot resolve is shown to the
  commander as unresolved, never smoothed over.
- **Validated physics and real optimisation.** Hazard zones come from published screening models
  checked against reference tables; casualties are assigned by min-cost flow on the road graph.
- **Language choice.** The interface respects the saved preference or a supported browser language and falls back to Arabic. Alert drafts support five languages, plus an Egyptian Arabic SMS variant. People must review translations before use.
- **Open geographic data.** Six installed snapshots cover specific regions. A separate build pipeline supports additional cities. Coverage and facility details vary. Avoid personal data in submissions.
- **Built to be operated.** One container, a health check, CI-gated deploys and a 512 MB hosting target. Measure peak memory with your own workload.

## Built with

| Layer | Tools |
|---|---|
| Agents and orchestration | LangGraph, Pydantic, Google Gemini through `google-genai` |
| Physics and optimisation | NumPy, SciPy, Google OR-Tools, NetworkX |
| Geospatial and twins | GeoPandas, Shapely, Uber H3, PyArrow, OpenStreetMap, WorldPop, Open-Meteo |
| Vision | YOLO11n trained with Ultralytics on CUDA PyTorch (OpenCV data pipeline) from the D-Fire dataset on Hugging Face, exported to ONNX; ONNX Runtime and Pillow at inference |
| API and documents | FastAPI, Uvicorn, ReportLab with Arabic shaping (`arabic-reshaper`, `python-bidi`) |
| Interface | React 19, TypeScript, Vite, an SVG street map drawn from the twin, optional MapLibre GL, Alexandria and IBM Plex Sans in Latin and Arabic |
| Quality and delivery | pytest, ruff, mypy, oxlint, Playwright, GitHub Actions, Docker, Render |

## Agent architecture

Eleven agents run as a LangGraph state machine. Agents hand each other typed Pydantic objects,
never free text. The language model reads and writes language; tools compute every number.

<div align="center">
<img src="docs/assets/architecture.svg" alt="The eleven-agent pipeline with its three Guardian gates" width="880">
</div>

The same graph in text form:

```mermaid
flowchart LR
    R(["Field reports<br/>text, time, location"]):::input

    subgraph S1["Stage 1 - Understand"]
        direction TB
        A1["1 Intake<br/>dual extraction"]
        A2["2 Vision<br/>image evidence"]
        A3["3 Context<br/>weather, twin, gazetteer"]
    end

    G1{{"Guardian gate 1<br/>record validation"}}:::gate

    subgraph S2["Stage 2 - Assess"]
        direction TB
        A4["4 Hazard<br/>physics zones"] --> A5["5 Exposure<br/>population, roads"] --> A6["6 Medical<br/>hospital assignment"]
    end

    G2{{"Guardian gate 2<br/>numbers vs ledger,<br/>physical bounds"}}:::gate

    subgraph S3["Stage 3 - Decide"]
        direction TB
        A7["7 Counterfactual<br/>6 interventions + baseline"] --> A8["8 Planner<br/>Incident Action Plan"]
    end

    G3{{"Guardian gate 3<br/>plan feasibility,<br/>claim entailment"}}:::gate
    A9["9 Communications<br/>5 languages + dialect SMS"]
    OUT(["Commander review<br/>and approval"]):::output
    H(["Run halted<br/>reason recorded"]):::halt

    R --> A1 & A2 & A3
    A1 & A2 & A3 --> G1
    G1 -- "retry, max 2" --> A1
    G1 -- pass --> A4
    A6 --> G2
    G2 -- pass --> A7
    A8 --> G3
    G3 -- pass --> A9 --> OUT
    G1 & G2 & G3 -. block .-> H

    classDef gate fill:#ffffff,stroke:#c4161c,color:#1b2226,stroke-width:3px;
    classDef input fill:#f58220,stroke:#14100b,color:#14100b,stroke-width:2px;
    classDef output fill:#e0efe6,stroke:#1d6a41,color:#12442a;
    classDef halt fill:#c4161c,stroke:#14100b,color:#ffffff;
```

| # | Agent | Responsibility | How numbers are produced |
|---|---|---|---|
| 0 | Orchestrator | Runs the graph, fans out stage 1, routes retries and halts | Graph code |
| 1 | Intake | Extracts the incident record from raw reports | Two independent extractions with different prompts; disagreements are kept as conflicts |
| 2 | Vision | Attaches image evidence to the record | See [Vision](#vision) |
| 3 | Context | Weather, location resolution, twin selection | Open-Meteo API, gazetteer, twin bounding boxes |
| 4 | Hazard | Hazard zones for the scenario | Physics tools only |
| 5 | Exposure | People and roads inside each zone | WorldPop on H3, OSM road graph |
| 6 | Medical | Casualty-to-hospital assignment | Road-network travel times, hospital capability table, OR-Tools min-cost flow |
| 7 | Counterfactual | Simulates interventions and ranks them | Simulator tool; heuristic effects flagged in the ledger |
| 8 | Planner | Builds the Incident Action Plan | Composes ledger facts only |
| 9 | Communications | Briefings, orders and public alerts | Language model, constrained to ledger facts |
| 10 | Guardian | Runs at the three gates | Deterministic checks, see below |

The agents are stateless; a run's state lives in its typed graph state and its evidence ledger,
which is persisted to SQLite and streamed to the interface as server-sent events.

## Hallucination control in seven layers

An emergency plan cannot contain an invented number. AEGIS X applies seven independent layers, so
that a failure in one is caught by another.

| Layer | Mechanism |
|---|---|
| 1. Numbers from tools | Distances, populations, travel times and flows are computed by code. The language model never produces a quantity. |
| 2. Typed handoffs | Every agent boundary is a Pydantic model. Malformed output is rejected, not repaired silently. |
| 3. Evidence ledger | Every fact is an append-only ledger entry with its producer and source. Downstream agents cite ledger ids. |
| 4. Closed vocabularies | Places must exist in the gazetteer or twin, substances must map to a UN number, hospitals must exist in the hospital list. |
| 5. Agreement checks | Intake runs two extractions with different prompts. Disagreement is recorded as a conflict, never averaged. |
| 6. Permission to abstain | Each field may be `unknown` with a reason. Generation runs at temperature 0. |
| 7. Guardian gates | Schema, number-to-ledger matching, places exist in the twin, verbatim quotes, physical bounds, plan feasibility and claim entailment. A failing gate returns the run for a bounded retry or halts it with the reason. |

The rules for the three gates are in [`backend/aegis/guardian/rules.py`](backend/aegis/guardian/rules.py).

## Physics models

All hazard numbers come from published screening models, each checked against a published worked
example or table with the same inputs. The full table is in [`docs/validation.md`](docs/validation.md);
the tests in `backend/tests/physics/` assert every row.

| Model | Method | Validation reference | Result |
|---|---|---|---|
| Pool fire | Thomas flame length, tilted cylinder view factor | TNO Yellow Book CPR 14E, benzene example | Heat flux at 100 m within 1.8 % |
| Explosion | TNO multi-energy, Kingery-Bulmash fit | US EPA OCA Guidance, Example 16 and Table 13 | 1 psi distance within 7 %, table rows within rounding |
| Fireball | Yellow Book fireball | US EPA OCA Table 30, Yellow Book road tanker | Burn distances within table rounding, flux within 8.6 % |
| Jet fire | Point source, Yellow Book radiated fraction | Yellow Book §6.6.2 | Radiated fraction within 0.1 % |
| Gas dispersion | Gaussian plume | Turner (1970), problems 1 to 3 | Within 2.9 % |
| Smoke | Briggs plume rise, soot yield, PM2.5 contours | Plume parts validated separately | Limits stated in every result |
| Traffic | Lane capacity by road class | FHWA PL-18-003 | Exact |

Every model result carries its stated limits, and the interface labels all outputs as screening
estimates that do not replace an on-site assessment.

## Digital twins for any city

A twin is a small set of columnar files built by one script from open, global datasets:

- **Roads**: OpenStreetMap through OSMnx, motorway to tertiary, speeds from `maxspeed` or imputed by class (ODbL 1.0).
- **Population**: WorldPop 2025 constrained and 2020 UN-adjusted grids, aggregated to H3 resolution 9 cells, giving a low / central / high range (CC BY 4.0).
- **Hospitals**: OpenStreetMap, joined with a capability file (beds, burn unit, trauma level).
- **Weather**: Open-Meteo forecast and archive APIs (CC BY 4.0).

```bash
make build-twin   # build or rebuild a twin from open data
```

At run time the engine selects the twin whose bounding box contains the first report and falls back
to the configured default. Because every source has global coverage, the same pipeline runs for any
city where OpenStreetMap and WorldPop have data.

The six installed twins supply local road, resident and hospital data. **Your city** accepts a point on the map or a coordinate pair. The browser uses `POST /api/v1/city`. Outside coverage the server returns an explicit gap. The facility list and the drawn street map work without WebGL. A modelled distance cannot establish vehicle availability.

| Twin | Role |
|---|---|
| `cairo` | Default metropolitan twin, Greater Cairo |
| `warraq-2026` | Al-Warraq Ring Road fuel tanker fire, Giza |
| `aqaba-2022` | Port chlorine release, Jordan |
| `ramses-2019` | Flammable-liquid fire, Cairo |
| `tleil-2021` | Fuel tank explosion, Akkar, Lebanon |
| `majiya-2024` | Fuel tanker explosion, Jigawa State, Nigeria |

## Languages

The interface runs in **Arabic** (right to left), **English, French, German and Italian**,
and the Ask AEGIS assistant also answers in **Egyptian Arabic**. The Communications
agent produces the commander briefing, responder orders and public alerts in **Arabic, English,
French, German and Italian**, and adds a public SMS variant in **Egyptian Arabic**, because the
people who must act on an alert read it faster in the language they speak. Message drafts require human review.

**Voice and corrections.** Use device dictation when the browser confirms an installed language. Otherwise record, play back and explicitly choose whether to ask Gemini for a transcript. Manual review stays available with no provider. Confirm the proposed text or bridge-level change before applying it. Do not assume recognition accuracy for dialects or numbers.

## Vision

The Vision agent runs in stage 1, in parallel with Intake and Context, so a photo from the scene
enters the record through the same ledger and gate 1 checks as text. Its detector is a YOLO11n
model trained on the open **D-Fire** dataset (17,221 training and 4,306 validation images, 40
epochs at 640 px), exported to ONNX and run with ONNX Runtime on the CPU. The 10.6 MB model in
`data/models/dfire.onnx` loads on demand. Peak memory depends on concurrent requests. Uploads go through `POST /api/v1/photos`, which re-encodes the image and strips
its EXIF data (location, device) before anything is stored.

Original results on the D-Fire test split (`data/models/dfire.json`):

| Class | Precision | Recall | mAP50 | mAP50-95 |
|---|---|---|---|---|
| All | 0.774 | 0.692 | **0.759** | 0.437 |
| Smoke | 0.823 | 0.768 | 0.824 | 0.509 |
| Fire | 0.725 | 0.617 | 0.693 | 0.365 |

A detection is evidence, not a verdict: it enters the ledger with its confidence and the photo it
came from, and the commander sees the boxes drawn on the image.

## Evaluation

The evaluation harness runs the five reference incidents end to end and writes
`backend/evaluation_results.json`:

```bash
make eval
```

Measured on 2026-12-06 over the five reference incidents:

| Measure | Target | Measured |
|---|---|---|
| Incident classification | at least 95 % correct | **5 / 5 (100 %)** |
| Guardian gates | every gate passes or stops the run | 14 / 15 passed; 1 returned the plan (Majiya, below) |
| Unsupported claims | 0 | 0 reached a plan; 2 items flagged unresolved (Majiya) |
| Physics validation | 100 % of published rows within tolerance | 57 / 57 physics tests pass |
| End-to-end latency | at most 60 s per incident | 1.1 s average, 1.3 s max |
| Twin coverage | at least 95 % of arterial roads | not measured by the harness |

| Incident | Class | Casualties routed | Hospitals used | Ledger entries | Gates |
|---|---|---|---|---|---|
| Aqaba 2022 | Toxic release | 265 | 2 | 22 | pass, pass, pass |
| Majiya 2024 | Flammable-liquid fire | 99 | 0 | 26 | pass, pass, return |
| Ramses 2019 | Flammable-liquid fire | 40 | 8 | 22 | pass, pass, pass |
| Al-Tleil 2021 | Explosion | 79 | 2 | 23 | pass, pass, pass |
| Al-Warraq 2026 | Flammable-liquid fire | 26 | 6 | 22 | pass, pass, pass |

Majiya is the honest failure. Its twin, a rural stretch of the Kano to Nguru road in Jigawa State,
contains no hospital in the open data, so the plan cannot send its 99 casualties anywhere. Gate 3 returned the
plan to the Planner twice, then let it through with the two gaps listed as unresolved for the
commander instead of inventing a destination. Latency was measured with the response cache on
the evaluation machine already warm; a run that has to call the language model for every step
takes longer, bounded by the model's response time. What is measured on every commit:

- **271 offline backend tests** (`pytest -m "not network"`), including the 57 physics tests.
- **31 browser tests**: the call brief, the exercise, a full analysis, the maps, five languages, 320 px screens and the page without WebGL or network tiles.
- **Lint, format and static types**: ruff and mypy on the backend, TypeScript build on the frontend.
- **Image build**: the production container is built in CI.

<div align="center">
<img src="frontend/screenshots/evaluation-en.png" alt="Evaluation view" width="880">
<br><sub>Evaluation view: targets from the brief beside the measured values from the run above.</sub>
</div>

## Interface

![Revision review](frontend/screenshots/revision-en.png)

### Correct a report and hand it over

1. Start with an observation, a source and an entrance. Save a snapshot of the statements you already shared. Changing language preserves the snapshot. A conflicting second account withdraws entrance certainty.
2. Select **Review evidence → Check dependencies**. The optional POST to `/api/v1/review` compares revisions using field presence, source categories, timestamps and conflict flags. No prose, image, identity or coordinates are accepted. Expand an output to inspect its evidence IDs. Dated observations age from observation, otherwise from entry. Reminders after 15 minutes for sight, 10 for hearing or vision, and 5 for forwarded or unknown accounts are review prompts only.
3. Correct the landmark. The previous check is labelled as superseded. Recheck to see which dependencies changed. Download the previewed, redacted handover. A saved copy cannot update itself.
4. In the separate operator workflow, **What-if → Test assumptions** reuses the heuristic model with one benefit removed at a time. A changed first place flags sensitivity. Public drafts require a human comparison with the generated source for that language. Material edits disable copying. This does not validate translations against reality or send alerts.

The session cookie expires after an hour. Cleanup checks every five minutes for new settled runs and marked uploads older than one hour while the process runs. Running tasks, interrupted processes, database pages and older archives may outlast that interval. Delete a settled analysis with **Discard this analysis**. New live runs do not read or write the shared language response cache.


| Preparing the brief | Tracing the agents |
|---|---|
| ![Observation, source and the brief](frontend/screenshots/console-en.png) | ![Every agent, its time and its evidence](frontend/screenshots/trace-en.png) |

The report and the incident map work without WebGL2. The outside tile map is optional. The local assistant reads the current fields. Advanced chat uses run-scoped evidence. The existing physics, exposure, optimization and multilingual planning pipeline remains separate from public drafts.

## Deployment

Docker builds the React app and FastAPI service into one image. Run `docker compose up --build`. [Render configuration](render.yaml) targets main after CI passes. Allow for [cold starts and ephemeral files](https://render.com/docs/free). A service worker caches only a static text help sheet after a successful visit in supported browsers. The first visit needs connectivity.

## Path to deployment

This preview needs operational validation, independent clinical and safety review, approved retention rules and partner agreements before field use. `GET /api/v1/partners` reports no enabled channel. The local contract has no dispatch adapter.

## Safety and data

- Only the caller starts a dial link. No SMS, dispatch, tracking or acknowledgements. Never enter personal information in a shared demonstration.
- The ordinary brief is in browser memory. Explicit directory lookups send coordinates to this server. The installed Cairo OpenStreetMap snapshot (4 December 2026) has 292 hospital records, 21 fire stations, two ambulance bases and no police records. Missing data does not indicate safety. Straight-line distances are approximate. Optional analyst road lengths follow a fastest directed path between snapped nodes. They exclude approach offsets.
- Advanced analysis can contact weather and model providers. The street map is drawn from this server. Choosing **Load street map** shares the displayed area and IP address with OpenFreeMap. Both photo flows flatten opaque covers locally before explicit upload. Two frames can be compared locally for review. The comparison rejects major alignment, brightness or quality problems and cannot establish spread. The detector cannot establish cause or safety.
- **API change in 2.0**. Keep the creating client's HttpOnly cookie when reading a run, media, stream, trace, chat or PDF. Access ends after one hour or process restart. Files can outlive that access until storage cleanup. SQLite is local. The decision endpoint checks the prior revision and scenario. See [security notes](SECURITY.md).
- Historical runs may reuse exact cached model responses. The synthetic graph submits structured values only. Its numbers describe hypothetical roads. The earlier evaluation above uses recorded inputs. Majiya still lacks hospital coverage.

## Quick start

Use Python 3.12, uv and Node 24. From the repository root run the following commands.

```bash
cd frontend
npm ci
npm run lint
npm run build
cd ../backend
uv sync --locked --group dev
uv run pytest -m "not network"
uv run uvicorn aegis.api.app:create_app --factory --host 127.0.0.1 --port 8000
```

Visit `http://127.0.0.1:8000`. For hot reload run `npm run dev` from frontend in another terminal. With the built interface, an offline model configuration and an isolated local runtime, run `npx playwright test` from frontend with Chromium installed. The 31 cases include a service worker test that requires the production build. Set `AEGIS_LOCAL_URL` to your loopback production origin when testing the build. `LLM_OFFLINE=true` disables external language calls. Add `NETWORK_OFFLINE=true` for a local server with external weather and language providers off. The browser tests separately block external tiles.

## Repository layout

```
backend/aegis/
  agents/      the eleven agents
  graph/       LangGraph wiring, gates and retries
  guardian/    gate rules
  physics/     hazard models
  twin/        twin build and spatial queries
  ledger/      evidence ledger and run store
  llm/         model client and response cache
  api/         FastAPI app and run engine
  state/       typed incident record and plan models
  tools/       tool adapters (weather, fire and smoke detector)
frontend/      React and Vite interface
data/          twins, reference incidents, hospital capabilities, sources
data/models/   the ONNX detector and its model card
docs/          design, decisions and physics validation
```

The two drawings that ship with the interface come from scripts in `backend/scripts/`:
`city_plate.py` draws Cairo, and `exercise_plate.py` records the fictional run on the entry page.

Data sources and their licences are listed in [`data/SOURCES.md`](data/SOURCES.md).

## License

Released under the [MIT License](LICENSE). Data and assets keep the licence of their source:

- **OpenStreetMap** roads and hospitals, © OpenStreetMap contributors (ODbL 1.0)
- **WorldPop** population grids and **Open-Meteo** weather (CC BY 4.0)
- **OpenFreeMap** base-map tiles, built from OpenStreetMap data
- **D-Fire** fire and smoke dataset (de Venâncio et al., 2022), used to train the detector
- **Copernicus GLO-30** water mask, © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018, provided under COPERNICUS by the European Union and ESA
- **Photographs** by Dickelbers (CC BY 4.0) and Faris El-Gwely (CC BY-SA 4.0), from Wikimedia Commons
- **Alexandria**, **IBM Plex** and **Readex Pro** fonts (SIL Open Font License 1.1)

The interface lists the same credits on its licences page, and [CREDITS.md](CREDITS.md) has the details.

---

Designed, developed and maintained by **[Mustafa ElSherif](https://github.com/Mustafa-elsherif)**. Supervised by Dr. Nehal Anees.
