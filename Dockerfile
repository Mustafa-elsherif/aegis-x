# syntax=docker/dockerfile:1

# Stage 1: build the interface.
FROM node:24-slim AS web
WORKDIR /src
COPY VERSION ./
COPY frontend/package.json frontend/package-lock.json frontend/
RUN cd frontend && npm ci --no-audit --no-fund
COPY frontend frontend
RUN cd frontend && npm run build

# Stage 2: Python runtime serving the API and the built interface from one origin.
FROM python:3.12-slim AS runtime
COPY --from=ghcr.io/astral-sh/uv:0.13.12 /uv /usr/local/bin/uv
ENV UV_COMPILE_BYTECODE=1 \
    UV_LINK_MODE=copy \
    UV_PROJECT_ENVIRONMENT=/opt/venv \
    PATH=/opt/venv/bin:$PATH \
    PYTHONUNBUFFERED=1 \
    PYTHONDONTWRITEBYTECODE=1
WORKDIR /app
COPY VERSION ./
COPY backend/pyproject.toml backend/uv.lock backend/
RUN cd backend && uv sync --locked --no-dev --no-install-project
COPY backend/aegis backend/aegis
COPY backend/aegis_physics backend/aegis_physics
RUN cd backend && uv sync --locked --no-dev
COPY data data
RUN python -c "from pathlib import Path; from aegis.twin.network import prepare_runtime_files as p; [p(d) for d in Path('/app/data/twin').iterdir() if d.is_dir()]"
COPY --from=web /src/frontend/dist frontend/dist

RUN useradd --create-home --uid 1000 app && mkdir -p /app/var && chown app /app/var
USER app
ENV DATA_DIR=/app/data \
    STATIC_DIR=/app/frontend/dist \
    RUNTIME_DIR=/app/var \
    PORT=10000
EXPOSE 10000
CMD ["sh", "-c", "exec uvicorn aegis.api.app:create_app --factory --host 0.0.0.0 --port ${PORT} --proxy-headers --forwarded-allow-ips='*'"]
