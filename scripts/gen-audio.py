#!/usr/bin/env python3
"""Generate Cantonese mp3 clips with the edge-tts command already installed on this PC.

This script uses only the Python standard library. It does not install packages.
"""

from __future__ import annotations

import argparse
import json
import shutil
import subprocess
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DEFAULT_MANIFEST = ROOT / "audio" / "manifest.json"
FAIL_LOG = ROOT / "audio" / "gen-audio-failures.log"
VOICE = "zh-HK-HiuGaaiNeural"
PAUSE_SECONDS = 0.35


def edge_tts_command() -> list[str]:
    found = shutil.which("edge-tts")
    if found:
        return [found]
    return [sys.executable, "-m", "edge_tts"]


def generate_one(command: list[str], text: str, dest: Path) -> None:
    dest.parent.mkdir(parents=True, exist_ok=True)
    subprocess.run(
        [*command, "--voice", VOICE, "--text", text, "--write-media", str(dest)],
        check=True,
    )
    if not dest.exists() or dest.stat().st_size <= 0:
        raise RuntimeError(f"edge-tts wrote an empty file: {dest}")


def main() -> int:
    parser = argparse.ArgumentParser(description="Create zh-HK-HiuGaaiNeural mp3 files from audio/manifest.json")
    parser.add_argument("--manifest", default=str(DEFAULT_MANIFEST))
    parser.add_argument("--limit", type=int, default=0, help="Only generate the first N missing clips, for a test run")
    args = parser.parse_args()

    manifest_path = Path(args.manifest)
    data = json.loads(manifest_path.read_text(encoding="utf-8"))
    items = data["items"]
    if args.limit > 0:
        items = items[: args.limit]
    command = edge_tts_command()
    failures: list[str] = []
    total = len(items)

    for index, item in enumerate(items, start=1):
        dest = ROOT / item["path"]
        if dest.exists() and dest.stat().st_size > 0:
            print(f"[{index}/{total}] skip {item['id']}", flush=True)
            continue
        wrote = False
        for attempt in range(1, 4):
            try:
                generate_one(command, item["text"], dest)
                wrote = True
                print(f"[{index}/{total}] wrote {dest.name} ({dest.stat().st_size} bytes)", flush=True)
                break
            except (OSError, subprocess.CalledProcessError, RuntimeError) as exc:
                print(f"[{index}/{total}] attempt {attempt} failed for {item['id']}: {exc}", flush=True)
                if dest.exists() and dest.stat().st_size == 0:
                    dest.unlink()
                time.sleep(1.5 * attempt)
        if not wrote:
            failures.append(item["id"])
        time.sleep(PAUSE_SECONDS)

    FAIL_LOG.parent.mkdir(parents=True, exist_ok=True)
    FAIL_LOG.write_text("\n".join(failures) + ("\n" if failures else ""), encoding="utf-8")
    print(f"done. failures={len(failures)}. log={FAIL_LOG}", flush=True)
    return 1 if failures else 0


if __name__ == "__main__":
    raise SystemExit(main())
