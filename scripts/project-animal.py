"""Shared Blender mesh and texture pipeline. Run via a species build script."""
from pathlib import Path

import bpy
import numpy as np
from mathutils.bvhtree import BVHTree

root = Path(__file__).resolve().parents[1]
models = root / "src/models"
# Work in a separate scene so running from the text editor preserves existing objects.
scene = bpy.data.scenes.new(title)
bpy.context.window.scene = scene
bpy.ops.import_scene.gltf(filepath=str(models / f"{key}.glb"))
animal = bpy.context.object
animal.name = title
mesh = animal.data
if "reshape" in globals():
    reshape(mesh)
mesh.color_attributes.active_color = mesh.color_attributes[0]
bpy.ops.geometry.color_attribute_convert(domain="POINT", data_type="FLOAT_COLOR")
sub = animal.modifiers.new("Smooth silhouette", "SUBSURF")
sub.levels = 1
bpy.ops.object.modifier_apply(modifier=sub.name)
bpy.ops.object.shade_smooth()
mesh = animal.data
bpy.ops.object.mode_set(mode="EDIT")
bpy.ops.mesh.select_all(action="SELECT")
bpy.ops.uv.smart_project(angle_limit=1.15, island_margin=0.002, margin_method="FRACTION")
bpy.ops.object.mode_set(mode="OBJECT")


def array(items, prop, width, dtype=np.float32):
    values = np.empty(len(items) * width, dtype)
    items.foreach_get(prop, values)
    return values.reshape(-1, width)


# Project the source portrait onto visible surfaces only. Landmarks are calibrated
# to the old mesh in Blender coordinates and the original 1536px image.
p = array(mesh.vertices, "co", 3)
normals = array(mesh.vertices, "normal", 3)
colors = array(mesh.color_attributes[0].data, "color", 4)[:, :3]
# This trimesh asset stores sRGB byte values directly in COLOR_0.
colors = ((colors + .055) / 1.055) ** 2.4
tree = BVHTree.FromPolygons(p.tolist(), [f.vertices[:] for f in mesh.polygons])
visible = np.array([tree.ray_cast((x, -1, z), (0, 1, 0))[3] or 2 for x, y, z in p])
weight = np.clip((-normals[:, 1] - .06) * 2.6, 0, 1)
weight *= np.abs(visible - 1 - p[:, 1]) < .003
photo = bpy.data.images.load(str(root / f"public/assets/images/{key}.png"))
pixels = np.empty(1536 * 1536 * 4, np.float32)
photo.pixels.foreach_get(pixels)
pixels = pixels.reshape(1536, 1536, 4)[::-1]
# Convert photo samples to linear light before blending.
pixels[:, :, :3] = ((pixels[:, :, :3] + .055) / 1.055) ** 2.4
x = 960 * (p[:, 0] + .52)
y = 1000 - 960 * (p[:, 2] + .52)
if "register" in globals():
    u, v, weight = register(x, y, weight, pixels, colors)
else:
    u, v, weight = project(x, y, weight)
attributes = np.column_stack((colors, u, v, weight)).astype(np.float32)

# Rasterize UV triangles in batches. Padding prevents seams when mipmapped.
size = globals().get("atlas_size", 2048)
atlas = np.zeros((size, size, 4), np.float32)
loops = array(mesh.loop_triangles, "loops", 3, np.int32)
indices = array(mesh.loop_triangles, "vertices", 3, np.int32)
uv = array(mesh.uv_layers.active.data, "uv", 2)[loops] * size - .5
low = np.maximum(0, np.ceil(uv.min(axis=1)).astype(int))
extent = np.maximum(0, np.minimum(size, np.floor(uv.max(axis=1)).astype(int) + 1) - low)
counts = extent.prod(axis=1)
for start in range(0, len(uv), 8192):
    n = counts[start:start + 8192]
    tri = np.repeat(np.arange(start, start + len(n)), n)
    offset = np.arange(n.sum()) - np.repeat(n.cumsum() - n, n)
    w = extent[tri, 0]
    ij = low[tri] + np.column_stack((offset % w, offset // w))
    a, b, c = uv[tri].transpose(1, 0, 2)
    def cross(l, r):
        return l[:, 0] * r[:, 1] - l[:, 1] * r[:, 0]
    det = cross(b - a, c - a)
    det[det == 0] = np.nan
    t = cross(ij - a, c - a) / det
    s = cross(b - a, ij - a) / det
    bary = np.column_stack((1 - t - s, t, s))
    keep = bary.min(axis=1) >= 0
    data = np.einsum("ij,ijk->ik", bary[keep], attributes[indices[tri[keep]]])
    i, j = ij[keep].T
    sample = pixels[data[:, 4].astype(int), data[:, 3].astype(int)]
    mix = data[:, 5:] * sample[:, 3:]
    atlas[j, i, :3] = data[:, :3] * (1 - mix) + sample[:, :3] * mix
    atlas[j, i, 3] = 1
for _ in range(5):
    for axis in (0, 1):
        for delta in (-1, 1):
            neighbor = np.roll(atlas, delta, axis)
            fill = (atlas[:, :, 3] == 0) & (neighbor[:, :, 3] > 0)
            atlas[fill] = neighbor[fill]
atlas[:, :, 3] = 1
texture = bpy.data.images.new(title + " color", size, size, float_buffer=True)
texture.pixels.foreach_set(atlas.ravel())
texture.pack()
mesh.color_attributes.remove(mesh.color_attributes[0])
mat = bpy.data.materials.new(title + " material")
mat.use_nodes = True
nodes = mat.node_tree.nodes
base = next(n for n in nodes if n.type == "BSDF_PRINCIPLED")
base.inputs["Roughness"].default_value = .93
node = nodes.new("ShaderNodeTexImage")
node.image = texture
node.location.x = -560
mat.node_tree.links.new(node.outputs["Color"], base.inputs["Base Color"])
mesh.materials.clear()
mesh.materials.append(mat)
bpy.ops.export_scene.gltf(filepath=str(models / f"{key}-web.glb"),
                          use_active_scene=True, use_selection=True, export_image_format="JPEG",
                          export_jpeg_quality=94)
if not bpy.app.background:
    from mathutils import Euler
    from math import pi
    for area in bpy.context.screen.areas:
        if area.type == "VIEW_3D":
            space = area.spaces.active
            space.overlay.show_overlays = False
            space.shading.type = "SOLID"
            space.shading.color_type = "TEXTURE"
            space.region_3d.view_rotation = Euler((pi / 2, 0, 0)).to_quaternion()
            space.region_3d.view_distance = 1.7
            space.region_3d.view_perspective = "ORTHO"
