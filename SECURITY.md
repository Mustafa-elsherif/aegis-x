# Security policy

## Reporting a vulnerability

Please do not open a public issue for security problems.

Report privately through GitHub: open the repository's **Security** tab and choose
**Report a vulnerability**, or email the maintainer at mustafaelsherif99@gmail.com.

Include what you found, the steps to reproduce it, and the version or commit you tested.
You will get an answer within 7 days. Confirmed issues are fixed on `main` and noted in
`CHANGELOG.md`.

## Scope

- The FastAPI backend (`backend/`) and its public HTTP API.
- The web frontend (`frontend/`).
- The container and deployment files (`Dockerfile`, `docker-compose.yml`, `render.yaml`).

API keys (`GEMINI_API_KEY`, `TRAFFIC_API_KEY`) are read only from environment variables and
must never be committed.
