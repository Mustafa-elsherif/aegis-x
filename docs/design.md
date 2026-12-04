# AEGIS X Design Plan

## Subject & Audience
Emergency operations interface for civil protection and ambulance commanders in Egypt. Primary job: understand an incident on a real map of Greater Cairo and approve a response plan. Judges at AI Summit Hackathon 2026 are the secondary audience.

## Visual Language Sources
- Orange hazmat placard with UN number (diamond geometry, threat-zone rings)
- Egyptian road signage (colour coding, icon style)
- Incident-command forms (dense, scannable, no decoration)
- Standard ALOHA red/orange/yellow threat-zone convention (semantic, used everywhere: map, legends, charts, IAP PDF)

## Colour Tokens (CSS variables + TypeScript)
```
--base-900: #0B1220   // Deep slate night — primary background
--base-800: #12202B   // Panel backgrounds, map container
--base-700: #1E3242   // Borders, dividers, disabled
--base-600: #2A4456   // Hover, focus rings
--base-300: #9AA3C7   // Muted text, advisory zone line
--base-100: #E8EEF3   // Primary text on dark, hospital markers
--base-50:  #F5F7FA   // Light mode background (if added)

--zone-red:    #E5484D  // Cordon red (10 kW/m², 8 psi, AEGL-3)
--zone-orange: #F08A24  // Cordon orange (5 kW/m², 3.5 psi, AEGL-2)
--zone-yellow: #F2C94C  // Cordon yellow (2 kW/m², 1 psi, AEGL-1)
--zone-advisory: #9AA3C7 // Smoke advisory (dashed, 15% fill)

--status-confirmed:   #2E8B57  // Sea green
--status-reported:    #3A7BD5  // Trust blue
--status-conflicting: #E5484D  // Same as zone red
--status-unknown:     #9AA3C7  // Same as advisory
```

No gradients, no decorative washes, no glassmorphism. Three semantic zone colours + four status colours + neutral scale. Used everywhere: map layers, pipeline chips, fact badges, verdicts, charts, PDF, alerts.

## Typography
- Arabic: **IBM Plex Sans Arabic** (OFL) — weights 400, 500, 600
- Latin: **IBM Plex Sans** (OFL) — weights 400, 500, 600
- Optically matched: similar x-height, stroke weight. `size-adjust: 92%` on Latin to match Arabic letter height.
- Monospace/tabular: **IBM Plex Mono** (OFL) — only for timers, tables, UN numbers
- Type scale (px): 12 / 14 / 16 / 20 / 24 / 32 / 40
- Line height: Arabic 1.6, Latin 1.5
- No letter-spacing on Arabic, no italics, no all-caps on Arabic
- Self-hosted WOFF2 subsets (Arabic + Latin Extended), preload 400/600, `font-display: swap`

## Layout Concept
```
┌─────────────────────────────────────────────────────────────┐
│ MASTHEAD (h1 + tagline)          [AR/EN] [FR/DE/IT]        │
├──────────────────┬──────────────────────────────────────────┤
│                  │                                          │
│  SIDE PANEL      │         MAP (MapLibre GL, fiord style)   │
│  (320–420px,     │         Hazard zones (fill + line),      │
│   sticky,        │         hospitals (circles + count),     │
│   scrollable)    │         incident pin, wind arrow         │
│                  │                                          │
│  ┌────────────┐  │                                          │
│  │ Server     │  │                                          │
│  │ status     │  │                                          │
│  └────────────┘  │                                          │
│  ┌────────────┐  │                                          │
│  │ Report form│  │                                          │
│  │ (textarea, │  │                                          │
│  │  pin,      │  │                                          │
│  │  replay)   │  │                                          │
│  └────────────┘  │                                          │
│  ┌────────────┐  │                                          │
│  │ Pipeline   │  │                                          │
│  │ chips      │  │                                          │
│  │ (11 steps) │  │                                          │
│  └────────────┘  │                                          │
│  ┌────────────┐  │                                          │
│  │ Incident   │  │                                          │
│  │ Record     │  │                                          │
│  │ (dl/dt/dd) │  │                                          │
│  └────────────┘  │                                          │
│  ┌────────────┐  │                                          │
│  │ Weather    │  │                                          │
│  └────────────┘  │                                          │
│  ┌────────────┐  │                                          │
│  │ Zones list │  │                                          │
│  │ (population│  │                                          │
│  │  ranges,   │  │                                          │
│  │  roads)    │  │                                          │
│  └────────────┘  │                                          │
│  ┌────────────┐  │                                          │
│  │ Hospitals  │  │                                          │
│  │ (patients, │  │                                          │
│  │  travel,   │  │                                          │
│  │  burn)     │  │                                          │
│  └────────────┘  │                                          │
│  ┌────────────┐  │                                          │
│  │ Verdicts   │  │                                          │
│  │ + unresolved│ │                                          │
│  └────────────┘  │                                          │
│                  │                                          │
└──────────────────┴──────────────────────────────────────────┘
```
RTL: entire layout mirrors. Map stays LTR (geographic), panel mirrors. Panel left in RTL, right in LTR.

## Component Principles
1. **Density over cards** — no rounded card kit. Sections are `dl`/`section` with hairline dividers, tight spacing. Information is the decoration.
2. **Status chips are semantic** — same colours as zones/statuses everywhere. No new colours.
3. **Pipeline chips show real parallelism** — intake/vision/context run together (visual grouping), then gate1, then hazard, then exposure/medical together, then gate2, then counterfactual, planner, gate3, then communications (5 languages × 2 audiences in parallel).
4. **Every number has a source** — fact rows show status badge + source count on click. "Estimate" label where applicable.
5. **No dead states** — loading skeletons for map, pipeline, facts. Empty states say what to do ("Click map to set location").
6. **Motion only for state changes** — pipeline chips animate on status change (pulse), map zones fade in, verdict appears with slide. `prefers-reduced-motion` disables all.
7. **Keyboard focus visible** — 2px outline in `--base-600`, offset 2px.
8. **Arabic-Indic digits** default in Arabic, user-switchable to Western.

## Screens Beyond Operations View
| Screen | Key Design Notes |
|--------|------------------|
| Landing | One sentence, live map behind, two CTAs (Replay Al-Warraq / Live), reference incident cards with real photos (Wikimedia CC), no marketing fluff |
| Agent Trace | Swim-lanes: horizontal time axis, 11 lanes. Each agent: start/end time, input summary, output summary, tool calls (ledger ids), Guardian verdict. Colour by status. Parallel lanes visually grouped. |
| What-if | Split view: two maps side by side (or stacked on mobile). Closure-minute slider updates both. Harm measures as small bars (vehicles, population, minutes, transfers). |
| IAP PDF | Bilingual (AR/EN), correct Arabic shaping (harfbuzz via pdf-lib or weasyprint). Zone tables, hospital assignments, closure points, detours, weather, approval signature line. Print A4. |
| Public Alerts | SMS preview (160 GSM-7 / 70 UCS-2 chars), push preview, social card preview. 5 languages + Egyptian dialect. Read-aloud button (Web Speech API). |
| Assistant | Panel in same design system (not floating bubble). States: idle, thinking (pulse), answering (streaming), cited (source chips), refused (muted). Voice input (Egyptian dialect). Suggested questions from current incident. Inline what-if launch. |
| Evaluation | Tables generated from `eval/results/`. No hand-typed numbers. |
| About | Team, supervisor, method, data sources, licences. Real photos of places (Ring Road, Ramses, Aqaba port) with credits. |

## Forbidden List Compliance
- No purple/blue-purple gradients
- No glassmorphism
- No decorative gradients
- No identical rounded cards with soft shadows
- No emoji as icons
- No neon-on-black
- No all-caps eyebrow labels
- No generic SaaS hero with big number
- No Lorem ipsum
- No placeholder avatars
- No AI-generated images
- No news photos of victims/damage
- Icons: **Lucide** (MIT) single stroke weight + real hazmat pictograms (UN diamonds) where relevant

## Implementation Order
1. CSS variables + token TS file (`frontend/src/design/tokens.ts`, `frontend/src/styles.css` rewrite)
2. Font subsetting + `@font-face` with `size-adjust`
3. Layout shell (panel + map, RTL flip)
4. Component library: PipelineChips, FactRow, ZoneList, HospitalList, VerdictList, StatusBadge
5. MapView integration with token colours
6. AgentTrace (swim-lanes with SVG or Canvas)
7. WhatIf split view
8. IAP PDF generator (backend + frontend button)
9. Alerts screen + Assistant panel
10. Landing + Evaluation + About
11. i18n files for fr, de, it (reviewed)
12. Playwright screenshots → Impeccable critique → fix → final screenshots to `docs/screenshots/`