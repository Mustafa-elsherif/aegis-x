from pathlib import Path

from fastapi.testclient import TestClient

import aegis
from aegis.api.app import create_app
from aegis.config import Settings


def client(tmp_path: Path, **overrides: object) -> TestClient:
    static = tmp_path / "static"
    static.mkdir()
    (static / "index.html").write_text("<!doctype html><title>AEGIS X</title>", encoding="utf-8")
    settings = Settings(static_dir=static, runtime_dir=tmp_path / "runs", **overrides)  # type: ignore[arg-type]
    return TestClient(create_app(settings))


def test_health_reports_version_twin_and_models(tmp_path: Path) -> None:
    body = client(tmp_path, gemini_api_key="x").get("/api/v1/health").json()
    assert body["status"] == "ok"
    assert body["version"] == aegis.__version__
    assert body["twin"]["id"] == "cairo"
    assert body["twin"]["built_at"].startswith("2026-12-04")
    assert body["models"]["configured"] is True
    assert body["models"]["fast"] == ["gemini-3.5-flash-lite", "gemini-4-hydrogen"]


def test_health_without_key_says_cached_only(tmp_path: Path) -> None:
    body = client(tmp_path, gemini_api_key=None).get("/api/v1/health").json()
    assert body["models"]["configured"] is False
    assert body["models"]["mode"] == "cached-only"


def test_health_never_exposes_key(tmp_path: Path) -> None:
    text = client(tmp_path, gemini_api_key="secret-value-123").get("/api/v1/health").text
    assert "secret-value-123" not in text


def test_index_served_at_root_and_spa_routes(tmp_path: Path) -> None:
    c = client(tmp_path)
    assert "AEGIS X" in c.get("/").text
    assert "AEGIS X" in c.get("/operations/abc").text


def test_unknown_api_path_is_json_404(tmp_path: Path) -> None:
    resp = client(tmp_path).get("/api/v1/nope")
    assert resp.status_code == 404
    assert resp.headers["content-type"].startswith("application/json")


def test_security_headers(tmp_path: Path) -> None:
    headers = client(tmp_path).get("/").headers
    assert "default-src 'self'" in headers["content-security-policy"]
    assert headers["x-content-type-options"] == "nosniff"
    assert headers["referrer-policy"] == "strict-origin-when-cross-origin"


def test_evaluation_serves_the_recorded_run(tmp_path: Path) -> None:
    body = client(tmp_path).get("/api/v1/evaluation").json()
    summary = body["summary"]
    assert summary["classification_total"] == len(body["results"])
    assert isinstance(summary["avg_latency_s"], float)


def test_network_offline_disables_both_provider_indicators(tmp_path: Path) -> None:
    c = client(tmp_path, gemini_api_key="unused", network_offline=True)
    assert c.get("/api/v1/health").json()["models"]["configured"] is False
    assert c.get("/api/v1/capabilities").json()["provider_configured"] is False


def test_public_bundle_compression_does_not_cache_private_responses(tmp_path: Path) -> None:
    static = tmp_path / "public"
    assets = static / "assets"
    assets.mkdir(parents=True)
    (static / "index.html").write_text("<title>Test</title>")
    bundle = "const test = 1; " * 1000
    (assets / "index-12345678.js").write_text(bundle)
    settings = Settings(static_dir=static, runtime_dir=tmp_path / "var", llm_offline=True)
    c = TestClient(create_app(settings), headers={"Accept-Encoding": "gzip"})
    response = c.get("/assets/index-12345678.js")
    assert response.text == bundle
    assert response.headers["content-encoding"] == "gzip"
    assert "immutable" in response.headers["cache-control"]
    assert c.get("/").headers["cache-control"] == "no-cache"
    assert "no-store" in c.get("/api/v1/capabilities").headers["cache-control"]
    assert "content-encoding" not in c.get("/api/v1/health").headers
