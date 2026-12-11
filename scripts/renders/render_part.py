"""
Single-part stills from the wearable's raw CAD (assets-src/trinkets/raw/imu.glb, one node per part) - Blender
Cycles, headless, transparent background. Used for the part images in the IMU page's board section (§2).
Run:  blender -b --factory-startup -P scripts/renders/render_part.py -- <in.glb> <node name> <out.png> [view x,y,z]
The node's subtree is kept, everything else deleted; the camera frames it from `view` (default 3/4 from above).
Materials keep the STEP colours with roughness/metal set by colour (gold and nickel read as metal).
"""
import math
import sys

import bpy
import mathutils

argv = sys.argv[sys.argv.index("--") + 1:]
glb, target, out = argv[0], argv[1], argv[2]
view = mathutils.Vector([float(v) for v in (argv[3] if len(argv) > 3 else "-0.9,-1,0.9").split(",")]).normalized()
size = int(argv[4]) if len(argv) > 4 else 900

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=glb)
scene = bpy.context.scene
root = next(o for o in scene.objects if o.name.startswith(target))
keep = {root} | set(root.children_recursive)
for o in list(scene.objects):
    if o not in keep:
        bpy.data.objects.remove(o, do_unlink=True)
meshes = [o for o in keep if o.type == "MESH"]
# The CAD's board normal is -Y (top side at -Y): turn it to +Z so parts lie flat with the camera's up = world Z.
pivot = bpy.data.objects.new("pivot", None)
scene.collection.objects.link(pivot)
bpy.context.view_layer.update()
for o in keep:
    if o.parent is None:
        mw = o.matrix_world.copy()
        o.parent = pivot
        o.matrix_world = mw
pivot.rotation_euler = (math.radians(-90), 0, 0)
bpy.context.view_layer.update()

# Materials: STEP colours, finish by colour.
for o in meshes:
    for slot in o.material_slots:
        m = slot.material
        if not m or not m.use_nodes:
            continue
        bsdf = next((n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED"), None)
        if not bsdf:
            continue
        r, g, b, _ = bsdf.inputs["Base Color"].default_value
        if r > 0.6 and g > 0.4 and b < 0.5 * r:  # gold pads / pins
            bsdf.inputs["Metallic"].default_value, bsdf.inputs["Roughness"].default_value = 1, 0.25
        elif abs(r - g) < 0.03 and abs(g - b) < 0.03 and 0.3 < r < 0.6:  # shield, shells: nickel
            bsdf.inputs["Base Color"].default_value = (0.62, 0.62, 0.6, 1)
            bsdf.inputs["Metallic"].default_value, bsdf.inputs["Roughness"].default_value = 1, 0.32
        elif r < 0.1 and g < 0.1 and b < 0.1:  # black plastic / mould compound
            bsdf.inputs["Metallic"].default_value, bsdf.inputs["Roughness"].default_value = 0, 0.45
        else:
            bsdf.inputs["Roughness"].default_value = 0.5

pts = [o.matrix_world @ mathutils.Vector(c) for o in meshes for c in o.bound_box]
lo = mathutils.Vector([min(p[i] for p in pts) for i in range(3)])
hi = mathutils.Vector([max(p[i] for p in pts) for i in range(3)])
centre, radius = (lo + hi) / 2, (hi - lo).length / 2
print("[render] dims", tuple(round(v, 5) for v in (hi - lo)), flush=True)

# Camera: long lens, framed on the bounding sphere.
cam_data = bpy.data.cameras.new("cam")
cam_data.lens = 100
cam = bpy.data.objects.new("cam", cam_data)
scene.collection.objects.link(cam)
fov = 2 * math.atan(cam_data.sensor_width / (2 * cam_data.lens))
dist = radius * 1.08 / math.sin(fov / 2)
cam.location = centre + view * dist
cam.rotation_euler = (centre - cam.location).to_track_quat("-Z", "Y").to_euler()
cam_data.clip_start, cam_data.clip_end = dist / 100, dist * 10
scene.camera = cam


def area(name, loc, power, sz):
    d = bpy.data.lights.new(name, "AREA")
    d.energy, d.size = power * (radius * 20) ** 2, sz * radius
    o = bpy.data.objects.new(name, d)
    scene.collection.objects.link(o)
    o.location = centre + mathutils.Vector(loc) * radius * 6
    o.rotation_euler = (centre - o.location).to_track_quat("-Z", "Y").to_euler()


area("key", (-1.2, -0.8, 1.4), 0.9, 4)
area("fill", (1.3, -1.0, 0.5), 0.3, 6)
area("rim", (0.4, 1.4, 1.0), 0.7, 3)

world = bpy.data.worlds.new("w")
world.use_nodes = True
world.node_tree.nodes["Background"].inputs[0].default_value = (0.8, 0.78, 0.75, 1)
world.node_tree.nodes["Background"].inputs[1].default_value = 0.35
scene.world = world

scene.render.engine = "CYCLES"
scene.cycles.samples = 160
scene.cycles.use_denoising = True
scene.render.film_transparent = True
scene.render.resolution_x = scene.render.resolution_y = size
scene.view_settings.view_transform = "AgX"
scene.render.image_settings.file_format = "PNG"
scene.render.image_settings.color_mode = "RGBA"
scene.render.filepath = out
bpy.ops.render.render(write_still=True)
print("[render]", target, "->", out, flush=True)
