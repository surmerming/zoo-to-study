"""Generate the Wild Pals voice clips with the local Qwen3-TTS model.

Run with ~/AI/Qwen3-TTS/.venv/bin/python scripts/narrate.py [jobs]

Job names look like "african-lion-en" (exhibit name) and
"african-lion-zh-info" (spoken exhibit introduction). Without arguments the
script fills in every missing clip, so re-running it is safe.
"""

import ast
import os
from pathlib import Path
import re
import subprocess
import sys
import time

os.environ.update(HF_HUB_OFFLINE="1", PYTORCH_ENABLE_MPS_FALLBACK="1")

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "src/audio"
MODEL = Path.home() / "AI/Qwen3-TTS/models/CustomVoice"

NAME_STYLE = """用给小朋友讲解的语气朗读。亲切、明亮、口齿清楚，语速稍慢，
每个音节都完整，避免夸张的播音腔和拖长音。"""
INFO_STYLE = """像动物园的讲解员在给小朋友介绍动物。温和亲切，节奏舒缓，
句子之间留一点停顿，重要特征处稍微加重，不要念得像说明书。"""

VOICES = {"en": "Serena", "zh": "Serena"}


def scan_animals():
    text = (ROOT / "src/catalog.ts").read_text()
    rows = re.findall(
        r'key:\s*"([^"]+)",\s*en:\s*"([^"]+)",\s*zh:\s*"([^"]+)"', text, re.S
    )
    if len(rows) != 76:
        raise ValueError(f"Expected 76 exhibits, found {len(rows)}")
    return rows


def scan_profiles():
    text = (ROOT / "src/profiles.ts").read_text()
    found = {}
    for index, body in re.findall(r"\n  (\d+): \[(.*?)\n  \],", text, re.S):
        fields = ast.literal_eval("[" + body + "]")
        if len(fields) != 6:
            raise ValueError(f"Exhibit {index} has {len(fields)} fields")
        found[int(index)] = fields
    if len(found) != 76:
        raise ValueError(f"Expected 76 profiles, found {len(found)}")
    return found


def build_jobs():
    profiles = scan_profiles()
    jobs = {}
    for index, (key, en, zh) in enumerate(scan_animals(), start=1):
        if not re.fullmatch(r"[a-z0-9-]+", key):
            raise ValueError(f"Invalid key: {key}")
        home, habitat, food, diet, story, fact = profiles[index]
        jobs[f"{key}-en"] = ("en", NAME_STYLE, en)
        jobs[f"{key}-zh"] = ("zh", NAME_STYLE, zh)
        jobs[f"{key}-en-info"] = (
            "en",
            INFO_STYLE,
            f"{en}. It lives in {home[0].lower() + home[1:]}. "
            f"It eats {food[0].lower() + food[1:]}. {story}",
        )
        jobs[f"{key}-zh-info"] = (
            "zh",
            INFO_STYLE,
            f"{zh}。它住在{habitat}。它吃{diet}。{fact}",
        )
    return jobs


def path_for(key: str, style: str) -> Path:
    """Exhibit names ship with the app; the long introductions live apart."""
    folder = OUT if style is NAME_STYLE else OUT / "info"
    folder.mkdir(parents=True, exist_ok=True)
    return folder / f"{key}.mp3"


def encode(wave, rate, target: Path):
    tmp = target.with_suffix(".tmp.mp3")
    subprocess.run(
        [
            "ffmpeg", "-loglevel", "error", "-y",
            "-f", "f32le", "-ar", str(rate), "-ac", "1", "-i", "-",
            # Gentle levelling so quiet and loud clips sit at a similar volume.
            "-af", "loudnorm=I=-18:TP=-2:LRA=11",
            "-ac", "1", "-b:a", "64k", str(tmp),
        ],
        input=wave.astype("float32").tobytes(),
        check=True,
    )
    tmp.replace(target)


def main():
    jobs = build_jobs()
    OUT.mkdir(parents=True, exist_ok=True)
    requested = sys.argv[1:]
    unknown = set(requested) - jobs.keys()
    if unknown:
        raise SystemExit("Unknown jobs: " + ", ".join(sorted(unknown)))
    todo = requested or [k for k in jobs if not path_for(k, jobs[k][1]).exists()]
    # Exhibit names first so a usable build exists long before the long intros.
    todo.sort(key=lambda k: (jobs[k][1] is not NAME_STYLE, k))
    if not todo:
        print("Everything is already generated.")
        return

    import torch
    from qwen_tts import Qwen3TTSModel

    model = Qwen3TTSModel.from_pretrained(
        str(MODEL),
        device_map="mps",
        dtype=torch.float32,
        attn_implementation="eager",
    )

    # MPS memory creeps up over a long run and the GPU can stall, so the
    # process hands the remaining work to a fresh copy of itself now and then.
    chunk = int(os.environ.get("NARRATE_CHUNK", "8"))
    done = 0
    start = time.monotonic()
    while todo:
        lang, style, text = jobs[todo[0]]
        # Short names batch well; the longer introductions need more room.
        batch = [k for k in todo if jobs[k][0] == lang and jobs[k][1] == style][
            : 8 if style == NAME_STYLE else 2
        ]
        waves, rate = model.generate_custom_voice(
            text=[jobs[k][2] for k in batch],
            language="English" if lang == "en" else "Chinese",
            speaker=VOICES[lang],
            instruct=style,
            max_new_tokens=1200,
        )
        for key, wave in zip(batch, waves, strict=True):
            seconds = len(wave) / rate
            low, high = (0.3, 6) if jobs[key][1] is NAME_STYLE else (4, 70)
            if not low < seconds < high:
                print(f"skip {key}: {seconds:.2f}s", flush=True)
                continue
            encode(wave, rate, path_for(key, jobs[key][1]))
            done += 1
        todo = [k for k in todo if k not in batch]
        torch.mps.empty_cache()
        print(
            f"{done}/{len(requested) or done} {batch[0]}… "
            f"{time.monotonic() - start:.0f}s",
            flush=True,
        )
        if todo and done >= chunk:
            print("restarting to release MPS memory", flush=True)
            os.execv(
                sys.executable,
                [sys.executable, str(Path(__file__).resolve()), *todo],
            )


if __name__ == "__main__":
    main()