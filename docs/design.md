# AEGIS X interface

The first screen answers two people. Someone in danger sees three numbers and calls. Someone who can stop for a minute writes what they noticed. Everything else, including what the project is, comes below or behind a link. The three routes in the header separate preparing a brief, practising and examining evidence.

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

Two real things supply the look.

**The orange plate.** A fuel tanker carries an orange rectangle with a black border, a hazard number above a black line and a substance number below it. The interface uses that plate for the emergency numbers, for the one main action on a page and for the incident itself. It appears nowhere else, so orange always means "act here".

**The printed road map.** Land is a cool paper white, roads are white with a grey edge, water is the blue of a road atlas and text is asphalt ink. The backdrop of the entry page is Greater Cairo from the project's own twin: main roads, 246 hospitals, residents per cell and the Nile. It is data, so it carries its credit. [`city_plate.py`](../backend/scripts/city_plate.py) draws it.

| Token | Value | Use |
| --- | --- | --- |
| `--surface-0` | `#edf0ee` | Page and land |
| `--surface-1` | `#ffffff` | Panels, roads, header |
| `--text` | `#1b2226` | Ink, and the frame of anything to be read aloud |
| `--accent` | `#14507a` | Links, selection, hospitals, routes |
| `--plate` | `#f58220` | Call numbers, main action, incident |
| `--zone-hot`, `--zone-warm`, `--zone-cold` | `#c4161c`, `#e8730c`, `#e5ab00` | Zones only, always with a written distance |

The three Guardian gates are drawn as striped road barriers, because that is what they do. Alexandria sets titles in Arabic and Latin with one voice. IBM Plex Sans and IBM Plex Sans Arabic carry the text, and IBM Plex Mono marks ledger ids. The PDF uses Readex Pro. All tokens live in [styles.css](../frontend/src/styles.css). There is one appearance, light, because the brief is read outdoors.

## The incident map

[`LocalMap.tsx`](../frontend/src/LocalMap.tsx) is an SVG map with no map library. It asks this server for street lines around the centre of the view and keeps them until the view leaves that circle. Close views show streets with their names, wide views show the bundled plate. River banks come from a 30 metre mask, so they are left out of the closest views and never enter a calculation.

- Fits the zones first. A second view fits every hospital and route.
- Zooms with the wheel, the buttons or `+` and `-`. Moves by drag or arrow keys. `Enter` chooses the centre when a location can be chosen.
- On a phone the page scrolls normally over the map, and the buttons zoom.
- Outside the installed twins it says that no streets are installed. It never draws an invented street.

The outside tile map stays available behind a button that states what the provider receives. Its style is recoloured to the same paper in [`mapTheme.ts`](../frontend/src/mapTheme.ts).

The [shared header](../frontend/src/Surface.tsx) owns navigation, icons and language selection. The [journey](../frontend/src/Journey.tsx) owns drafts, the separate exercise, modal lifecycle and reading controls. The explanation under the first screen is [its own module](../frontend/src/HomeStory.tsx) and loads when the browser is idle.

## Interaction and verification

- Start from one question. Keep advanced fields and evidence details expandable. This follows the [GOV.UK question page pattern](https://design-system.service.gov.uk/patterns/question-pages/).
- The entry layout adapts at 1050, 820, 680 and 365 CSS pixels. The operator workspace changes from side rails to a vertical flow. Check loading, populated and failure states at every release.
- Use native controls, scoped labels, focus return, Escape and reduced motion. Test against the [W3C modal dialog pattern](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/) and [WCAG 2.2](https://www.w3.org/TR/WCAG22/). An automated scan cannot establish conformance.
- Keep original evidence in its source language. Use bidirectional isolation for codes, times and mixed writing. Compare English, Arabic, French, German and Italian. The language preference persists. Browser memory holds private edits until clear or reload.
- Measure landing cost with a cold page and compare matched builds. The [LCP guide](https://web.dev/articles/optimize-lcp) explains resource discovery. Avoid a request for street tiles or a large map engine on first paint. The city drawing loads at low priority after the script.

See the [release checks](verification.md) and [API boundaries](api.md).
