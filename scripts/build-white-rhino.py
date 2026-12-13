"""Blender --background --factory-startup --python scripts/build-white-rhino.py"""
from pathlib import Path
import runpy

import bpy
import numpy as np


def reshape(mesh):
    # Lengthen the front horn and muzzle while keeping the neck fixed.
    for vertex in mesh.vertices:
        x, y, z = vertex.co
        if x < -.17 and y < -.12:
            front = min(1, (-y - .12) / .15)
            muzzle = min(1, (-x - .17) / .19) * front
            horn = max(0, min(1, (z - .055) / .11)) * muzzle
            vertex.co.x -= .076 * muzzle + .023 * horn
            vertex.co.z += .055 * horn
    mesh.update()


def project(x, y, weight):
    # Match ear, eye, horn, shoulder and rump in the 512px reference.
    x, y = x / 2, y / 2
    u = 3 * np.interp(x, [20, 43, 79, 128, 166, 245, 400, 472],
                      [21, 41, 78, 126, 162, 248, 404, 471])
    v = 3 * np.interp(y, [92, 127, 146, 212, 259, 277, 320, 415],
                      [82, 111, 141, 208, 267, 287, 324, 424])
    weight *= np.clip((395 - y) / 75, 0, 1)
    return u, v, weight


script = Path(__file__ if bpy.app.background else bpy.context.space_data.text.filepath)
runpy.run_path(str(script.with_name("project-animal.py")), init_globals={
    "key": "white-rhino", "title": "White rhino", "reshape": reshape, "project": project,
})
