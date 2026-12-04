"""Agent 3, Context: weather at the incident and the atmospheric stability class."""

from __future__ import annotations

from datetime import UTC, datetime

import httpx

from aegis.agents.context import RunContext
from aegis.physics.dispersion import pasquill_class, solar_altitude_deg
from aegis.state.incident import Conditions, LatLon
from aegis.tools.weather import Weather, fetch_archive, fetch_current

PRODUCER = "context"
# US EPA OCA Guidance (2009): worst-case meteorology is stability F with 1.5 m/s wind
# (header of the OCA reference tables). Temperature and humidity are planning values.
WORST_CASE_WIND_M_S = 1.5
WORST_CASE_STABILITY = "F"
FALLBACK_TEMP_C = 25.0
FALLBACK_RH_PCT = 50.0
OCA_URL = "https://www.epa.gov/sites/default/files/2013-11/documents/oca-chps.pdf"


def run_context(ctx: RunContext, location: LatLon) -> Conditions:
    when = ctx.reference_time if ctx.mode == "replay" and ctx.reference_time else None
    try:
        weather: Weather = (
            fetch_archive(location.lat, location.lon, when, ctx.http)
            if when
            else fetch_current(location.lat, location.lon, ctx.http)
        )
    except (httpx.HTTPError, ValueError, KeyError) as exc:
        return _fallback(ctx, location, when or datetime.now(UTC), str(exc))

    altitude = solar_altitude_deg(location.lat, location.lon, weather.observed_at)
    stability = pasquill_class(
        weather.wind_speed_m_s,
        is_day=weather.is_day,
        solar_altitude=altitude,
        cloud_fraction=weather.cloud_cover_pct / 100.0,
    )
    entry = ctx.ledger.append(
        "tool",
        producer=PRODUCER,
        payload={
            "tool": weather.source,
            "url": weather.source_url,
            "observed_at": weather.observed_at.isoformat(),
            "temperature_c": weather.temperature_c,
            "relative_humidity_pct": weather.relative_humidity_pct,
            "wind_speed_m_s": weather.wind_speed_m_s,
            "wind_from_deg": weather.wind_from_deg,
            "cloud_cover_pct": weather.cloud_cover_pct,
            "is_day": weather.is_day,
            "solar_altitude_deg": round(altitude, 1),
            "stability": stability,
        },
    )
    return Conditions(
        observed_at=weather.observed_at,
        temperature_c=weather.temperature_c,
        relative_humidity_pct=weather.relative_humidity_pct,
        wind_speed_m_s=weather.wind_speed_m_s,
        wind_from_deg=weather.wind_from_deg,
        cloud_cover_pct=weather.cloud_cover_pct,
        is_day=weather.is_day,
        solar_altitude_deg=round(altitude, 1),
        stability=stability,
        source=weather.source,
        source_url=weather.source_url,
        ledger_id=entry.id,
    )


def _fallback(ctx: RunContext, location: LatLon, when: datetime, error: str) -> Conditions:
    altitude = solar_altitude_deg(location.lat, location.lon, when)
    entry = ctx.ledger.append(
        "tool",
        producer=PRODUCER,
        payload={
            "tool": "weather_fallback",
            "error": error[:200],
            "rule": "US EPA OCA worst case: stability F, wind 1.5 m/s; wind direction unknown",
            "url": OCA_URL,
            "temperature_c": FALLBACK_TEMP_C,
            "relative_humidity_pct": FALLBACK_RH_PCT,
            "wind_speed_m_s": WORST_CASE_WIND_M_S,
            "stability": WORST_CASE_STABILITY,
        },
    )
    return Conditions(
        observed_at=when,
        temperature_c=FALLBACK_TEMP_C,
        relative_humidity_pct=FALLBACK_RH_PCT,
        wind_speed_m_s=WORST_CASE_WIND_M_S,
        wind_from_deg=0.0,
        cloud_cover_pct=0.0,
        is_day=altitude > 0,
        solar_altitude_deg=round(altitude, 1),
        stability=WORST_CASE_STABILITY,
        source="fallback",
        source_url=OCA_URL,
        ledger_id=entry.id,
    )
