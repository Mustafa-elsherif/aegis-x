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

- Every request body is a typed schema: report text is capped at 4,000 characters, latitude
  and longitude are range-checked, photo IDs must be 32 hex characters, and chat messages
  are limited in number, role and length. Malformed input gets a 422, never a crash.
- Uploads are refused by content type and declared size before the body is read, and the
  size is checked again once it is (images: JPEG, PNG, WebP; audio: WAV, OGG, MP3, AAC,
  FLAC). Photos are re-encoded, which drops their EXIF metadata.
- Incident creation is rate-limited per client address.
- The health endpoint reports only counts and status words, never exception details.
- Hospital capability data never overwrites itself on a duplicate name; the conflict is
  logged.
