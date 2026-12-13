"""Blender --background --factory-startup --python scripts/build-emperor-penguin.py"""
from pathlib import Path
import runpy

import bpy
import numpy as np


def project(x, y, weight):
    # Map the head and body separately. The source beak is higher than the mesh tip.
    head = np.clip((230 - y) / 90, 0, 1)
    face = np.interp(x, [390, 460, 487, 560, 604, 690, 760],
                      [203, 232, 243, 279, 300, 343, 385])
    body = np.interp(x, [177, 256, 323, 406, 500, 607, 693, 763],
                      [116, 139, 161, 201, 244, 296, 332, 356])
    u = 3 * (face * head + body * (1 - head))
    bill = np.clip((x - 588) / 152, 0, 1)
    v = 3 * (np.interp(y, [0, 43, 85, 154, 200, 420, 768, 915, 995],
                      [30, 55, 70, 102, 120, 223, 391, 446, 489]) - 17 * bill * head)
    # The toes and tail overlap differently in the reference.
    weight *= np.clip((925 - y) / 105, 0, 1)
    return u, v, weight


script = Path(__file__ if bpy.app.background else bpy.context.space_data.text.filepath)
runpy.run_path(str(script.with_name("project-animal.py")), init_globals={
    "key": "emperor-penguin", "title": "Emperor penguin", "project": project,
})
