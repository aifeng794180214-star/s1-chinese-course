#!/usr/bin/env python3
"""Check that every manifest clip exists and is not empty."""

from __future__ import annotations

import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
MANIFEST = ROOT / "audio" / "manifest.json"


def main() -> int:
    data = json.loads(MANIFEST.read_text(encoding="utf-8"))
    missing: list[str] = []
    for item in data["items"]:
        path = ROOT / item["path"]
        if not path.is_file() or path.stat().st_size <= 0:
            missing.append(item["id"])
    print(f"checked {len(data['items'])}, missing {len(missing)}")
    if missing:
        print("\n".join(missing[:50]))
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
