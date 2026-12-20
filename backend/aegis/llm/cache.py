"""Response cache for model calls.

Two layers: `recorded_dir` holds responses committed with the repo (reference incident
replays, offline demo) and is read first; `runtime_dir` collects new responses at run time.
"""

from __future__ import annotations

import json
import shutil
from pathlib import Path
from typing import Any


class ResponseCache:
    def __init__(self, *, recorded_dir: Path, runtime_dir: Path, enabled: bool = True) -> None:
        self.enabled = enabled
        self.recorded_dir = recorded_dir
        self.runtime_dir = runtime_dir

    @staticmethod
    def _path(root: Path, key: str) -> Path:
        return root / key[:2] / f"{key}.json"

    def get(self, key: str) -> dict[str, Any] | None:
        if not self.enabled:
            return None
        for root in (self.recorded_dir, self.runtime_dir):
            path = self._path(root, key)
            if path.is_file():
                data: dict[str, Any] = json.loads(path.read_text(encoding="utf-8"))
                return data
        return None

    def put(self, key: str, record: dict[str, Any]) -> None:
        if not self.enabled:
            return
        path = self._path(self.runtime_dir, key)
        path.parent.mkdir(parents=True, exist_ok=True)
        tmp = path.with_suffix(".tmp")
        tmp.write_text(json.dumps(record, ensure_ascii=False, indent=1), encoding="utf-8")
        tmp.replace(path)

    def promote_all(self) -> int:
        """Copy every runtime response into the recorded layer; returns how many."""
        count = 0
        for src in self.runtime_dir.glob("*/*.json"):
            dest = self._path(self.recorded_dir, src.stem)
            dest.parent.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(src, dest)
            count += 1
        return count
