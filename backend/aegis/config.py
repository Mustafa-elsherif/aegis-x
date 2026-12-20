"""Runtime configuration, read once from the environment."""

from functools import lru_cache
from importlib.metadata import version
from pathlib import Path

from pydantic import SecretStr, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

REPO_ROOT = Path(__file__).resolve().parents[2]


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=REPO_ROOT / ".env", env_file_encoding="utf-8", extra="ignore"
    )

    gemini_api_key: SecretStr | None = None
    data_dir: Path = REPO_ROOT / "data"
    static_dir: Path = REPO_ROOT / "frontend" / "dist"
    runtime_dir: Path = REPO_ROOT / "data" / "runs"
    max_reports_per_run: int = 10
    runs_per_ip_per_minute: int = 6
    max_body_bytes: int = 262_144
    # Photo and voice uploads only; everything else keeps max_body_bytes.
    max_media_bytes: int = 8_388_608
    vision_model: Path = REPO_ROOT / "data" / "models" / "dfire.onnx"
    twin_id: str = "cairo"
    version: str = version("aegis-x")
    llm_fast_models: list[str] = ["gemini-3.5-flash-lite", "gemini-4-hydrogen"]
    llm_strong_models: list[str] = ["gemini-4-hydrogen", "gemini-3.5-flash-lite"]
    llm_offline: bool = False
    network_offline: bool = False
    # Public address of the deployed app, used for the link in public alerts. Unset: no link.
    public_url: str = ""

    @field_validator("gemini_api_key", mode="before")
    @classmethod
    def _blank_key_is_unset(cls, value: object) -> object:
        # An empty or whitespace-only GEMINI_API_KEY means "no key", not a key that fails.
        if isinstance(value, str) and not value.strip():
            return None
        return value


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    return Settings()
