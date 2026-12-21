# AEGIS X interface

The first question asks what the person noticed. Someone who can only make a call can use the directory without entering a report. On a phone the directory comes first. On a wide screen the composer occupies the centre and the directory sits below it. The three routes in the masthead separate preparing a brief, practising and examining evidence.

## Working surfaces

| Surface | Primary task | Boundary |
| --- | --- | --- |
| Home and report | Describe an observation or choose a category. Add location, source and time only if known. | The draft and recent edits live in the tab. |
| Call brief | Compare what changed since a selected snapshot. Ask another witness with the first account hidden. | A language switch does not change the statement. Conflicts stay visible. |
| Review evidence | Inspect dependencies, timestamps and unconfirmed facts. | An explicit check submits field metadata without prose or coordinates. |
| Try safely | Compare entrances and crossings, then inspect the calculated changes and Guardian trace. | Separate memory, fictional graph, fixed sample and no dial links. |
| Advanced analysis | Submit an authorised test case, inspect agents and compare model outputs. | The server receives the report. Optional weather, model and map services have separate data boundaries. |
| About and evaluation | Inspect methods, references and historical results. | Reading pages load on demand. A section index moves keyboard focus to headings. |

## Visual language

The shield and intersecting routes remain the signature. Amber contour lines frame the observation field. The bridge illustration leads into the road network. The light paper surface marks the brief that can be read aloud. Local zone diagrams show a scale, north and computed geometry. They do not invent streets. Selecting a scenario path highlights the exact edges involved.

The single dark appearance uses the tokens in [styles.css](../frontend/src/styles.css). The foundation is #111313, the raised surface #191b1b, primary text #f5f4ee and action colour #ffba51. Amber indicates interaction. Labels and line patterns supplement colour. Use the 4 px spacing scale, 44 px primary controls, visible focus, relative type and logical margins. Plus Jakarta Sans and Manrope handle Latin text, Noto Sans Arabic handles Arabic, and IBM Plex Mono handles technical labels. The PDF uses Readex Pro under its own font licence.

The [shared header](../frontend/src/Surface.tsx) owns navigation, icons and language selection. The [journey](../frontend/src/Journey.tsx) owns drafts, the separate exercise, modal lifecycle and reading controls. Evidence, media, research pages and the operator workspace have separate modules. The street map and worker load after a deliberate request. An unavailable map leaves the coordinate fields and local diagram usable.

## Interaction and verification

- Start from one question. Keep advanced fields and evidence details expandable. This follows the [GOV.UK question page pattern](https://design-system.service.gov.uk/patterns/question-pages/).
- The entry layout adapts at 1050, 820, 680 and 365 CSS pixels. The operator workspace changes from side rails to a vertical flow. Check loading, populated and failure states at every release.
- Use native controls, scoped labels, focus return, Escape and reduced motion. Test against the [W3C modal dialog pattern](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/) and [WCAG 2.2](https://www.w3.org/TR/WCAG22/). An automated scan cannot establish conformance.
- Keep original evidence in its source language. Use bidirectional isolation for codes, times and mixed writing. Compare English, Arabic, French, German and Italian. The language preference persists. Browser memory holds private edits until clear or reload.
- Measure landing cost with a cold page and compare matched builds. The [LCP guide](https://web.dev/articles/optimize-lcp) explains resource discovery. Avoid a request for street tiles or a large map engine on first paint.

See the [release checks](verification.md) and [API boundaries](api.md).
