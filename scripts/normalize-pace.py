"""Even out the speaking pace of the recorded introductions.

Run with ~/AI/Qwen3-TTS/.venv/bin/python scripts/normalize-pace.py
Each clip is compared with the median pace of its language and retimed with
ffmpeg's atempo (pitch preserved) in a single pass, so nothing is re-encoded
twice. A small state file keeps later runs from stacking more stretching.
"""

import json
import subprocess
from pathlib import Path

import narrate

# Characters (Chinese) or words (English) per second across the current set.
TARGET = {"zh": 3.66, "en": 2.14}
FLOOR, CEIL = 0.78, 1.35
DEADBAND = 0.04

STATE = narrate.OUT / "info" / ".pace.json"


def pace(text: str, lang: str, seconds: float) -> float:
    units = len(text) if lang == "zh" else len(text.split())
    return units / seconds


def duration(path: Path) -> float:
    out = subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration",
         "-of", "csv=p=0", str(path)],
        capture_output=True, text=True, check=True,
    )
    return float(out.stdout)


def retime(path: Path, tempo: float):
    tmp = path.with_suffix(".tmp.mp3")
    subprocess.run(
        ["ffmpeg", "-loglevel", "error", "-y", "-i", str(path),
         "-af", f"atempo={tempo:.4f}", "-ac", "1", "-b:a", "64k", str(tmp)],
        check=True,
    )
    tmp.replace(path)


def main() -> int:
    jobs = narrate.build_jobs()
    seen = json.loads(STATE.read_text()) if STATE.exists() else {}
    changed = 0
    for key, (lang, style, text) in jobs.items():
        if style is narrate.NAME_STYLE or key in seen:
            continue
        path = narrate.path_for(key, style)
        if not path.exists():
            continue
        seconds = duration(path)
        tempo = min(max(TARGET[lang] / pace(text, lang, seconds), FLOOR), CEIL)
        if abs(tempo - 1) > DEADBAND:
            retime(path, tempo)
            after = duration(path)
            changed += 1
            print(
                f"{key}: {seconds:.1f}s -> {after:.1f}s "
                f"(atempo {tempo:.2f}, rate {pace(text, lang, after):.2f})",
                flush=True,
            )
        seen[key] = round(seconds, 2)
    STATE.write_text(json.dumps(seen, indent=0, sort_keys=True) + "\n")
    print(f"{changed} clip(s) retimed, {len(seen)} tracked")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())