"""
Builds the light-map room in Blender, bakes its lighting with Cycles, and exports two files. `room.glb` holds the
room with two UV sets; the second is the bake's unwrap. `room-light.png` holds the baked light: linear, 8 bits, 512
pixels square. Baked light is soft, so more texels would only add file size.

The room is in the theme kit's look: a cutaway corner on a white plinth, the stage's lavender checks on the floor, and
the kit's clay shapes in its clay colours, at the sizes and colours in `examples/shared/theme/shapes.ts` and
`palette.ts`.

Run from the repo root, with Blender 5.1 or later on a Mac:

    /Applications/Blender.app/Contents/MacOS/Blender --background --factory-startup \
        --python examples/assets/lightmap-room/bake.py

While changing the room, put `PREVIEW=<file>.png` before the command: it renders the example's opening view in seconds
instead of baking.

The bake is Cycles' Diffuse pass with Direct and Indirect on and Color off: the light a white surface reflects at each
texel. In full sun that passes 1, which a PNG can't hold, so every light bakes at half strength, and a Material3D light
map at intensity 2 pi shows the room as Cycles renders it.
"""

import math
import os

import bmesh
import bpy
import numpy as np
from mathutils import Vector

OUT_DIR = os.path.dirname(os.path.abspath(__file__))
PREVIEW = os.environ.get("PREVIEW")
LIGHT_SIZE = 512
SAMPLES = int(os.environ.get("BAKE_SAMPLES", 4096))
# Blender bakes each object on its own and fills its margin knowing only its own faces, so islands sit further apart
# than twice the margin, or one object's margin paints over its neighbour.
BAKE_MARGIN = 4
ISLAND_GAP = 12 / LIGHT_SIZE
# Every light bakes at 1 / HEADROOM of its strength, and the example's intensity of HEADROOM * pi puts it back.
HEADROOM = 2

# palette.ts: the clay colours, and the light theme's floor with its darker check as a share of it
CLAY = {"pink": 0xE91E63, "purple": 0x8B5CF6, "lilac": 0xB79CF9, "sky": 0x38BDF8, "orange": 0xF2A65A, "white": 0xFFFFFF}
FLOOR = 0xE4E0EC
CHECK = 0.91

ROOM = {"width": 6.0, "depth": 5.0, "height": 2.6, "wall": 0.24, "plinth": 0.3, "rim": 0.2}
# The kit's shapes are about a unit across; the room's are a little larger, so they hold the frame.
TOY_SCALE = 1.2
# The way the sunlight travels: in from the front left, low enough to pour through the window onto the floor.
SUN_DIRECTION = Vector((2.6, 0.4, -1.5))


def linear(hex_colour):
    def channel(c):
        c /= 255
        return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4

    return (channel(hex_colour >> 16 & 255), channel(hex_colour >> 8 & 255), channel(hex_colour & 255), 1.0)


def srgb(value):
    return 12.92 * value if value <= 0.0031308 else 1.055 * value ** (1 / 2.4) - 0.055


def material(name, colour, texture=None):
    mat = bpy.data.materials.get(name)
    if mat:
        return mat
    mat = bpy.data.materials.new(name)
    bsdf = mat.node_tree.nodes["Principled BSDF"]
    bsdf.inputs["Base Color"].default_value = linear(colour)
    bsdf.inputs["Roughness"].default_value = 1.0
    if texture:
        node = mat.node_tree.nodes.new("ShaderNodeTexImage")
        node.image = texture
        node.interpolation = "Closest"
        uv = mat.node_tree.nodes.new("ShaderNodeUVMap")
        uv.uv_map = "UVMap"
        mat.node_tree.links.new(uv.outputs["UV"], node.inputs["Vector"])
        mat.node_tree.links.new(node.outputs["Color"], bsdf.inputs["Base Color"])
    return mat


def checks():
    """The stage's floor colours, two checks a side; the floor repeats it every two metres, so a check is a metre"""
    floor = linear(FLOOR)[:3]
    # The stage paints its darker check grey and tints it with the floor colour, so the two multiply in linear light.
    grey = linear(round(CHECK * 255) * 0x010101)[0]
    light = [srgb(c) for c in floor] + [1]
    dark = [srgb(c * grey) for c in floor] + [1]
    image = bpy.data.images.new("checks", 2, 2)
    image.pixels.foreach_set(np.array([dark, light, light, dark], dtype=np.float32).ravel())
    image.filepath_raw = os.path.join(bpy.app.tempdir, "checks.png")
    image.file_format = "PNG"
    image.save()
    image.pack()
    return image


def mesh_object(name, bm):
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    return obj


def shade(obj, mat):
    obj.data.materials.clear()
    obj.data.materials.append(mat)
    obj.data.shade_smooth()
    # A rolled edge turns at most 30 degrees a step, so it shades smooth and flat faces stay flat.
    obj.data.set_sharp_from_angle(angle=math.radians(35))


def box(size, centre=(0, 0, 0)):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=size, verts=bm.verts)
    bmesh.ops.translate(bm, vec=centre, verts=bm.verts)
    return bm


def roll(bm, radius, segments, edges=None):
    """Rounds the given edges, or every edge, to a quarter circle of the radius"""
    geom = edges if edges is not None else bm.verts[:] + bm.edges[:]
    bmesh.ops.bevel(bm, geom=geom, offset=radius, segments=segments, profile=0.5, affect="EDGES", clamp_overlap=True)
    return bm


def polyhedron(vertices, faces):
    bm = bmesh.new()
    verts = [bm.verts.new(v) for v in vertices]
    for face in faces:
        bm.faces.new([verts[i] for i in face])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return bm


def apply_modifier(obj, modifier):
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.modifier_apply(modifier=modifier.name)


def apply_boolean(target, cutter, operation):
    modifier = target.modifiers.new(operation.lower(), "BOOLEAN")
    modifier.object = cutter
    modifier.operation = operation
    modifier.solver = "EXACT"
    apply_modifier(target, modifier)
    bpy.data.objects.remove(cutter)


def plinth():
    """A white slab under the floor and the walls, with a rim; the checks cover its top inside the room"""
    w, d, t, p, r = (ROOM[key] for key in ("width", "depth", "wall", "plinth", "rim"))
    bm = roll(box((w + t + 2 * r, d + t + 2 * r, p), (-t / 2, t / 2, -p / 2)), 0.1, 3)
    # The camera stays above the floor, so the bottom never shows and takes no share of the light map.
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.normal.z < -0.999], context="FACES")
    # Cut along the room's open sides, so the checks stop where the rim starts.
    for point, normal in (((w / 2, 0, 0), (1, 0, 0)), ((0, -d / 2, 0), (0, 1, 0))):
        bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=point, plane_no=normal)
    obj = mesh_object("floor", bm)
    shade(obj, material("floor", 0xFFFFFF, checks()))
    obj.data.materials.append(material("plinth", CLAY["white"]))
    uv = obj.data.uv_layers.new(name="UVMap")
    for face in obj.data.polygons:
        inside = face.normal.z > 0.999 and face.center.x < w / 2 and face.center.y > -d / 2
        face.material_index = 0 if inside else 1
        for i in face.loop_indices:
            co = obj.data.vertices[obj.data.loops[i].vertex_index].co
            # A check edge runs along the back wall.
            uv.data[i].uv = (co.x / 2, (co.y - d / 2) / 2)


def walls():
    """The back and left walls as one L with a window, rolled once joined, so the inside corner rolls too"""
    w, d, h, t = (ROOM[key] for key in ("width", "depth", "height", "wall"))
    # Built from below the floor and cut off at it, so only the edges that show are rolled.
    sink = 0.2
    obj = mesh_object("walls", box((w + t, t, h + sink), (-t / 2, d / 2 + t / 2, (h - sink) / 2)))
    left = box((t, d + t, h + sink), (-w / 2 - t / 2, t / 2, (h - sink) / 2))
    apply_boolean(obj, mesh_object("left wall", left), "UNION")
    hole = window((t * 4, 1.7, 1.25), (-w / 2 - t / 2, -0.4, 1.4), 0.3)
    apply_boolean(obj, mesh_object("window", hole), "DIFFERENCE")
    rolled = obj.modifiers.new("roll", "BEVEL")
    rolled.width = 0.07
    rolled.segments = 4
    rolled.limit_method = "ANGLE"
    rolled.angle_limit = math.radians(40)
    apply_modifier(obj, rolled)

    bm = bmesh.new()
    bm.from_mesh(obj.data)
    bmesh.ops.bisect_plane(
        bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 0, 0), plane_no=(0, 0, -1), clear_outer=True
    )
    # The back wall's outside faces away from every view the example allows, so it goes too.
    outside = [f for f in bm.faces if f.normal.y > 0.999 and f.calc_center_median().y > d / 2 + t - 0.01]
    bmesh.ops.delete(bm, geom=outside, context="FACES")
    bm.to_mesh(obj.data)
    bm.free()
    shade(obj, material("walls", CLAY["white"]))


def window(size, centre, radius):
    """A box with its four edges along x rolled, so the hole it cuts has round corners"""
    bm = box(size, centre)
    along_x = [e for e in bm.edges if abs(e.verts[0].co.x - e.verts[1].co.x) > size[0] / 2]
    return roll(bm, radius, 8, along_x)


def toy(name, obj, colour, location, lift, turn=0.0):
    """Scales a clay shape by TOY_SCALE, turns it about z and stands it at the location, its centre `lift` up"""
    obj.name = obj.data.name = name
    obj.scale = (TOY_SCALE,) * 3
    obj.rotation_euler = (0, 0, math.radians(turn))
    obj.location = (location[0], location[1], location[2] + lift * TOY_SCALE)
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    shade(obj, material(colour, CLAY[colour]))


def toys():
    """The kit's clay shapes (shapes.ts), with Blender's z up where the kit's y is"""
    cube = mesh_object("cube", roll(box((0.8, 0.8, 0.8)), 0.15, 3))
    toy("cube", cube, "purple", (2.0, 1.6, 0), 0.4, turn=18)

    circumradius = 0.58
    base = circumradius * math.sqrt(8) / 3
    angles = [math.pi / 2 + k * 2 * math.pi / 3 for k in range(3)]
    corners = [(base * math.cos(a), base * math.sin(a), -circumradius / 3) for a in angles]
    faces = [(0, 1, 2), (0, 2, 3), (0, 3, 1), (1, 3, 2)]
    pyramid = mesh_object("pyramid", roll(polyhedron([(0, 0, circumradius), *corners], faces), 0.07, 5))
    toy("pyramid", pyramid, "orange", (2.0, 1.6, 0.8 * TOY_SCALE), circumradius / 3, turn=10)

    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=32, v_segments=16, radius=0.45)
    toy("sphere", mesh_object("sphere", bm), "pink", (-0.3, 0.7, 0), 0.45)

    bpy.ops.mesh.primitive_torus_add(major_radius=0.325, minor_radius=0.155, major_segments=32, minor_segments=16)
    toy("torus", bpy.context.object, "sky", (1.4, -1.0, 0), 0.155)

    r = 0.56
    vertices = [(r, 0, 0), (-r, 0, 0), (0, r, 0), (0, -r, 0), (0, 0, r), (0, 0, -r)]
    faces = [(0, 2, 4), (0, 4, 3), (0, 3, 5), (0, 5, 2), (1, 4, 2), (1, 3, 4), (1, 5, 3), (1, 2, 5)]
    bm = roll(polyhedron(vertices, faces), 0.1, 5)
    # It rests on a face, not a point: the face (0, 3, 5)'s normal turns straight down.
    down = Vector((1, -1, -1)).normalized().rotation_difference(Vector((0, 0, -1)))
    bmesh.ops.rotate(bm, cent=(0, 0, 0), matrix=down.to_matrix(), verts=bm.verts)
    toy("octahedron", mesh_object("octahedron", bm), "lilac", (-2.1, 1.6, 0), r / math.sqrt(3), turn=25)


def light():
    world = bpy.data.worlds.new("sky")
    bpy.context.scene.world = world
    background = world.node_tree.nodes["Background"]
    background.inputs["Color"].default_value = (0.78, 0.8, 1.0, 1.0)
    background.inputs["Strength"].default_value = 0.75 / HEADROOM

    bpy.ops.object.light_add(type="SUN")
    sun = bpy.context.object
    sun.data.energy = 3.0 / HEADROOM
    sun.data.color = (1.0, 0.93, 0.82)
    sun.data.angle = math.radians(2.0)
    # A sun shines down its own -z, so its +z points back at the sun.
    sun.rotation_euler = (-SUN_DIRECTION).to_track_quat("Z", "Y").to_euler()


def unwrap_light_uvs(meshes):
    for obj in meshes:
        # The unwrap goes second, as TEXCOORD_1, so a mesh with no UV map of its own gets an empty first one, which
        # splits no vertices.
        if not obj.data.uv_layers:
            obj.data.uv_layers.new(name="UVMap", do_init=False)
        obj.data.uv_layers.new(name="Lightmap")
        obj.data.uv_layers.active = obj.data.uv_layers["Lightmap"]

    bpy.ops.object.select_all(action="DESELECT")
    for obj in meshes:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = meshes[0]
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=ISLAND_GAP, area_weight=1.0)
    bpy.ops.uv.select_all(action="SELECT")
    bpy.ops.uv.average_islands_scale()
    bpy.ops.uv.pack_islands(rotate=True, margin_method="FRACTION", margin=ISLAND_GAP)
    bpy.ops.object.mode_set(mode="OBJECT")


def use_gpu():
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    prefs = bpy.context.preferences.addons["cycles"].preferences
    prefs.compute_device_type = "METAL"
    prefs.get_devices()
    for device in prefs.devices:
        device.use = True
    scene.cycles.device = "GPU"


def bake(meshes):
    bpy.context.scene.cycles.samples = SAMPLES
    # Adaptive sampling stops a texel once it looks settled, which leaves a white wall mottled; take every sample.
    bpy.context.scene.cycles.use_adaptive_sampling = False
    materials = {slot.material for obj in meshes for slot in obj.material_slots}

    target = bpy.data.images.new("light", LIGHT_SIZE, LIGHT_SIZE, float_buffer=True, alpha=False)
    target.colorspace_settings.name = "Non-Color"
    for mat in materials:
        node = mat.node_tree.nodes.new("ShaderNodeTexImage")
        node.image = target
        node.name = "bake target"
        mat.node_tree.nodes.active = node

    bpy.ops.object.select_all(action="DESELECT")
    for obj in meshes:
        obj.select_set(True)
    bpy.ops.object.bake(type="DIFFUSE", pass_filter={"DIRECT", "INDIRECT"}, uv_layer="Lightmap", margin=BAKE_MARGIN)

    for mat in materials:
        mat.node_tree.nodes.remove(mat.node_tree.nodes["bake target"])
    return target


def save_light(target):
    pixels = np.empty(LIGHT_SIZE * LIGHT_SIZE * 4, dtype=np.float32)
    target.pixels.foreach_get(pixels)
    rgb = pixels.reshape(-1, 4)[:, :3]
    print(f"baked light: max {rgb.max():.3f}, 99.5th percentile {np.percentile(rgb, 99.5):.3f}")

    out = pixels.reshape(-1, 4).copy()
    out[:, :3] = np.clip(rgb, 0, 1)
    out[:, 3] = 1

    image = bpy.data.images.new("room-light", LIGHT_SIZE, LIGHT_SIZE, alpha=False)
    image.colorspace_settings.name = "Non-Color"
    image.pixels.foreach_set(out.ravel())
    settings = bpy.context.scene.render.image_settings
    settings.file_format = "PNG"
    settings.color_mode = "RGB"
    settings.compression = 100
    image.save_render(os.path.join(OUT_DIR, "room-light.png"))


def export(meshes):
    bpy.ops.object.select_all(action="DESELECT")
    for obj in meshes:
        obj.select_set(True)
    bpy.ops.export_scene.gltf(
        filepath=os.path.join(OUT_DIR, "room.glb"),
        export_format="GLB",
        use_selection=True,
        export_texcoords=True,
        export_normals=True,
        export_lights=False,
        export_cameras=False,
        export_yup=True,
    )


def preview(path):
    """Renders the example's opening view at full light, as the light map at intensity 2 pi shows it"""
    scene = bpy.context.scene
    scene.cycles.samples = 96
    scene.render.resolution_x, scene.render.resolution_y = 1280, 720
    scene.render.film_transparent = True
    scene.view_settings.view_transform = "Standard"
    scene.view_settings.exposure = math.log2(HEADROOM)
    camera = bpy.data.objects.new("view", bpy.data.cameras.new("view"))
    camera.data.sensor_fit = "VERTICAL"
    camera.data.angle_y = math.radians(40)
    # The example's camera, at (0, 3.8, 8.8) looking at (0, 0.7, 0) with y up
    camera.location = (0, -8.8, 3.8)
    camera.rotation_euler = (Vector((0, 0, 0.7)) - camera.location).to_track_quat("-Z", "Y").to_euler()
    bpy.context.collection.objects.link(camera)
    scene.camera = camera
    scene.render.filepath = path
    bpy.ops.render.render(write_still=True)


bpy.ops.wm.read_factory_settings(use_empty=True)
plinth()
walls()
toys()
light()
use_gpu()
meshes = [obj for obj in bpy.data.objects if obj.type == "MESH"]
if PREVIEW:
    preview(os.path.abspath(PREVIEW))
else:
    unwrap_light_uvs(meshes)
    save_light(bake(meshes))
    export(meshes)
