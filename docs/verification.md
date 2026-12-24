# Development and release verification

## Reproduce locally

Use Python 3.12, uv, Node 24 and Git. Follow the [quick start](../README.md#quick-start). The root [example](../.env.example) lists optional settings. No paid model is required for the practice workflow. Keep the server on loopback, use a fresh runtime and use fictional inputs only. Leave the global offline environment flags unset while running unit tests. Individual fixtures supply their own settings.

Run these commands in the backend directory.

~~~sh
uv sync --locked --group dev
uv run ruff check .
uv run ruff format --check .
uv run mypy aegis
uv run pytest -m "not network"
uv export --locked --no-dev --no-emit-project --no-hashes --format requirements-txt --output-file ../runtime-audit.txt
uvx pip-audit --disable-pip --no-deps -r ../runtime-audit.txt
~~~

The temporary export is an advisory inventory. Use the lockfile for installation. Remove the inventory after checking it. In the frontend directory run the following commands.

~~~sh
npm ci
npm run lint
npm run build
npm audit --audit-level=high
npx playwright install chromium
~~~

For the isolated server in a PowerShell terminal, run the following from the backend directory. The service worker is registered only in a production build.

~~~powershell
$env:LLM_OFFLINE='true'
$env:NETWORK_OFFLINE='true'
$env:GEMINI_API_KEY=' '
$env:RUNTIME_DIR=Join-Path ([System.IO.Path]::GetTempPath()) ([guid]::NewGuid().ToString())
uv run uvicorn aegis.api.app:create_app --factory --host 127.0.0.1 --port 8000 --no-access-log
~~~

In a second PowerShell terminal in the frontend directory, run the browser tests. The screenshot suite updates the tracked screenshots. Use a clean test checkout when you want to compare two builds. Set AEGIS_CHROME to 1 to use installed Chrome.

~~~powershell
$env:AEGIS_LOCAL_URL='http://127.0.0.1:8000'
$env:AEGIS_NO_GPU='1'
npx playwright test --workers=1
~~~

The tests inspect dial links without activating them. Keep them off public hosts. For manual checks, pick a new language, prepare a draft, enter practice and verify the original draft survives exit. Compare east and west with the crossing closed, then open. Check a missing permission, a failed lookup, a stale review, a refused map and an offline reload. Use a second context to verify another session cannot read a private decision. Do not send real reports or personal media.

## Release gates

- Check the changed paths and licences. Keep private recordings and runtime data outside Git and the container context. Check links and confirm visible copy matches the current product.
- Run the offline Python suite, browser suite, dependency audits and production builds. Inspect rendered pages at 320, 360, 390, 430, 768, 1024, 1280, 1440, 1920 and 2560 pixels. Include reduced motion, Arabic direction, touch and keyboard navigation. Inspect both successful and unavailable states.
- Use matched local Lighthouse runs on the same machine. Record individual results and medians. Distinguish synthetic measurements from real field data.
- Docker builds from the root with the [Dockerfile](../Dockerfile). Render follows the [service configuration](../render.yaml) for main. It should deploy after all four CI jobs succeed. The browser job runs the same suite as below against the production build. Allow for a cold start. Poll health until the version and ready state match, then compare script, styles, sample, help and preview assets with the candidate.
- Use a real browser for a read-only public smoke test. Verify locale changes, navigation and unsent draft preparation. Run state-changing scenarios only in the local isolated environment. Tag the exact verified commit once. Preserve earlier tags.
- For rollback, use Render’s prior successful deploy and follow with a reviewed corrective or revert commit on main through normal CI. The previous release is [v2.1.0](https://github.com/Mustafa-elsherif/aegis-x/releases/tag/v2.1.0). The history read uses the existing ledger schema. Ephemeral runtime data is outside the rollback guarantee.

## 3.0.0 measurements

Local observations from 24 December 2026 on a two-core Linux machine, with offline providers and the production build. They are not comparable with the older table below, which used another machine.

| Lighthouse run, simulated mobile | Performance | Accessibility | Best practices | SEO | FCP ms | LCP ms | Blocking ms | CLS |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| A | 93 | 100 | 100 | 100 | 768 | 2651 | 217 | 0.0004 |
| B | 95 | 100 | 100 | 100 | 767 | 2672 | 125 | 0.0004 |
| C | 96 | 100 | 100 | 100 | 767 | 2672 | 100 | 0.0004 |

- 271 offline Python tests and 31 Chrome tests passed.
- 385 layouts, from eleven views in five languages at seven sizes between 320 and 1920 pixels, had no horizontal overflow.
- axe-core with the WCAG 2.0, 2.1 and 2.2 A and AA rules reported no violation on eleven views and on a finished analysis, in English at 1440 pixels and in Arabic at 390. Text over the map was reported as undecided and checked by eye. Automated results cannot establish conformance.
- The street answer for 800 metres around central Cairo held 218 lines in about 25 KB and took about 14 ms on the server.

## 2.1.0 measurements

These are local lab observations from 21 December 2026. The reference is v2.0.0. The new interface was built from 8a5bc25. Both versions ran with local data and external providers disabled. Lighthouse 13.9.1 used the default simulated mobile profile and headless Chrome 159 on Windows with WebGL disabled. Three runs per version on the same shared machine gave the following results. The machine also handled other verification work during the session.

| Build and run | Performance | Accessibility | FCP ms | LCP ms | Blocking ms | CLS |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 2.0 A | 83 | 100 | 1067 | 1067 | 35 | 0.3508 |
| 2.0 B | 83 | 100 | 1063 | 1063 | 21 | 0.3508 |
| 2.0 C | 65 | 100 | 1062 | 4853 | 8.5 | 0.3508 |
| **2.0 median** | **83** | **100** | **1063** | **1067** | **21** | **0.3508** |
| 2.1 A | 100 | 100 | 771 | 921 | 7 | 0.0015 |
| 2.1 B | 100 | 100 | 799 | 928 | 27.5 | 0.0015 |
| 2.1 C | 73 | 100 | 788 | 1923 | 1582.5 | 0 |
| **2.1 median** | **100** | **100** | **788** | **928** | **27.5** | **0.0015** |

First and largest contentful paint and layout stability improved at the median. Blocking time increased by 6.5 ms at the median and one run had a long stall. The sample cannot isolate the cause. Field interaction latency, lower-end physical phones and hosted cold starts need separate measurement.

- Five fresh browser contexts covered English and Arabic from 390 to 1440 pixels. Initial decoded JavaScript fell from 373,171 to 296,721 bytes. Median resource transfer fell from 679,614 to 330,353 bytes. This sums Resource Timing entries before further navigation and excludes the main document. Route-specific bundles, including MapLibre, still cost extra on first use.
- Thirty sequential loopback reads per endpoint after one warm-up gave health medians of 0.90 and 0.73 ms respectively. The new capability read took 1.22 ms at the median and 2.15 ms at the 95th percentile. These observations cover warm local responses only.
- 262 offline Python tests and 27 Chrome tests passed. Additional local checks exercised five PDF exports, private review history, denied location and stale results, image orientation and metadata removal. A first-paint WebKit routing failure reproduced in 7 of 40 immediate navigations. After the fix all 40 passed.
- Five languages, 18 views and 12 viewports gave 1,080 layout checks per engine. Landscape sizes included 683 × 384 and 844 × 390. The checks cover horizontal overflow, control bounds and the phone map disclosure. Desktop axe checks use WCAG 2 A, AA, 2.1 AA and 2.2 AA tags. Automated results cannot establish conformance or replace review by screen reader users and native speakers.
- The locked runtime advisory scan and npm audit reported no known vulnerabilities at verification time. Continue monitoring dependencies and keep live provider calls out of routine regression runs.
