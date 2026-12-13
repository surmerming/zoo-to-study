"""Blender --background --factory-startup --python scripts/build-lion.py"""
from pathlib import Path
import runpy

import bpy
import numpy as np


def project(x, y, weight):
    u = np.interp(x, [44, 250, 400, 461, 480, 543, 680, 790, 960],
                  [224, 492, 645, 749, 774, 889, 1075, 1200, 1393])
    v = np.interp(y, [39, 150, 253, 350, 395, 550, 760, 967],
                  [113, 245, 380, 516, 587, 813, 1100, 1436])
    # Keep the original colors around feet and occlusion boundaries.
    weight *= np.clip((850 - y) / 220, 0, 1)
    return u, v, weight


if not bpy.app.background:
    raise RuntimeError("Run this script with Blender --background")
script = Path(__file__).resolve()
runpy.run_path(str(script.with_name("project-animal.py")), init_globals={
    "key": "african-lion", "title": "African lion", "project": project,
})
runpy.run_path(str(script.with_name("rig-lion.py")))
