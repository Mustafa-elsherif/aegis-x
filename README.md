<div align="center">

<img src="docs/assets/logo.svg" alt="AEGIS X logo" width="112" height="112">

# AEGIS X

**Eleven agents turn the first raw reports of a fire, explosion or chemical release into a checked
Incident Action Plan, with every number traced to the tool that produced it.**

LangGraph · Google Gemini · YOLO11 · PyTorch · Hugging Face · ONNX Runtime · FastAPI · React · MapLibre

[![CI](https://github.com/Mustafa-elsherif/aegis-x/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/Mustafa-elsherif/aegis-x/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-2b2b2b.svg)](LICENSE)
![Python 3.12](https://img.shields.io/badge/python-3.12-2b2b2b.svg)
![React 19](https://img.shields.io/badge/react-19-2b2b2b.svg)
![Docker](https://img.shields.io/badge/deploy-single%20container-2b2b2b.svg)
[![Version 1.0.0](https://img.shields.io/badge/version-1.0.0-2b2b2b.svg)](CHANGELOG.md)
[![Live demo](https://img.shields.io/badge/live%20demo-aegis--x-1f6feb.svg)](https://aegis-x-juk8.onrender.com)

**[Open the live demo](https://aegis-x-juk8.onrender.com)**

[العربية](README.ar.md)

</div>

---

In the first hour of a fire, explosion or chemical release, an incident commander has fragmented
reports, no shared picture and minutes to decide where the cordon goes, which roads close, which
hospitals take the burns and what the public is told. AEGIS X turns those raw reports into a
checked Incident Action Plan: hazard zones computed from physics, exposed population from open
census grids, hospital assignments solved on the real road network, ranked what-if alternatives,
and multilingual public messages. Every number is traceable to the tool that produced it, and
three independent gates stop the run before anything unsupported reaches a decision maker.

The system is city-agnostic. A city is described by a **digital twin** built from open global
data (OpenStreetMap roads and hospitals, WorldPop population on an H3 grid). Adding a city means
building its twin with the same script, not writing new code. The repository ships six twins; the
**Al-Warraq, Giza 2026** fuel tanker fire is the reference incident used throughout the
documentation, alongside historical cases from Egypt (Ramses 2019), Jordan (Aqaba 2022),
Lebanon (Al-Tleil 2021) and Nigeria (Majiya 2024).

<div align="center">
<img src="docs/assets/walkthrough.gif" alt="Walkthrough: a live run of Al-Warraq from first report to approved plan, then the agent trace, alerts, what-if, replay and the Arabic interface" width="880">
<br><sub>A live run of the Al-Warraq reference incident: first report, eleven agents, the plan, the agent trace, alerts, what-if, replay and the Arabic interface.</sub>
</div>

## Try it in two minutes

You can try it live at **<https://aegis-x-juk8.onrender.com>** — a free Render instance, so the
first request after it has been idle takes about a minute to wake up.

1. Open the landing page and press **Replay Al-Warraq** (or go straight to `#/demo`). The first
   report of the November 2026 tanker fire goes in and the eleven agents build the plan in front
   of you; with the recorded model answers a replay finishes in about two seconds.
2. In the console, open the agent trace to see each step, the evidence ledger and the three Guardian
   verdicts, then the what-if panel for the six ranked interventions.
3. Download the Incident Action Plan as a PDF in the interface language (Arabic, English, French,
   German or Italian), and ask the assistant a question in any of them, or in Egyptian Arabic.
4. Press **Try the sample photo** to run the fire and smoke detector on
   [`frontend/public/samples/fire-sample.jpg`](frontend/public/samples/fire-sample.jpg).
5. Open **Your city** and click any point on Earth: inside a built twin you see its roads, residents
   and hospitals; anywhere else (Lisbon, for example) roads and hospitals are read live from
   OpenStreetMap.

Steps 1 to 4 work with no key at all: without `GEMINI_API_KEY` the five reference replays run on
the recorded answers in `data/llm_cache`, the assistant answers from its offline template, and the
voice report says it needs the key.

<div align="center">
<img src="frontend/screenshots/landing-en.png" alt="Landing page" width="880">
<br><sub>Landing page: the incident brief, the network status and the entry point to a live run.</sub>
</div>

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
| The approved plan | Commander briefing, responder orders and public alerts in five languages plus an Egyptian-dialect SMS |

The commander stays in command: the plan is advisory, approvals are recorded, and every estimate is
labelled as an estimate.

## Design choices

- **Language from the model, numbers from tools.** The language model reads reports and writes
  messages. Every distance, head count, travel time and score comes from a deterministic tool and
  is written to an evidence ledger with its source and confidence.
- **Three gates, not one prompt.** An independent Guardian checks the record, the plan and the
  public messages, and can send work back or stop the run. What it cannot resolve is shown to the
  commander as unresolved, never smoothed over.
- **Validated physics and real optimisation.** Hazard zones come from published screening models
  checked against reference tables; casualties are assigned by min-cost flow on the road graph.
- **Arabic first.** The interface opens in Arabic, right to left. Alerts go out in five languages
  and an Egyptian-dialect SMS, and reports can be spoken in the caller's own dialect.
- **Any city, open data only.** A twin is built from global open sources, so the same code runs
  for Cairo, Aqaba, Akkar or Jigawa. No personal data is collected.
- **Built to be operated.** One container, a health check, CI-gated deploys and a 512 MB footprint.

## Built with

| Layer | Tools |
|---|---|
| Agents and orchestration | LangGraph, Pydantic, Google Gemini through `google-genai` |
| Physics and optimisation | NumPy, SciPy, Google OR-Tools, NetworkX |
| Geospatial and twins | GeoPandas, Shapely, Uber H3, PyArrow, OpenStreetMap, WorldPop, Open-Meteo |
| Vision | YOLO11n trained with Ultralytics on CUDA PyTorch (OpenCV data pipeline) from the D-Fire dataset on Hugging Face, exported to ONNX; ONNX Runtime and Pillow at inference |
| API and documents | FastAPI, Uvicorn, ReportLab with Arabic shaping (`arabic-reshaper`, `python-bidi`) |
| Interface | React 19, TypeScript, Vite, MapLibre GL with right-to-left text, Readex Pro, IBM Plex Mono |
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

    classDef gate fill:#2a1f05,stroke:#F2A007,color:#EDE9E2,stroke-width:2px;
    classDef input fill:#1b1a17,stroke:#EDE9E2,color:#EDE9E2;
    classDef output fill:#0f2a17,stroke:#5bbf7a,color:#EDE9E2;
    classDef halt fill:#2a0f0f,stroke:#d9534f,color:#EDE9E2;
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

This deployment ships the six twins below. In **Your city** mode a click inside one of them shows its
roads, residents and hospitals; a click anywhere else reads arterial roads and hospitals live from
OpenStreetMap through the public Overpass API (with a mirror as fallback). That lookup can take about
half a minute, has no population figure, and says so plainly when both servers are busy. Plans run
on a built twin.

| Twin | Role |
|---|---|
| `cairo` | Default metropolitan twin, Greater Cairo |
| `warraq-2026` | Reference incident: Al-Warraq Ring Road fuel tanker fire, Giza |
| `aqaba-2022` | Port chlorine release, Jordan |
| `ramses-2019` | Flammable-liquid fire, Cairo |
| `tleil-2021` | Fuel tank explosion, Akkar, Lebanon |
| `majiya-2024` | Fuel tanker explosion, Jigawa State, Nigeria |

## Languages

The interface runs in **Arabic** (default, right to left), **English, French, German and Italian**,
and the Ask AEGIS assistant also answers in **Egyptian Arabic**. The Communications
agent produces the commander briefing, responder orders and public alerts in **Arabic, English,
French, German and Italian**, and adds a public SMS variant in **Egyptian Arabic**, because the
people who must act on an alert read it faster in the language they speak. Every message is built
only from ledger facts and passes gate 3 before release.

**Voice reports.** A caller can record a report in the console instead of typing it. The audio goes
to `POST /api/v1/voice`, which asks the language model for a word-for-word transcript in the
speaker's own language and dialect (Egyptian Arabic stays Egyptian Arabic, nothing is translated or
summarised) and returns the detected language with the model that heard it. The transcript lands in
the report box for the caller to check before it is sent, so a mishearing is caught by a person, not
passed to the pipeline.

## Vision

The Vision agent runs in stage 1, in parallel with Intake and Context, so a photo from the scene
enters the record through the same ledger and gate 1 checks as text. Its detector is a YOLO11n
model trained on the open **D-Fire** dataset (17,221 training and 4,306 validation images, 40
epochs at 640 px), exported to ONNX and run with ONNX Runtime on the CPU. The 10.6 MB model in
`data/models/dfire.onnx` is loaded on the first photo, not at start-up, so the service stays inside
a 512 MB instance. Uploads go through `POST /api/v1/photos`, which re-encodes the image and strips
its EXIF data (location, device) before anything is stored.

Measured on the D-Fire validation split (`data/models/dfire.json`):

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
| Physics validation | 100 % of published rows within tolerance | 56 / 56 physics tests pass |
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

- **204 backend tests** (`pytest -m "not network"`), including the 56 physics validation tests.
- **Lint, format and static types**: ruff and mypy on the backend, TypeScript build on the frontend.
- **Image build**: the production container is built in CI.

<div align="center">
<img src="frontend/screenshots/evaluation-en.png" alt="Evaluation view" width="880">
<br><sub>Evaluation view: targets from the brief beside the measured values from the run above.</sub>
</div>

## Interface

<table>
<tr>
<td width="50%"><img src="frontend/screenshots/console-en.png" alt="Console"><br><sub><b>Console.</b> Map first: the incident rail on one side, the eleven agents with call sign, status and last action on the other, the pipeline strip and the Ask AEGIS bar below.</sub></td>
<td width="50%"><img src="frontend/screenshots/agents-en.png" alt="Agents after a run"><br><sub><b>Agents.</b> After a run each agent shows its real status and last action; hazard zones and routes are drawn on the map.</sub></td>
</tr>
<tr>
<td width="50%"><img src="frontend/screenshots/trace-en.png" alt="Agent trace"><br><sub><b>Agent trace.</b> Every node of the graph with its measured duration, ledger entries and guardian verdict.</sub></td>
<td width="50%"><img src="frontend/screenshots/replay-en.png" alt="Replay view"><br><sub><b>Replay.</b> The Al-Warraq record, entry by entry, each with its source and confidence; clock-time entries can be replayed through the agents.</sub></td>
</tr>
<tr>
<td width="50%"><img src="frontend/screenshots/about-en.png" alt="About view"><br><sub><b>About.</b> Method, data sources, licences and limits.</sub></td>
<td width="50%"><img src="frontend/screenshots/console-ar.png" alt="Console in Arabic"><br><sub><b>Arabic, right to left.</b> The same console in the default language.</sub></td>
</tr>
</table>

## Deployment

AEGIS X ships as **one Docker image**: a Node stage builds the React interface, and a Python 3.12
stage serves both the API and the static interface from a single FastAPI process. The image
carries the six twins, the reference incidents and the ONNX fire and smoke detector; the only
outside calls are to the language model and the weather service. A live instance of this image runs
on Render's free tier at <https://aegis-x-juk8.onrender.com>.

```bash
docker compose up --build        # http://localhost:10000
```

[`render.yaml`](render.yaml) deploys the same image to Render as a single web service (free
plan, Frankfurt) with a health check on `/api/v1/health` and automatic deploys only after CI
passes. Heavy libraries and the detector load on first use, so the service fits a 512 MB
instance. The one secret, `GEMINI_API_KEY`, is set in the Render dashboard, never in the
repository. The container runs as a non-root user.

## Path to deployment

- **Who uses it**: civil-protection and emergency-operations centres, industrial-park and port
  safety teams, and hospital networks that receive mass-casualty dispatches.
- **Pilot**: one city twin, read-only alongside existing procedures, measured against the
  evaluation targets above on real incident logs.
- **Scale**: agents are stateless and runs are independent, so capacity grows by adding
  containers; new cities need a twin, not a code change.
- **Model**: an open-source core with paid deployment, twin preparation, integration with
  dispatch systems and operator training.
- **Integration points**: report intake by API, plan export, and SMS gateway for public alerts.

## Safety and data

- A human stays in command. The system advises; approvals are explicit and logged.
- Only aggregate public data is used: population grids, open road and hospital data. No personal data is collected.
- Physics is screening-level and labelled as such. Heuristic simulator effects are flagged in the ledger.
- The language model runs server-side; keys never reach the browser. See [`SECURITY.md`](SECURITY.md).

## Quick start

Requirements: Python 3.12 with [uv](https://docs.astral.sh/uv/), Node 24.

```bash
make setup      # backend and frontend dependencies
make dev        # API on http://localhost:7860
cd frontend && npm run dev   # interface with hot reload
make test       # backend tests
make lint       # ruff and mypy
```

Copy `.env.example` to `.env` and set `GEMINI_API_KEY`. With `LLM_OFFLINE=true` no request
leaves the machine: model calls are answered from the local response cache, and a step with no
cached answer is reported as unavailable rather than guessed.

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

Data sources and their licences are listed in [`data/SOURCES.md`](data/SOURCES.md).

## License

Released under the [MIT License](LICENSE). Data and assets keep the licence of their source:

- **OpenStreetMap** roads and hospitals, © OpenStreetMap contributors (ODbL 1.0)
- **WorldPop** population grids and **Open-Meteo** weather (CC BY 4.0)
- **OpenFreeMap** base-map tiles, built from OpenStreetMap data
- **D-Fire** fire and smoke dataset (de Venâncio et al., 2022), used to train the detector
- **Readex Pro** and **IBM Plex Mono** fonts (SIL Open Font License 1.1)

The interface lists the same credits on its About page.

Built by Mustafa Nabil Abdelraheem (Mustafa ElSherif), Mahmoud Hesham, Hazem Hisham Ibrahim,
Malak Tamer and Yassin Osama, supervised by Dr. Nehal Anees, Head of the Data Science and AI
Program, Elsewedy University of Technology (Polytechnic of Egypt).

Source code: https://github.com/Mustafa-elsherif/aegis-x
