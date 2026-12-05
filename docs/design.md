# AEGIS X design plan

This document is the single source of truth for how AEGIS X looks, reads and moves. It replaces the earlier slate-blue plan. Every value here is a CSS custom property declared at the top of `frontend/src/styles.css`. Components use those properties, never raw values.

## 1. Identity

AEGIS X is an emergency operations console for hazardous-materials incidents. It should feel like the room where an incident commander works, not a startup landing page.

The visual vocabulary comes from real hazmat response:

- **Orange placard**: the rectangular orange panel with a UN number (for example `1203` for petrol). It is the incident badge in the header and on incident tiles.
- **Zone rings**: red (hot), orange (warm) and yellow (cold) isolation rings drawn on the map. These colours mean zones and nothing else.
- **Incident-command forms**: label/value rows, timestamps, call signs (`AEGIS-MED`, `AEGIS-TRAFFIC`) and form numbers set in monospace.
- **Map grid**: a faint coordinate grid and grid references on the map edge.

The reference incident is the Al-Warraq tanker fire on the ring road. It carries the demo, the landing statement and the replay.

## 2. Colour

### 2.1 Neutral base: warm, not cool

Both options were rendered side by side with the amber accent, the three zone colours and Arabic and Latin text (`review/phase2/font-colour-specimen.png`).

| | Warm | Cool |
|---|---|---|
| Base | `#0E0D0B` | `#0B0D0F` |
| Surface 1 | `#171512` | `#13161A` |
| Surface 2 | `#211E1A` | `#1C2026` |
| Text | `#EDE9E2` | `#E6EAEE` |

**Decision: warm.**

- At surface 1 and 2, the cool set already leans towards blue-grey, which is the slate-blue look section 4.6 forbids. The warm set stays near-neutral.
- Amber, red, orange and yellow sit on the warm base as one family, like a placard on dark asphalt. On the cool base the amber looks like a neon highlight, which is close to the forbidden neon-on-black look.
- Satellite and dark map tiles over Cairo are brown and ochre. Warm panels sit next to them without a seam.

The warm tint is kept very low: under 3 % chroma, so it reads as near-black rather than brown.

### 2.2 Tokens

```css
/* surfaces */
--surface-0: #0E0D0B;   /* page and stage */
--surface-1: #171512;   /* panels, menus */
--surface-2: #211E1A;   /* raised rows, inputs, hover */
--surface-3: #2C2823;   /* pressed, selected row */
--line:      #3A352E;   /* hairlines, 1 px dividers only */

/* text */
--text:       #EDE9E2;  /* primary, 15.9:1 on surface-0 */
--text-muted: #A39C90;  /* secondary, 7.1:1 on surface-0, 6.4:1 on surface-2 */
--text-faint: #7D766B;  /* disabled and decorative only, never for content */

/* accent: hazmat amber, used sparingly */
--accent:     #F2A007;  /* active state, focus ring, placard, one primary action per view */
--accent-ink: #1A1200;  /* text on amber, 10.4:1 */

/* zones: map rings and zone legend only */
--zone-hot:  #E5484D;
--zone-warm: #F08A24;
--zone-cold: #F2C94C;

/* fact status: four states, always shown with a label or icon, never colour alone */
--status-confirmed:   #3FB97A;  /* confirmed by two sources or a sensor */
--status-reported:    #5AA9E6;  /* one report, not yet checked */
--status-conflicting: #D77BE0;  /* sources disagree */
--status-unknown:     #A39C90;  /* no data */

/* light section (Inside AEGIS X) */
--paper:      #F4F1EC;
--paper-2:    #E8E3DB;
--paper-text: #171512;  /* 16.6:1 on paper */
--paper-muted:#5C564D;  /* 6.9:1 on paper */
```

Rules:

- **Amber is rare.** At most one amber primary action per view, plus the focus ring, the active nav item and the placard. Amber is never used for large fills or body text.
- **Zone colours only for zones.** A red button or a yellow warning chip is not allowed. Errors use text plus an icon on `--surface-2`. Use `--zone-hot` only if the error is about a zone.
- **Status colours never stand alone.** Each status shows a word ("Confirmed", "Reported", "Conflicting", "Unknown") or a distinct icon shape as well, so it reads in greyscale and for colour-blind users. The four hues were chosen to stay apart from each other and from the zone hues under deuteranopia.

### 2.3 Contrast over the map

Map and satellite imagery change underneath text, so text is never laid directly on the map.

- Every label, readout or control over the map sits on a solid `--surface-1` backing at 92 % opacity or more, with no blur. That keeps AA at the worst case (white glare on satellite tiles).
- MapLibre symbol labels use a 2 px `--surface-0` halo.
- Zone fills are translucent (hot 0.28, warm 0.22, cold 0.16). Each ring also gets a solid 2 px outline in its zone colour, so the ring reads on any imagery.
- Contrast is checked in the Phase 3 Playwright run on both the dark basemap and the satellite basemap.

## 3. Typography

### 3.1 Family comparison

Three Arabic+Latin families were set at 32/16/13 px in both scripts on both neutrals (`review/phase2/font-colour-specimen.png`).

| | Alexandria | IBM Plex Sans Arabic + Plex Sans | Readex Pro |
|---|---|---|---|
| Arabic at 13 px | Wide and heavy; counters fill in at small sizes | Clear, but Arabic sets visibly smaller than Latin at the same size | Clear, open counters, matches the Latin size |
| Latin | Geometric display; tiring in long readouts | Excellent, technical | Lexend-based, wide, very legible |
| Arabic/Latin match | Weights match, widths do not | Two separate designs; colour and height differ | Designed as one family; height, weight and rhythm match |
| Files | One variable font | Two families, four or more files | One variable font, both scripts |
| Licence | OFL | OFL | OFL |

**Decision: Readex Pro** for all interface and reading text, in both scripts.

- It is the only candidate where an Arabic headline and its English translation look like the same voice. That matters because the console switches language live and judges will see both.
- It stays readable at the 13 px data-label size in Arabic, where Alexandria clogs.
- One variable file covers both scripts and all weights, which keeps the self-hosted payload small.

**Monospace: IBM Plex Mono** (OFL). It is used only for UN numbers, call signs, coordinates, timestamps, form numbers and tool hashtags. It never carries sentences.

### 3.2 Scale

One scale, with a 1.25 ratio from a 16 px base, in rem. The minimums from section 16 are hard floors.

| Token | Size | Use |
|---|---|---|
| `--fs-label` | 13 px | Data labels, map labels, units (floor for data labels) |
| `--fs-small` | 14 px | Secondary text, captions, meta (floor for secondary) |
| `--fs-body` | 16 px | Body and controls (floor for body) |
| `--fs-lead` | 20 px | Lead lines, panel titles |
| `--fs-h3` | 25 px | Section titles in the console |
| `--fs-h2` | 32 px | Landing section headings |
| `--fs-h1` | 48 px | Landing statement words |
| `--fs-display` | clamp(56px, 7vw, 96px) | The Al-Warraq statement only |

Nothing in the product goes below 13 px, including tooltips and legends.

### 3.3 Weights and line height

- Three weights only: **400** (body), **500** (labels, controls), **700** (headings, readout values).
- Line height depends on script, because Arabic has taller ascenders and descenders and needs more room:
  - Latin: body 1.5, headings 1.15.
  - Arabic (`:lang(ar)`): body 1.75, headings 1.4.
- Paragraphs are limited to 68ch in Latin and 60ch in Arabic.

### 3.4 Numerals

- Readouts, tables, counters and timers use `font-variant-numeric: tabular-nums` so digits do not jump while updating. If Readex Pro's tabular figures fail the Phase 3 check, numeric readouts fall back to Plex Mono.
- Arabic prose uses Arabic-Indic digits through `Intl.NumberFormat('ar-EG')`. UN numbers, coordinates and call signs stay in Latin digits in every language, because those are international identifiers.

### 3.5 Arabic rules

- No `letter-spacing` on Arabic. It breaks the joins. All tracking tokens are reset to `0` under `:lang(ar)`.
- No italics in any language, so there is nothing to fake in Arabic.
- No `text-transform: uppercase` anywhere. All-caps eyebrows are forbidden anyway.
- Bold emphasis only, in weight 700.

### 3.6 Self-hosting

- Both families are subset to WOFF2 and served from `frontend/src/design/fonts/`, with no font CDN.
  - Readex Pro subsets: Arabic, Latin and Latin-ext (for French, German and Italian accents), with `unicode-range` on each `@font-face`.
  - Plex Mono: Latin only, weights 400 and 500.
- `font-display: swap`, with a preload for the Latin and Arabic Readex subsets.
- The OFL licence texts ship next to the files (`OFL-ReadexPro.txt`, `OFL-IBMPlexMono.txt`) and are linked from the footer's licences page.

## 4. Layout

### 4.1 Grid and spacing

- 12-column grid with a 24 px gutter. Page margins are 32 px at 1366, 48 px at 1920 and 16 px on a phone.
- Spacing scale (px): 4, 8, 12, 16, 24, 32, 48, 64, 96, 128. No other values.
- Radius scale: 2 px for chips, inputs and tags; 8 px for media tiles; 999 px for pills (the Ask AEGIS bar and filter pills). Panels on the console have square corners, like instruments.
- Elevation is shown by surface step (0 → 1 → 2), not by shadow. The only shadow is a hard 1 px `--line` edge. Soft grey shadows are not used.
- Nothing overlaps. Floating elements (the Ask pill, map controls, the alert toast) reserve their space, and the layout pads around them.

### 4.2 Target screens

- **Primary:** 1366×768 laptop and 1920×1080 projector. Both get designed and screenshotted.
- **Phone (390×844):** alerts, assistant and replay must be fully usable. The console collapses to map plus a bottom sheet.
- Reading the screen at a glance: the first second shows where the incident is (map plus rings), how bad it is (placard plus zone radius) and what is happening now (the active agent line).

### 4.3 RTL

- Every layout uses logical properties (`margin-inline-start`, `inset-inline-end`, `padding-block`). There are no `left`/`right` values in component CSS. A lint check in Phase 3 enforces this.
- `dir` and `lang` are set on `<html>` from the active language. Arabic mirrors the whole layout: the menu moves to the right, the language switch to the left, panels swap sides and drift rows reverse direction.
- Icons with a direction (back, next, send, replay scrubbing) mirror. Icons without one (search, microphone, warning) do not.
- The map does not mirror, because geography is absolute. Its controls move to the start or end side.
- MapLibre Arabic labels use `@mapbox/mapbox-gl-rtl-text`.

## 5. Landing page

The landing page follows the principles of section 20 (a black stage, drifting media rows, an always-present ask bar, scroll storytelling, a light archive section and a full-screen menu) in AEGIS X's own hazmat identity. No reference brand assets, layout copies or wording are used.

Top to bottom:

1. **Header bar** (sticky, `--surface-0`). Menu button at the start, the AEGIS X mark in the centre, a five-language switch at the end (العربية, English, Français, Deutsch, Italiano). The language switch shows each name in its own language.
2. **Stage: drifting row 1, capability media tiles.** Large 16:9 tiles with real product footage or captured stills: Replay, 11 agents working, What-if, Your city, Egyptian-dialect voice report, Photo report with detector boxes, Guardian counter. Each tile has a short label on a solid backing at the bottom ("Mode", "Agent" or "Evaluation" plus the name). The centre tile plays muted looped video. The others show posters.
3. **Stage: drifting row 2, tool tiles.** Smaller tiles, each a real output from that tool, with the tag in Plex Mono: `#LangGraph` (agent graph trace), `#Gemini` (dialect transcript), `#PyTorch` (training curve), `#OpenCV` (detector boxes), `#HuggingFace` (model card), `#ORTools` (ambulance routes), `#OSMnx` (road network), `#Docker` (compose services), `#scikit-learn` (calibration plot).
   - Rows drift slowly (about 40 px/s) in opposite directions and reverse in RTL.
   - Drift pauses on hover and on keyboard focus inside the row.
   - A visible pause/play control sits at the end of row 2.
   - Under `prefers-reduced-motion` the rows do not drift. They become horizontally scrollable rows with snap points.
4. **Ask AEGIS pill** (fixed, bottom centre, on every page including the console). A text field, a microphone button and an assistant button. Opening it shows the assistant overlay (section 5.1).
5. **Al-Warraq statement.** One sentence about the tanker fire, revealed word by word as the user scrolls (each word moves from `--text-faint` to `--text`), set at `--fs-display`. The mission sentence follows at `--fs-h2`. Under reduced motion both appear complete.
6. **Reference incidents carousel.** Centre-emphasised: the centre tile is full size and the side tiles are scaled to 0.86 and dimmed. Incidents: Al-Warraq (Egypt), plus one each from Jordan, Lebanon and Nigeria, each with a UN-number placard, place, date and what AEGIS X would have done. Below it, the action "Start one in your city", which opens Your city mode.
7. **Inside AEGIS X** (light section). The page transitions from `--surface-0` to `--paper` across 200 px of scroll.
   - At the start side: a sticky filter column of pills (Agents, Modes, Tools, Evaluation, Data, Deployment).
   - At the end side: a masonry grid of live tiles. Each tile is media first (map still, chart, trace, photo), then a title and one line.
   - Filtering animates only the layout change.
8. **Footer** (black). The mark, then links to GitHub, Hugging Face, API docs, Licences and Photo credits, then the language switch.

### 5.1 Overlays

- **Full-screen menu.** `--surface-0` over everything.
  - Main links at `--fs-h2`: Console, Modes, Agents, Evaluation, Your city, Path to deployment, About.
  - A row of mode pills.
  - Three incident tiles.
  - Bottom columns: Team, Supervisor (Dr. Nehal Anees), Institution, Links.
  - Closes with Esc and returns focus to the menu button.
- **Assistant overlay.**
  - The page is dimmed with `--surface-0` at 80 %, with no blur.
  - The panel shows the heading "Ask AEGIS", one line on how it answers ("Answers come from the live incident state and cite their source"), four suggested questions as pills, then the conversation and the input.
  - Focus is trapped while open, and Esc closes it.

### 5.2 Media rules

- Every video is muted, looped, has `playsinline` and a poster, and loads lazily when it nears the viewport.
- On a phone at most one video plays in view at a time, chosen by an `IntersectionObserver`. The rest show posters.
- Every visual is a real capture of AEGIS X or of real tool output, or a credited public photo of a real incident with its licence in Photo credits. Nothing is invented.

## 6. Console

The console stays map-first and uses the same tokens, type and components as the landing page.

```
┌ header: menu · mark · incident placard [1203] · mode switch · language ┐
│┌ incident rail ┐                                     ┌ agent rail ────┐│
││ zone radii     │                                     │ 11 agents with ││
││ wind, plume    │            MAP (stage, 3D)          │ status + last  ││
││ facts + status │                                     │ action         ││
││ hospitals/beds │                                     │                ││
│└────────────────┘                                     └────────────────┘│
│                 [ timeline / replay scrubber ]                          │
│                          ( Ask AEGIS pill )                             │
└─────────────────────────────────────────────────────────────────────────┘
```

(The dots in the sketch only separate sketch items. They are not a pattern used in the interface.)

- Map: the full viewport behind everything. The rails are 320 px at 1366 and 380 px at 1920, on solid `--surface-1`, and collapse to icon strips.
- The incident rail is a label/value form, not cards: rows with a 1 px `--line` divider, the value in weight 700 with tabular numerals and a status label.
- The agent rail lists the 11 agents with call sign (mono), state (idle, working, done, failed, each with a word) and their latest action in one line. Selecting an agent opens its trace.
- On a phone the map is on top and a bottom sheet has three snap heights, with tabs for Alerts, Replay and Assistant.

## 7. Motion and 3D

- **One opening sequence (attract mode)**, about 4 s, on the console's first load.
  1. Camera flies in from a regional view to Al-Warraq.
  2. Pitch moves to 55°.
  3. Building extrusions rise.
  4. Zone volumes grow outward hot, warm, cold, staggered by 250 ms.
  5. The agent rail fills in.
  Any input skips it.
- **After that, motion only marks state changes.**
  - A new fact slides in from the inline-start side (120 ms).
  - An agent state change cross-fades its label (150 ms).
  - A zone radius change animates the ring (400 ms).
  - Replay scrubbing moves the camera.
  Nothing loops or pulses for decoration. The only exception is a live-recording dot during voice input.
- Easing is `cubic-bezier(0.2, 0, 0, 1)` for entries and `cubic-bezier(0.4, 0, 1, 1)` for exits. Durations are 120, 200, 400 ms, plus the 4 s opening.
- **3D (MapLibre):**
  - `fill-extrusion` buildings from the OSM height and level tags.
  - Pitched camera (default 55°).
  - Translucent zone volumes as extrusions with low height and the zone fill opacities above, plus a solid outline ring.
  - A plume cone along the wind vector.
- **Reduced motion:** no fly-in. The camera starts at its final pitched view, with extrusions and zones already present. No drift, no word-by-word reveal, no slide-ins. State changes swap instantly.

## 8. Section 4.6 and 16 checklist

Each line is checked by eye in the Phase 3 and 5 screenshots before a commit.

| Rule | How AEGIS X meets it |
|---|---|
| No purple gradients | No gradients except the dark-to-light section transition, which is neutral |
| No glassmorphism | No `backdrop-filter`. Backings are solid |
| No slate-blue | Warm near-neutral base (section 2.1) |
| No identical stacked rounded cards | Console uses form rows. Landing uses media tiles of different sizes |
| No soft grey shadows | Elevation by surface step plus a 1 px line |
| Not one radius on everything | 2 / 8 / 999 px by role, square console panels |
| No centred paragraphs | Body text is start-aligned. Only the mark and the single display statement are centred |
| No emoji | One icon set only (Phosphor, regular weight, 20 px). No emoji in UI or copy |
| No mixed icon styles | Same set, same weight, same grid |
| No neon-on-black | Warm base, amber used sparingly, no glows |
| No all-caps eyebrows | No `uppercase`. Labels are sentence case |
| No "A · B · C" strings or dash separators | Lists are real lists or table rows. Metadata uses label/value pairs |
| No arrow glyphs on buttons | Buttons are words. Direction comes from layout |
| No generic big-number hero | The landing opens on product media, and numbers live in context |
| No lorem ipsum or placeholder avatars | All copy is real. People are named with text, not stock avatars |
| No AI-generated pictures | Only captures, real tool outputs and credited photos |
| No marketing tone | Plain, operational sentences that say what the system does |
| Body ≥16, secondary ≥14, labels ≥13 px | Floors written into the type scale (section 3.2) |
| Text over map has solid backing | Section 2.3 |
| Nothing overlaps | Reserved space for floating elements (section 4.1) |

## 9. Frontend structure

```
frontend/src/
  main.tsx            entry point
  App.tsx             app shell, routing between screens, language and direction
  styles.css          every token in this document (CSS custom properties) + all styles
  ui.tsx              shared pieces: buttons, pills, tiles, status labels
  shell.ts  copy.ts   shell helpers and shared copy
  i18n.ts             strings for ar, en, fr, de, it
  api.ts  useLoad.ts  API client and data-loading hook
  views/              Landing.tsx, Console.tsx, About.tsx
  LandingView.tsx  MapView.tsx  AgentTraceView.tsx  WhatIfView.tsx  ReplayView.tsx
  AlertsPanel.tsx  AssistantChat.tsx  EvaluationView.tsx  AboutView.tsx
  LanguageMenu.tsx  Logo.tsx  IapButton.tsx
frontend/public/licences/   font licences
```

Screens are flat files in `src/` (plus the three top-level views in `views/`); there is no separate tokens file. All styling lives in `styles.css` against the custom properties defined there.

## 10. Implementation order (Phase 3)

1. Tokens, fonts, base CSS, `dir`/`lang` handling, and fixing the supervisor name in i18n.
2. The console: map stage, rails, placard, status labels, then the 3D layers and opening sequence.
3. The Ask AEGIS pill and assistant overlay.
4. Landing page: header, drifting rows, statement, carousel, Inside AEGIS X, footer, menu.
5. Phone layouts for alerts, assistant and replay.
6. A Playwright pass at 1366, 1920 and 390 px in Arabic and English, checking contrast and the section 8 checklist.
