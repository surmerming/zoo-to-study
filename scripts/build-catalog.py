"""Blender --background --factory-startup --python scripts/build-catalog.py -- oryx"""
from pathlib import Path
from math import pi
import runpy
import sys

import bpy
from mathutils import Euler
import numpy as np

root = Path(__file__).resolve().parents[1]
key = sys.argv[sys.argv.index("--") + 1]
assert key.isascii() and key.replace("-", "").isalpha()
title = key.replace("-", " ").capitalize()
models = root / "src/models"
output = models / f"{key}-web.glb"


def reshape(mesh):
    if key == "gibbon":
        # The reconstructed canopy includes a flat grey strip at the top.
        # Collapse it into the foliage while keeping the mesh closed.
        for vertex in mesh.vertices:
            x, y, z = vertex.co
            if z > .34:
                crown = .383 + .055 * np.cos(12*x) + .018 * np.sin(35*x)
                if z > crown:
                    vertex.co.z = crown + .12 * (z - crown)
        mesh.update()
        for loop, color in zip(mesh.loops, mesh.color_attributes[0].data):
            x, y, z = mesh.vertices[loop.vertex_index].co
            if z > .30 and max(color.color[:3]) - min(color.color[:3]) < .10:
                light = .75 + .19 * np.sin(65*x + 24*z) + .12 * np.cos(46*y)
                color.color = (.40 * light, .47 * light, .15 * light, 1)
    if key == "oryx":
        # Extend the horns above the ears to match the original portrait.
        for v in mesh.vertices:
            x, y, z = v.co
            if x > .09 and z > .20:
                rise = z - .20
                v.co.z += .32 * rise
                v.co.x -= .36 * rise
        mesh.update()


def register(x, y, weight, pixels, colors):
    if key == "gibbon":
        # The photograph stops at the branch. Preserve the mesh tree colors.
        u = np.interp(x / 2, [170, 204, 260, 316, 340, 460], [108, 146, 240, 310, 337, 474])
        v = np.interp(y / 2, [100, 155, 188, 230, 320, 445], [32, 104, 149, 207, 327, 482])
        weight *= np.clip((x / 2 - 160) / 20, 0, 1) * np.clip((y / 2 - 104) / 24, 0, 1)
        weight *= np.clip((462 - y / 2) / 62, 0, 1)
        return 3 * u, 3 * v, weight
    # Match the visible mesh against the opaque subject, ignoring stray alpha.
    rows, cols = np.where(pixels[:, :, 3] > .6)
    visible = np.flatnonzero(weight > .65)
    if not len(visible):
        raise ValueError("No visible surface")
    sample = visible[::max(1, len(visible) // 3000)]
    source = np.stack((x, y))
    lo, hi = np.percentile(source, [.1, 99.9], axis=1)
    a, b = np.percentile(np.stack((cols, rows)), [.04, 99.96], axis=1)
    scale = (b - a) / (hi - lo)
    center = (a + b) / 2
    points = (source.T - (lo + hi) / 2) * scale
    target = np.sqrt(colors[sample])
    # Coarse-to-fine translation and scale search using robust color residuals.
    def score(offset, stretch):
        u, v = (points[sample] * stretch + offset).astype(int).T
        px = pixels[v.clip(0, 1535), u.clip(0, 1535)]
        error = np.abs(np.sqrt(px[:, :3]) - target).mean(axis=1)
        return np.where(px[:, 3] > .5, np.minimum(error, .3), .4).mean()

    stretch = np.ones(2)
    for step in (.045, .022, .011, .005, .002):
        for axis in range(2):
            delta = np.eye(2)[axis] * step
            center = min((center + i * delta * (b - a) for i in range(-2, 3)),
                         key=lambda c: score(c, stretch))
            stretch = min((stretch + i * delta for i in range(-2, 3)),
                          key=lambda s: score(center, s))
    u, v = (points * stretch + center).T
    weight *= (u >= 0) & (v >= 0) & (u < 1535) & (v < 1535)
    print("Registration", key, round(float(score(center, stretch)), 4))
    return u.clip(0, 1535), v.clip(0, 1535), weight


runpy.run_path(str(root / "scripts/project-animal.py"), init_globals={
    "key": key, "title": title, "reshape": reshape, "register": register,
    "atlas_size": 1536,
})

# Validate the actual exported file in a clean Blender scene before saving it.
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(output))
obj = bpy.context.object
assert len(bpy.context.scene.objects) == 1 and min(obj.dimensions) > .001
assert obj.data.uv_layers.active and len(obj.data.polygons) > 100
assert any(image.packed_file and image.size[0] == 1536 for image in bpy.data.images)
for area in bpy.context.screen.areas:
    if area.type == "VIEW_3D":
        space = area.spaces.active
        space.overlay.show_overlays = False
        space.shading.type = "SOLID"
        space.shading.color_type = "TEXTURE"
        space.region_3d.view_rotation = Euler((pi / 2, 0, 0)).to_quaternion()
        space.region_3d.view_distance = 1.7
        space.region_3d.view_perspective = "ORTHO"
bpy.context.preferences.filepaths.save_version = 0
bpy.ops.wm.save_as_mainfile(filepath=str(root / "art" / f"{key}.blend"), compress=True)
