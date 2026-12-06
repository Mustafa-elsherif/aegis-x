from pathlib import Path

import pytest

import aegis
from aegis.config import Settings, get_settings

REPO_ROOT = Path(__file__).resolve().parents[2]


def test_version_matches_file() -> None:
    assert aegis.__version__ == (REPO_ROOT / "VERSION").read_text(encoding="utf-8").strip()


def test_settings_reads_key_from_env(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("GEMINI_API_KEY", "test-value")
    settings = Settings()
    assert settings.gemini_api_key is not None
    assert settings.gemini_api_key.get_secret_value() == "test-value"


def test_settings_repr_hides_key(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("GEMINI_API_KEY", "test-value")
    assert "test-value" not in repr(Settings())


def test_get_settings_is_cached() -> None:
    assert get_settings() is get_settings()


@pytest.mark.parametrize("blank", ["", "   "])
def test_blank_key_counts_as_unset(monkeypatch: pytest.MonkeyPatch, blank: str) -> None:
    monkeypatch.setenv("GEMINI_API_KEY", blank)
    assert Settings().gemini_api_key is None
