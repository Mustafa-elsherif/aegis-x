import json
from datetime import datetime
from pathlib import Path
from zoneinfo import ZoneInfo

import pytest

from aegis.tools.weather import archive_url, forecast_url, parse_archive_at, parse_current

FIXTURES = Path(__file__).resolve().parents[1] / "fixtures"
CAIRO = ZoneInfo("Africa/Cairo")


def load(name: str) -> dict[str, object]:
    data: dict[str, object] = json.loads((FIXTURES / name).read_text(encoding="utf-8"))
    return data


def test_archive_returns_hour_of_incident() -> None:
    when = datetime(2026, 11, 25, 18, 8, tzinfo=CAIRO)
    weather = parse_archive_at(load("openmeteo_archive_warraq.json"), when, source_url="u")
    assert weather.observed_at == datetime(2026, 11, 25, 18, 0, tzinfo=CAIRO)
    assert weather.temperature_c == 22.7
    assert weather.relative_humidity_pct == 45
    assert weather.wind_speed_m_s == 3.34
    assert weather.wind_from_deg == 13
    assert weather.cloud_cover_pct == 41
    assert weather.is_day is False
    assert weather.source == "open-meteo-archive"


def test_archive_rejects_time_outside_response() -> None:
    when = datetime(2026, 11, 27, 18, 0, tzinfo=CAIRO)
    with pytest.raises(ValueError, match="not in"):
        parse_archive_at(load("openmeteo_archive_warraq.json"), when, source_url="u")


def test_current_weather_is_timestamped() -> None:
    weather = parse_current(load("openmeteo_current_cairo.json"), source_url="u")
    assert weather.observed_at.tzinfo is not None
    assert weather.source == "open-meteo-forecast"
    assert weather.wind_speed_m_s >= 0


def test_urls_request_metric_units_and_local_time() -> None:
    assert "wind_speed_unit=ms" in forecast_url(30.1, 31.21)
    url = archive_url(30.1, 31.21, datetime(2026, 11, 25, 18, 8, tzinfo=CAIRO))
    assert "start_date=2026-11-25" in url
    assert "timezone=Africa%2FCairo" in url
