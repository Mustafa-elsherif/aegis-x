.PHONY: setup dev test lint build-twin eval docker

setup:
	cd backend && uv sync --all-groups

dev:
	cd backend && uv run uvicorn aegis.api.app:create_app --factory --reload --port 7860

test:
	cd backend && uv run pytest

lint:
	cd backend && uv run ruff check . && uv run ruff format --check . && uv run mypy aegis

build-twin:
	cd backend && uv run --group twin python -m aegis.twin.build --twin cairo

eval:
	cd backend && uv run python scripts/run_evaluation.py

docker:
	docker compose up --build
