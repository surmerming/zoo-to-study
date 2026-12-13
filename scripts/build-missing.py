"""Build missing catalog models sequentially. Safe to resume after interruption."""
import os
from pathlib import Path
import re
import subprocess

root = Path(__file__).resolve().parents[1]
blender = os.getenv("BLENDER", "/Applications/Blender.app/Contents/MacOS/Blender")
keys = re.findall(r'key: "([a-z-]+)"', (root / "src/catalog.ts").read_text())
custom = {"african-lion", "white-rhino", "emperor-penguin", "hippopotamus",
          "asian-elephant", "toucan", "giant-panda", "whale-shark"}
for number, key in enumerate(keys, 1):
    glb = root / f"src/models/{key}-web.glb"
    blend = root / f"art/{key}.blend"
    if key in custom or (glb.exists() and blend.exists()):
        continue
    print(f"{number}/{len(keys)} {key}", flush=True)
    result = subprocess.run([blender, "-b", "--factory-startup", "--python-exit-code", "1",
                             "-P", "scripts/build-catalog.py", "--", key],
                            cwd=root, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)
    if result.returncode or not glb.exists() or not blend.exists():
        raise RuntimeError(result.stdout[-1800:])
    print(next((line for line in result.stdout.splitlines() if line.startswith("Registration")),
               f"Calibrated {key}"), flush=True)
