"""Records the intake model's answers for every reference-incident report.

Replays of the five reference incidents then run fully without a GEMINI_API_KEY: the
client finds each extraction in data/llm_cache, which ships with the repository. Every
entry is a real model response, keyed by prompt, report text, schema and model.

Usage (needs GEMINI_API_KEY in .env):  python scripts/record_replay_cache.py
"""

from __future__ import annotations

import sys
import time
from pathlib import Path

import yaml

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from aegis.agents.intake import PROMPT_A, PROMPT_B, Extraction
from aegis.config import get_settings
from aegis.llm.cache import ResponseCache
from aegis.llm.client import LlmClient, LlmInvalidOutputError, LlmUnavailableError
from aegis.llm.gemini import GeminiTransport

# Free-tier keys allow about 15 requests a minute; a pause between fresh calls keeps the
# run under that limit. Cached answers need no call and no pause.
PAUSE_S = 4.5
FIRST = "warraq-2026"


def main() -> int:
    settings = get_settings()
    if settings.gemini_api_key is None:
        print("GEMINI_API_KEY is not set; nothing recorded.")
        return 1
    recorded = settings.data_dir / "llm_cache"
    client = LlmClient(
        transport=GeminiTransport(settings.gemini_api_key.get_secret_value()),
        cache=ResponseCache(recorded_dir=recorded, runtime_dir=recorded),
        tiers={"fast": settings.llm_fast_models, "strong": settings.llm_strong_models},
    )
    texts: list[str] = []
    # The Al-Warraq demo goes first: it is the one-click replay.
    paths = sorted(
        (settings.data_dir / "incidents").glob("*.yaml"), key=lambda p: (p.stem != FIRST, p.stem)
    )
    for path in paths:
        data = yaml.safe_load(path.read_text(encoding="utf-8")) or {}
        for entry in data.get("timeline", []):
            for text in (entry.get("fact") or {}).values():
                if text and text not in texts:
                    texts.append(text)
    fresh = failed = 0
    for i, text in enumerate(texts, start=1):
        for prompt in (PROMPT_A, PROMPT_B):
            try:
                result = client.generate(prompt, user=text, schema=Extraction, tier="fast")
            except (LlmUnavailableError, LlmInvalidOutputError) as exc:
                failed += 1
                print(f"[{i}/{len(texts)}] {prompt.id} failed: {exc}")
                continue
            if not result.cached:
                fresh += 1
                time.sleep(PAUSE_S)
        print(f"[{i}/{len(texts)}] done", flush=True)
    print(f"{len(texts)} reports, {fresh} new responses, {failed} failures")
    return 1 if failed else 0


if __name__ == "__main__":
    raise SystemExit(main())
