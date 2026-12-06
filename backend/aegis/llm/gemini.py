"""Gemini transport for LlmClient (google-genai SDK, called only from the server)."""

from __future__ import annotations

from typing import Any

from google import genai
from google.genai import errors, types

# Thinking kept low: extraction and checking need speed more than long deliberation,
# and the first verified plan must arrive within a minute.
THINKING_LEVEL: dict[str, str] = {
    "gemini-3.5-flash-lite": "minimal",
    "gemini-3.8-flash": "low",
    "gemini-4-hydrogen": "low",
}
REQUEST_TIMEOUT_MS = 45_000


class GeminiTransport:
    def __init__(self, api_key: str) -> None:
        self._client = genai.Client(
            api_key=api_key, http_options=types.HttpOptions(timeout=REQUEST_TIMEOUT_MS)
        )

    def __call__(self, *, model: str, system: str, user: str, schema: dict[str, Any]) -> str:
        return self._generate(model=model, contents=user, system=system, schema=schema)

    def transcribe(
        self, *, model: str, audio: bytes, mime: str, system: str, schema: dict[str, Any]
    ) -> str:
        """Send a recorded report as inline audio; the reply is JSON matching ``schema``."""
        part = types.Part.from_bytes(data=audio, mime_type=mime)
        return self._generate(model=model, contents=[part], system=system, schema=schema)

    def _generate(self, *, model: str, contents: Any, system: str, schema: dict[str, Any]) -> str:
        from aegis.llm.client import TransportError

        level = THINKING_LEVEL.get(model)
        config = types.GenerateContentConfig(
            system_instruction=system,
            temperature=0,
            response_mime_type="application/json",
            response_json_schema=schema,
            thinking_config=types.ThinkingConfig(thinking_level=level) if level else None,
        )
        try:
            response = self._client.models.generate_content(
                model=model, contents=contents, config=config
            )
        except errors.APIError as exc:
            raise TransportError(exc.code, exc.message or "") from exc
        except TimeoutError as exc:
            raise TransportError(504, "request timed out") from exc
        if not response.text:
            raise TransportError(None, "empty response")
        return response.text
