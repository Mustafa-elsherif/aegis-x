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

The API key (`GEMINI_API_KEY`) is read only from environment variables and must never be
committed.

## What the API already enforces

- Structured requests use typed schemas: report text is capped at 4,000 characters, latitude
  and longitude are range-checked, photo IDs must be 32 hex characters, and chat messages
  are limited in number, role and length. Invalid structured input generally returns 422.
- Uploads are refused by content type and declared size before the body is read, and the
  size is checked again once it is (images: JPEG, PNG, WebP; audio: WAV, OGG, MP3, AAC,
  FLAC). Photos are re-encoded, which drops their EXIF metadata.
- Incident creation is rate-limited per client address.
- Health exposes version, model names and configuration, and twin status. The capabilities inventory contains aggregate counts. Neither endpoint needs report data.
- Hospital capability data never overwrites itself on a duplicate name; the conflict is
  logged.

## Session boundaries in 2.1

Incident and media access requires the issuing HttpOnly SameSite cookie. Use HTTPS. Resource IDs alone grant no access. Cookies expire after one hour and a process restart invalidates them. Public metadata and synthetic practice endpoints are separate from private runs. Practice accepts structured choices and fixed samples only. No agency transport is configured.

The service limits concurrent analysis and rejects cross-site browser writes. Keep proxy headers under the control of a trusted ingress. Location lookups use installed data. The advanced map starts locally. Choosing the street map discloses the visible area and client IP to OpenFreeMap. Weather requests can disclose coordinates and model features can send approved inputs to Gemini. Disable external server calls for isolated evaluation with NETWORK_OFFLINE=true. Avoid sensitive input.

New completed runs and marked uploads are checked for expiry at five-minute intervals while the service is running. Deletion is logical and does not guarantee removal from backups, database pages or external providers. Review exported copies separately.

## Review history and dependencies

Recent draft versions are held only in memory. Clearing a draft drops the local history and snapshots. The browser can retain the language and a tab-scoped analysis ID. The latter does not grant access by itself. Plan reviews are separate, authenticated by the resource cookie and written to the run ledger. A history read is bounded to 50 entries. A saved review has no effect outside the analysis.

Only public build assets receive long-lived immutable caching and gzip compression. The service worker stores a public help page. It does not store reports, coordinates, voice, photos, API responses or plans. The Docker context excludes local demo files and environment files.

The December 2026 dependency update moves both [LangGraph SDK](https://github.com/langchain-ai/langgraph/releases) and LangSmith away from the affected orjson serializer. The lock now includes [meteorjson](https://github.com/trailofbits/meteorjson), a temporary upstream dependency. Review its support window before 31 May 2027. Repeat the pinned runtime and browser dependency checks in [verification](docs/verification.md) on each release. Audits cover known advisories and cannot establish the absence of vulnerabilities.

## Automated checks

- `Security` workflow: CodeQL with the extended security queries for the Python backend, the
  TypeScript frontend and the workflow files; an audit of every locked Python dependency against
  the PyPI advisory database; and, on pull requests, GitHub's dependency review, which fails on
  new high-severity advisories.
- `CI` audits the frontend's npm dependencies at high severity on every push.
- Every action is pinned to a full commit, checkouts do not keep the token, and Dependabot
  proposes weekly updates for Python, npm, Actions and the container base image.
- One advisory is excepted, with its reason, in `.github/workflows/security.yml`:
  GHSA-rr9w-vmjp-9cg9 in Pillow's ImageMath, which has no fixed release and which AEGIS X
  never calls.
