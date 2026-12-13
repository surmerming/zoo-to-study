"""Rig the freshly projected lion. Called by build-lion.py after texture export."""
from pathlib import Path
from math import pi, sin, cos, sqrt
import bpy
import numpy as np
from mathutils import Matrix, Vector

root = Path(__file__).resolve().parents[1]
output = root / "src/models/african-lion-web.glb"
assert bpy.app.background, "Run in a separate background Blender process"
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(output))
lion = bpy.context.object
assert not lion.find_armature(), "Run build-lion.py to regenerate the rest mesh first"
scene = bpy.context.scene
scene.render.fps = 30
V = Vector
T = Matrix.Translation
R = lambda angle, axis: Matrix.Rotation(angle, 4, axis)
forward = V((.73, -.684, 0)).normalized()
up = V((0, 0, 1))
side = up.cross(forward)
# Shoulder/hip, wrist/hock, gait phase.
legs = {
    "Fore.L": ((.136, -.178, .045), (.133, -.212, -.394), .68),
    "Fore.R": ((-.017, -.290, .045), (-.028, -.329, -.394), .18),
    "Hind.L": ((-.258, .126, .060), (-.288, .117, -.394), .50),
    "Hind.R": ((-.391, -.034, .060), (-.422, -.070, -.394), .00),
}
tail_path = list(map(V, [
    (-.351, .114, .111), (-.417, .158, .073), (-.456, .185, -.007),
    (-.472, .198, -.096), (-.482, .192, -.188), (-.509, .171, -.265),
    (-.562, .129, -.304), (-.627, .083, -.284), (-.674, .048, -.225),
]))
arm = bpy.data.armatures.new("Lion skeleton")
rig = bpy.data.objects.new("Lion", arm)
scene.collection.objects.link(rig)
bpy.context.view_layer.objects.active = rig
rig.select_set(True)
lion.select_set(False)
bpy.ops.object.mode_set(mode="EDIT")


def bone(name, head, tip, parent=None):
    b = arm.edit_bones.new(name)
    b.head, b.tail = head, tip
    if parent:
        b.parent = arm.edit_bones[parent]


bone("Root", (-.30,.04,.04), (-.14,-.06,.07))
bone("Chest", (-.14,-.06,.07), (.025,-.18,.13), "Root")
bone("Neck", (.025,-.18,.13), (.086,-.252,.251), "Chest")
bone("Head", (.086,-.252,.251), (0,-.438,.169), "Neck")
joints = {}
for name, (hip, ankle, phase) in legs.items():
    hip, ankle = V(hip), V(ankle)
    pole = forward if name.startswith("Hind") else -forward
    knee = hip.lerp(ankle, .52) + .085 * pole
    joints[name] = hip, knee, ankle, pole
    bone("Upper."+name, hip, knee, "Root")
    bone("Lower."+name, knee, ankle, "Upper."+name)
    bone("Paw."+name, ankle, ankle + .065*forward - .06*up, "Lower."+name)
for i, (a,b) in enumerate(zip(tail_path,tail_path[1:])):
    bone(f"Tail{i}", a, b, f"Tail{i-1}" if i else "Root")
bpy.ops.object.mode_set(mode="OBJECT")
arm.display_type = "OCTAHEDRAL"


def bind(obj, weights):
    obj.parent = rig
    mod = obj.modifiers.new("Lion skin", "ARMATURE")
    mod.object = rig
    # Limit to four influences for mobile glTF skinning.
    names = list(weights)
    w = np.array(list(weights.values())).T.copy()
    w[np.arange(len(w))[:,None], np.argsort(w,axis=1)[:,:-4]] = 0
    w /= w.sum(axis=1,keepdims=True)
    for name, values in zip(names, w.T):
        group = obj.vertex_groups.new(name=name)
        for i in np.flatnonzero(values > 0):
            group.add([int(i)], float(values[i]), "REPLACE")


def ramp(a,b,x):
    t = np.clip((x-a)/(b-a),0,1)
    return t*t*(3-2*t)


mesh = lion.data
p = np.empty((len(mesh.vertices),3), np.float32)
mesh.vertices.foreach_get("co", p.ravel())
x,y,z = p.T
# The reconstruction attached the projected tuft to the mane. Tuck that
# protrusion inside the chest, preserving the original UVs and closed surface.
mask = ramp(.213,.279,x) * ramp(-.059,-.119,z)
p[:] += mask[:,None] * (np.array([.16,-.185,-.070]) - p) * .995
# Split the paws by the gaps between them. In the oblique standing pose
# the front paws overlap in depth but are separated on the X axis.
front = ramp(-.155,-.105,x)
left = front*ramp(.034,.070,x) + (1-front)*ramp(-.065,.015,y)
# Broaden the transition only where the limbs join the torso.
shoulders = ramp(-.185,-.045,z)
left = left*(1-shoulders) + shoulders*(front*ramp(-.30,-.19,y) + (1-front)*ramp(-.06,.10,y))
weights = {}
body = np.ones(len(p))
for name, (_, _, _) in legs.items():
    fore = name.startswith("Fore")
    area = (front if fore else 1-front) * (left if name.endswith("L") else 1-left)
    # Blend out sole correction above the hock.
    sole = z[(area > .99) & (z < -.39)].min()
    z += (-.47 - sole) * area * ramp(-.22,-.389,z)
    influence = area * ramp(.075 if not fore else -.008,-.172,z)
    paw = ramp(-.343,-.410,z)
    lower = ramp(-.115,-.265,z)
    weights["Paw."+name] = influence * paw
    weights["Lower."+name] = influence * (lower-paw)
    weights["Upper."+name] = influence * (1-lower)
    body -= influence
mesh.vertices.foreach_set("co",p.ravel())
mesh.update()
neck = ramp(.015,.235,z) * ramp(-.125,.15,x-y)
head = neck * ramp(.13,.255,z - .36*(y+.27))
chest = ramp(-.29,.18,x-y)
weights.update(Head=head*body, Neck=(neck-head)*body,
               Chest=(1-neck)*body*chest, Root=(1-neck)*body*(1-chest))
bind(lion, weights)

# Smooth tapered tail with a dark brush at the tip.
verts, faces, params = [], [], []
ring = 16
radii = [.034,.025,.019,.016,.014,.013,.014,.033,.002]
for j in range(65):
    t = j / 8
    i = min(int(t),7)
    f = t-i
    a,b,c,d = [tail_path[max(0,min(8,k))] for k in range(i-1,i+3)]
    center = b.lerp(c, f*f*(3-2*f)) + .5*f*(1-f)*((1-f)*(c-a)-f*(d-b))
    axis = ((c-a).lerp(d-b,f)).normalized()
    normal = axis.cross(V((0,1,0))).normalized()
    radius = radii[i]+(radii[i+1]-radii[i])*(f*f*(3-2*f))
    for k in range(ring):
        angle = 2*pi*k/ring
        verts.append(center+radius*(cos(angle)*normal+sin(angle)*axis.cross(normal)))
        params.append(t)
        if j:
            m = j*ring+k
            n = j*ring+(k+1)%ring
            faces.append((m-ring,n-ring,n,m))
faces.extend([tuple(reversed(range(ring))),tuple(range(len(verts)-ring,len(verts)))])
tail_mesh = bpy.data.meshes.new("Tail")
tail_mesh.from_pydata(verts,[],faces)
tail = bpy.data.objects.new("Tail",tail_mesh)
scene.collection.objects.link(tail)
for face in tail_mesh.polygons:
    face.use_smooth = True
attr = tail_mesh.color_attributes.new("Fur","FLOAT_COLOR","POINT")
params = np.array(params)
for v, dark in zip(attr.data, ramp(5.65,6.95,params)):
    v.color = (*((1-dark)*np.array([.31,.133,.049])+dark*np.array([.043,.015,.009])),1)
mat = bpy.data.materials.new("Tail fur")
mat.use_nodes = True
color = mat.node_tree.nodes.new("ShaderNodeVertexColor")
color.layer_name = "Fur"
shader = next(n for n in mat.node_tree.nodes if n.type=="BSDF_PRINCIPLED")
shader.inputs["Roughness"].default_value = .93
mat.node_tree.links.new(color.outputs["Color"],shader.inputs["Base Color"])
tail_mesh.materials.append(mat)
bind(tail, {f"Tail{i}":np.maximum(0,1-abs(np.clip(params-.5,0,7)-i)) for i in range(8)})

rest = {b.name:b.matrix_local.copy() for b in arm.bones}
rig.animation_data_create()


def pivot(name, rot):
    origin = rest[name].translation
    return T(origin) @ rot @ T(-origin)


def segment(a,b,c,d):
    return T(c) @ (b-a).rotation_difference(d-c).to_matrix().to_4x4() @ T(-a)


def animate(action, frames):
    clip = bpy.data.actions.new(action)
    clip.use_fake_user = True
    rig.animation_data.action = clip
    walk = action == "Walk"
    for frame in range(frames+1):
        phi = 2*pi*frame/frames
        bob = .008*sin(2*phi) if walk else 0
        shift = bob*up + (.012*sin(phi)*side if walk else V())
        pose = {"Root":T(shift)}
        breath = .013*sin(phi*(1 if walk else 2))
        pose["Chest"] = pose["Root"] @ pivot("Chest",R(-breath,side) @ Matrix.Diagonal((1+breath,1+breath,1+breath,1)))
        turn = .055*sin(phi) if walk else .32*sin(phi)+.09*sin(2*phi)
        nod = .057*sin(2*phi+.5) if walk else .095*sin(2*phi)+.045*sin(3*phi)
        for name,parent,ratio in [("Neck","Chest",.44),("Head","Neck",.56)]:
            pose[name] = pose[parent] @ pivot(name,R(turn*ratio,"Z") @ R(nod*ratio,side))
        for i in range(8):
            parent = f"Tail{i-1}" if i else "Root"
            wave = (phi if walk else 2*phi)-.44*i
            pose[f"Tail{i}"] = pose[parent] @ pivot(f"Tail{i}",R(.105*sin(wave),"Z") @ R(.070*cos(wave),"Y"))
        for name,(hip,knee,ankle,pole) in joints.items():
            # Four-beat gait: constant-speed stance and a smooth airborne return.
            phase = (frame/frames - legs[name][2]) % 1
            u = max(0,(phase-.6)/.4)
            stride = .078*(1-2*phase/.6) if phase < .6 else -.078*cos(pi*u)
            lift = .058*sin(pi*u)**2
            target = ankle + (stride*forward + lift*up if walk else V())
            h = hip + shift
            axis = (target-h).normalized()
            length = (target-h).length
            l1, l2 = (knee-hip).length, (ankle-knee).length
            reach = (l1*l1-l2*l2+length*length)/(2*length)
            bend = (pole-axis*pole.dot(axis)).normalized()
            k = h+axis*reach+bend*sqrt(max(0,l1*l1-reach*reach))
            pose["Upper."+name] = segment(hip,knee,h,k)
            pose["Lower."+name] = segment(knee,ankle,k,target)
            pose["Paw."+name] = T(target-ankle) @ pivot("Paw."+name,R(.24*sin(2*pi*u)*sin(pi*u) if walk else 0,side))
        for b in rig.pose.bones:
            m = pose[b.name]
            if b.parent:
                m = pose[b.parent.name].inverted() @ m
            b.matrix_basis = rest[b.name].inverted() @ m @ rest[b.name]
            for channel in ("location","rotation_quaternion","scale"):
                b.keyframe_insert(data_path=channel,frame=frame)
    return clip


walk = animate("Walk",42)
idle = animate("Idle",180)
scene.frame_start, scene.frame_end = 0,180
scene.frame_set(0)
for area in bpy.context.screen.areas:
    if area.type=="VIEW_3D":
        space = area.spaces.active
        space.overlay.show_overlays = False
        space.shading.type = "MATERIAL"
        space.region_3d.view_rotation = R(pi/2,"X").to_quaternion()
        space.region_3d.view_distance = 1.85
        space.region_3d.view_perspective = "ORTHO"
bpy.context.preferences.filepaths.save_version = 0
bpy.ops.wm.save_as_mainfile(filepath=str(root/"art/african-lion.blend"),compress=True)
bpy.ops.export_scene.gltf(filepath=str(output), export_animation_mode="ACTIONS",
                          export_skins=True, export_animations=True, export_frame_range=False,
                          export_image_format="AUTO")
