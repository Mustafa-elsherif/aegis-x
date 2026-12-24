# API and data boundaries

FastAPI serves the interface and API together. The local schema is available at [OpenAPI JSON](http://127.0.0.1:8000/api/v1/openapi.json). All paths in this guide are relative to <code>/api/v1</code>. Use the same origin and retain the issuing HttpOnly cookie. Private responses use <code>Cache-Control: private, no-store</code>.

## Readiness and coverage

- <code>GET /health</code> returns the release version, default twin, startup state and model configuration. Wait for the twin to finish loading. A partial result needs inspection.
- <code>GET /capabilities</code> requires no coordinates. It returns loading and partial flags, the presence of a vision model file, configured external AI transport, disabled dispatch, snapshot build dates and counts of distinct facilities. These flags do not test upstream reachability or vehicle availability.
- <code>GET /partners</code> describes disabled external channels. <code>GET /vision</code> and <code>GET /evaluation</code> expose model documentation and recorded measurements.
- <code>POST /streets</code> takes a latitude, a longitude and a radius from 100 to 6,000 metres. It returns the main streets of the installed twin as lines in whole metres east and north of the point, widest roads first and at most 2,500 of them, with a truncated flag. The interface draws the incident map from this answer, so no tile provider learns the location. Outside the twins the list is empty.
- <code>POST /city</code> and <code>POST /directory</code> accept latitude and longitude as JSON numbers. The city view uses installed coverage. A gap is a valid result. Avoid the legacy city query form when coordinates are sensitive.

## Local and synthetic work

The basic draft does not require an API. The optional <code>POST /review</code> accepts structured field metadata, versions, timestamps and conflict flags. It rejects unrecognised fields. The browser joins dependency identifiers back to local text. The handover export needs separate review.

The exercise uses <code>POST /practice/review</code> for shortest paths and <code>POST /practice/trace</code> for isolated agent execution. The former echoes a revision so the client can drop late results. Read historical references at <code>GET /reference-incidents</code> and <code>GET /reference-incidents/{id}</code>. Loading a reference does not start a run.

## Submitted analysis

1. Use an isolated local instance with both offline flags enabled for tests. The operator form explicitly creates an analysis with <code>POST /incidents</code>. It accepts a reports array, a mode and an optional reference time. Text is required and limited to 4,000 characters per report. Optional media has separate consent and ownership.
2. For a returned ID, <code>GET /incidents/{id}/events</code> streams progress. Reconnect with the last event ID. Treat failed, blocked and completed outcomes separately. Read the state, trace and ledger only within the creating session.
3. Compare computed options with <code>GET /incidents/{id}/what-if</code>. The separate <code>POST /incidents/{id}/decision</code> accepts a decision, a note of the form <code>plan:&lt;computed intervention&gt;</code> and the last seen integer revision. Start at zero. An exact repeated request for the latest write is idempotent. On 409, reload the decisions before retrying. An invalid plan returns 422.
4. <code>GET /incidents/{id}/decision</code> returns the latest entry or revision zero. <code>GET /incidents/{id}/decisions?limit=20</code> returns newest first, default 20 and range 1–50. Each entry carries revision, decision, note, ledger ID and timestamp. Opening a previous choice in the browser only changes the comparison.
5. Where available, <code>GET /incidents/{id}/iap.pdf?lang=ar</code> generates a document. Supported language codes are ar, en, fr, de and it. Downloads leave the session boundary.

An unowned resource returns 404. Throttled requests return 429. Respect 503 while dependencies are unavailable. Never automatically repeat incident creation after a timeout. Access can end before storage cleanup. See [security and retention](../SECURITY.md).
