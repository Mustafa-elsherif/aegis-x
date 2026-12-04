"""Weather from Open-Meteo: forecast API for live runs, archive API for replays.

Data: Open-Meteo (https://open-meteo.com), CC BY 4.0.
"""

from __future__ import annotations

from datetime import datetime, timedelta
from typing import Any, Literal
from urllib.parse import urlencode
from zoneinfo import ZoneInfo

import httpx
from pydantic import BaseModel, ConfigDict

FORECAST_BASE = "https://api.open-meteo.com/v1/forecast"
ARCHIVE_BASE = "https://archive-api.open-meteo.com/v1/archive"
VARIABLES = (
    "temperature_2m,relative_humidity_2m,wind_speed_10m,wind_direction_10m,cloud_cover,is_day"
)
TIMEZONE = "Africa/Cairo"
TIMEOUT_S = 10.0


class Weather(BaseModel):
    model_config = ConfigDict(frozen=True)

    observed_at: datetime
    temperature_c: float
    relative_humidity_pct: float
    wind_speed_m_s: float
    wind_from_deg: float
    cloud_cover_pct: float
    is_day: bool
    source: Literal["open-meteo-forecast", "open-meteo-archive"]
    source_url: str


def forecast_url(lat: float, lon: float, timezone: str = TIMEZONE) -> str:
    query = {
        "latitude": f"{lat:.4f}",
        "longitude": f"{lon:.4f}",
        "current": VARIABLES,
        "wind_speed_unit": "ms",
        "timezone": timezone,
    }
    return f"{FORECAST_BASE}?{urlencode(query)}"


def archive_url(lat: float, lon: float, when: datetime) -> str:
    tz = str(when.tzinfo) if when.tzinfo else TIMEZONE
    day = when.date().isoformat()
    query = {
        "latitude": f"{lat:.4f}",
        "longitude": f"{lon:.4f}",
        "start_date": day,
        "end_date": day,
        "hourly": VARIABLES,
        "wind_speed_unit": "ms",
        "timezone": tz,
    }
    return f"{ARCHIVE_BASE}?{urlencode(query)}"


def _weather(values: dict[str, Any], observed_at: datetime, source: str, url: str) -> Weather:
    return Weather.model_validate(
        {
            "observed_at": observed_at,
            "temperature_c": values["temperature_2m"],
            "relative_humidity_pct": values["relative_humidity_2m"],
            "wind_speed_m_s": values["wind_speed_10m"],
            "wind_from_deg": values["wind_direction_10m"],
            "cloud_cover_pct": values["cloud_cover"],
            "is_day": bool(values["is_day"]),
            "source": source,
            "source_url": url,
        }
    )


def parse_current(data: dict[str, Any], *, source_url: str) -> Weather:
    current = data["current"]
    tz = ZoneInfo(data.get("timezone", TIMEZONE))
    observed = datetime.fromisoformat(current["time"]).replace(tzinfo=tz)
    return _weather(current, observed, "open-meteo-forecast", source_url)


def parse_archive_at(data: dict[str, Any], when: datetime, *, source_url: str) -> Weather:
    """Values for the hour that contains `when` (the archive is hourly)."""
    hourly = data["hourly"]
    tz = when.tzinfo or ZoneInfo(TIMEZONE)
    hour = when.replace(minute=0, second=0, microsecond=0)
    key = hour.replace(tzinfo=None).isoformat(timespec="minutes")
    if key not in hourly["time"]:
        raise ValueError(f"{key} is not in the archive response")
    i = hourly["time"].index(key)
    values = {name: series[i] for name, series in hourly.items()}
    return _weather(values, hour.replace(tzinfo=tz), "open-meteo-archive", source_url)


def fetch_current(lat: float, lon: float, client: httpx.Client) -> Weather:
    url = forecast_url(lat, lon)
    resp = client.get(url, timeout=TIMEOUT_S)
    resp.raise_for_status()
    return parse_current(resp.json(), source_url=url)


def fetch_archive(lat: float, lon: float, when: datetime, client: httpx.Client) -> Weather:
    url = archive_url(lat, lon, when)
    resp = client.get(url, timeout=TIMEOUT_S)
    resp.raise_for_status()
    return parse_archive_at(resp.json(), when + timedelta(0), source_url=url)
