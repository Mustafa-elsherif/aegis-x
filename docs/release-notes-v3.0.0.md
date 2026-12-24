# AEGIS X 3.0.0

Every fuel tanker carries an orange plate with two black numbers. It tells a fire crew what is burning before anyone reads a word. Version 3 takes that plate as its button and its frame, and puts it on a map of the city the numbers belong to.

## What changed

- **Incidents on their real streets.** Zones, closures, routes and numbered hospitals are drawn over the actual streets of the installed twin, with their names. Zoom, drag, use the keyboard, or click to choose the point.
- **No outside map needed.** The server sends street lines in metres through the new `POST /api/v1/streets`. OpenFreeMap stays an explicit choice.
- **Greater Cairo on the first screen**, drawn from 246 recorded hospitals, the main roads, the residents of each cell and the Nile.
- **Call numbers first**, as hazard plates, in the reading order of the page and of a screen reader.
- **A page that explains itself**: two photographs from Egypt, one recorded run of the engine and the three places where work can be sent back.
- **31 browser tests in CI**, beside 271 backend tests.

## Upgrade

Rebuild the container or follow the [setup steps](verification.md). There is no database migration, and existing API routes are unchanged.

This is research software with no connection to an emergency agency. Model results are screening estimates and need a person to check them.

[Open the product](https://aegis-x-juk8.onrender.com/) &nbsp; [Compare versions](https://github.com/Mustafa-elsherif/aegis-x/compare/v2.1.0...v3.0.0)
