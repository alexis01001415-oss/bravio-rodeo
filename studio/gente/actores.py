"""Posa los tres avatares MIT de Rocketbox para el montaje de Bravío.
Se ejecuta en Blender 5.1 con --background --factory-startup desde la raíz.
"""

import json
import struct
from math import atan2, cos, pi, radians, sin
from pathlib import Path

import bpy
from mathutils import Matrix as M
from mathutils import Quaternion as Q
from mathutils import Vector as V

root = Path(__file__).resolve().parents[2]
work = root / "tmp" / "gente"
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.scene.render.image_settings.quality = 88
bpy.context.scene.render.image_settings.file_format = "JPEG"


def q(axis, angle):
    return Q(axis, radians(angle))


X, Y, Z = (1, 0, 0), (0, 1, 0), (0, 0, 1)


def rot(a, b, c):
    return q(Z, c) @ q(Y, b) @ q(X, a)


def update():
    bpy.context.view_layer.update()


def get(name):
    return rig.pose.bones["Bip01 " + name]


def pos(name):
    return rig.matrix_world @ get(name).head


def rotate(name, rotation):
    bone = get(name)
    basis = rig.matrix_world.to_quaternion() @ bone.matrix.to_quaternion()
    bone.rotation_mode = "QUATERNION"
    bone.rotation_quaternion = bone.rotation_quaternion @ basis.inverted() @ rotation @ basis
    update()


def aim(name, child, vector):
    rotate(name, (pos(child) - pos(name)).rotation_difference(V(vector)))


# Solución de dos segmentos. El vector pole indica hacia dónde sale el codo.
def ik(upper, lower, tip, target, pole):
    start = pos(upper)
    a, b = (pos(lower) - start).length, (pos(tip) - pos(lower)).length
    delta = V(target) - start
    axis = delta.normalized()
    d = min(delta.length, a + b - 0.0001)
    height = (a * a - b * b + d * d) / (2 * d)
    offset = max(0, a * a - height * height) ** 0.5
    elbow = axis * height + (V(pole) - axis * axis.dot(V(pole))).normalized() * offset
    aim(upper, lower, elbow)
    aim(lower, tip, V(target) - pos(lower))


def arm(side, target, pole, fingers, roll, curl=0):
    s = side + " "
    ik(s + "UpperArm", s + "Forearm", s + "Hand", target, pole)
    aim(s + "Hand", s + "Finger2", fingers)
    rotate(s + "Hand", q(V(fingers).normalized(), roll))
    if curl:
        normal = (pos(s + "Finger4") - pos(s + "Finger1")).normalized()
        if side == "L" and curl > 0.6:
            axis = V(fingers).normalized()
            right = V((0.968, 0.239, 0))
            target = (right - axis * axis.dot(right)).normalized()
            current = (normal - axis * axis.dot(normal)).normalized()
            rotate(s + "Hand", Q(axis, atan2(axis.dot(current.cross(target)), current.dot(target))))
            normal = -target
        for i in range(1, 5):
            digit = s + "Finger" + str(i)
            for j, amount in zip(["", "1", "2"], [48, 56, 34]):
                rotate(digit + j, q(normal, curl * amount * (-1 if side == "L" else 1)))


def stand():
    for s, d in [("L ", 1), ("R ", -1)]:
        aim(s + "Thigh", s + "Calf", (0.051 * d, -0.014, -0.411))
        aim(s + "Calf", s + "Foot", (0.035 * d, 0.015, -0.385))


# Posar en el eje local del FBX y convertir después al espacio del ruedo.
# El agarre se resuelve en ambas posturas con el mismo punto de la cuerda.
def rider(t):
    pelvis = pos("Pelvis")
    rotate("Spine", rot(16 - 9 * t, 2 + 7 * t, 3 + 4 * t))
    rotate("Spine1", rot(8 - 8 * t, 1 * t, -4))
    for s, d in [("L ", 1), ("R ", -1)]:
        aim(s + "Thigh", s + "Calf", (0.306 * d, -0.224, -0.102))
        aim(s + "Calf", s + "Foot", (0.022 * d, 0.157, -0.39))
        # Mantener las botas apuntando hacia el morro y los talones bajos.
        rotate(s + "Foot", rest[s + "Foot"] @ get(s + "Foot").matrix.to_quaternion().inverted())
        rotate(s + "Foot", rot(9, 0, d * 8))
    rotate("Head", rot(-21 + 9 * t, -7 * t, 17 + 2 * t))
    rotate("MJaw", rot(3 + 2 * t, 0, 0))
    for side in ["L", "R"]:
        get(side + "MouthCorner").location += (
            rig.matrix_world.to_quaternion() @ get(side + "MouthCorner").matrix.to_quaternion()
        ).inverted() @ V((0.24 if side == "L" else -0.24, 0.26, 0.48))
    update()
    leftw = V((-0.164, -0.043, 1.938)) - V(seat)
    arm(
        "L",
        pelvis + V((-leftw.y, leftw.x, leftw.z)),
        (0.85, 0.32, -0.43),
        (0.004, -0.076, -0.04),
        -51,
        0.92,
    )
    rotate("R Clavicle", rot(0, 18 + 7 * t, -5))
    arm(
        "R",
        pelvis + V((-0.486 + 0.158 * t, 0.397 - 0.286 * t, 0.94 + 0.214 * t)),
        (-0.62, 0.75, -0.26),
        (0.07 * t, 0.094 - 0.17 * t, 0.161),
        21,
        0.11,
    )


def handler(t):
    stand()
    rotate("Spine", rot(6, -3, 13))
    rotate("Spine1", rot(4, 0, 5))
    rotate("Head", rot(-14 + 5 * t, -2, 18 + 7 * t))
    arm("R", (-0.175, -0.356, 1.163), (-0.4, 0.8, -1), (-0.01, -0.091, 0.008), -16, 0.89)
    arm("L", (0.19, -0.4, 1.096), (0.59, 0.9, -1), (-0.016, -0.089, -0.024), 12, 0.11)


def audience(t):
    stand()
    rotate("Spine", rot(-5, 4 - 7 * t, 4))
    rotate("Head", rot(-8 + 2 * t, -4, 7))
    rotate("MJaw", rot(7 + 3 * t, 0, 0))
    for s, d in [("L", 1), ("R", -1)]:
        rotate(s + " Clavicle", rot(0, -d * (15 + 11 * t), -5))
        target = pos(s + " UpperArm") + V(
            (d * (0.357 - 0.24 * t), -0.176 + 0.143 * t, 0.29 + 0.226 * t - d * 0.046)
        )
        arm(s, target, (d, 0.44, -0.5), (d * 0.06, -0.035, 0.143), d * -27, 0.13)


def mat(name, color, rough=0.75, tex=None):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nodes = m.node_tree.nodes
    shader = nodes.get("Principled BSDF")
    shader.inputs["Base Color"].default_value = (*color, 1)
    shader.inputs["Roughness"].default_value = rough
    if tex:
        image = bpy.data.images.load(str(tex))
        n = nodes.new("ShaderNodeTexImage")
        isHair = "opacity" in tex.name
        size = 192 if isHair else (768 if "Jinete" in name else 512)
        image.scale(size, size)
        path = work / (name + (".png" if isHair else ".jpg"))
        image.filepath_raw = str(path)
        image.file_format = "PNG" if isHair else "JPEG"
        image.save()
        n.image = image
        m.node_tree.links.new(n.outputs["Color"], shader.inputs["Base Color"])
        if isHair:
            m.node_tree.links.new(n.outputs["Alpha"], shader.inputs["Alpha"])
            m.surface_render_method = "DITHERED"
            m.use_backface_culling = False
    return m


# Perfil de fieltro. Ala rebajada al frente, copa con hendiduras y banda bicolor.
def stetson(motion):
    cols = []
    faces = []
    slot = []

    def ring(profile, material, count=48):
        start = len(cols)
        for j, (rx, ry, z, bend, crease) in enumerate(profile):
            for i in range(count):
                a = i * 2 * pi / count
                x, y = cos(a) * rx, sin(a) * ry
                v = z + bend * (cos(a) ** 4 - 0.24 + 0.07 * sin(a)) * 0.057
                v -= crease * 0.03 * (0.5 + 0.5 * cos(2 * a)) ** 0.8
                cols.append(V((x, y, v)))
                if j:
                    k = start + j * count
                    l = k + (i + 1) % count
                    faces.append((k + i - count, l - count, l, k + i))
                    slot.append(material)

    ring(
        [
            (0.089, 0.104, -0.006, 0, 0),
            (0.128, 0.139, -0.007, 0.23, 0),
            (0.179, 0.177, -0.008, 0.81, 0),
            (0.191, 0.189, -0.002, 1, 0),
            (0.191, 0.189, 0.002, 1, 0),
            (0.183, 0.18, 0, 0.9, 0),
            (0.151, 0.155, 0, 0.45, 0),
            (0.103, 0.119, 0, 0, 0),
            (0.098, 0.114, 0.006, 0, 0),
            (0.092, 0.113, 0.038, 0, 0),
            (0.085, 0.104, 0.09, 0, 0.37),
            (0.075, 0.099, 0.113, 0, 0.62),
            (0.058, 0.089, 0.119, 0, 0.82),
            (0.037, 0.062, 0.094, 0, 0.41),
            (0.021, 0.04, 0.084, 0, 0.2),
            (0.00001, 0.00001, 0.082, 0, 0),
        ],
        0,
    )
    ring([(0.1, 0.116, 0.008, 0, 0), (0.096, 0.115, 0.034, 0, 0)], 1)
    ring([(0.098, 0.116, 0.028, 0, 0), (0.097, 0.116, 0.031, 0, 0)], 2)
    ring([(0.1915, 0.1895, -0.002, 1, 0), (0.1915, 0.1895, 0.002, 1, 0)], 1)
    return [motion @ v for v in cols], faces, slot


def coordinates(obj):
    dg = bpy.context.evaluated_depsgraph_get()
    e = obj.evaluated_get(dg)
    return [e.matrix_world @ v.co for v in e.data.vertices]


seat = (0.065, 0, 1.823)


for name, char, angle, pivot, pose in [
    ("Jinete", "Male_Adult_07", -90, (0, 0, 1.02), rider),
    ("Operador", "Male_Adult_08", 180, (2.973, -1.59, 0), handler),
    ("Publico", "Female_Adult_17", 103, (-3.03, -0.56, 0), audience),
]:
    src = work / char
    previous = set(bpy.context.scene.objects)
    bpy.ops.import_scene.fbx(filepath=str(src / (char + ".fbx")), use_anim=False)
    new = set(bpy.context.scene.objects) - previous
    rig = next(o for o in new if o.type == "ARMATURE")
    model = next(o for o in new if o.type == "MESH")
    rest = {b.name[6:]: b.matrix.to_quaternion() for b in rig.pose.bones}
    print("Actor", name, "Pies", min(v.z for v in coordinates(model)), "Ojos", pos("LEye"))
    base = V(seat) if name == "Jinete" else V(pivot)
    center = pos("Pelvis") if name == "Jinete" else V((0, 0, 0))
    turn = rot(0, 0, angle)

    def world(v, base=base, pivot=pivot, turn=turn, center=center):
        return base - V(pivot) + turn @ (v - center)

    materials = []
    for m in model.data.materials:
        label = m.name.split(".")[0].split("_")[-1]
        materials.append(
            mat(name + "_" + label, (1, 1, 1), 0.64, next(src.glob("*_" + label + "_color.tga")))
        )

    # Muestrear los dos gestos en la misma topología para interpolarlos en la web.
    shapes = []
    for t in [0, 1]:
        for b in rig.pose.bones:
            b.matrix_basis = M.Identity(4)
        update()
        pose(t)
        verts = [world(v) for v in coordinates(model)]
        if name != "Jinete":
            shift = min(v.z for v in verts)
            for v in verts:
                v.z -= shift
        else:
            print(
                "Posición del agarre",
                world(pos("L Finger2")) + V(pivot),
                "rodilla",
                world(pos("R Calf")) + V(pivot),
            )
        N = len(verts)
        if name != "Publico":
            headRot = (
                rig.matrix_world.to_quaternion()
                @ get("Head").matrix.to_quaternion()
                @ rest["Head"].inverted()
                @ rig.matrix_world.to_quaternion().inverted()
            )
            hat = (
                M.Translation(pos("Head") + headRot @ V((0, 0.007, 0.14)))
                @ (headRot @ rot(-7, 4, 0)).to_matrix().to_4x4()
            )
            brim, faces, slots = stetson(hat)
            verts += [world(v) for v in brim]
        shapes.append(verts)
    geom = bpy.data.meshes.new(name)
    facets = [tuple(p.vertices) for p in model.data.polygons]
    indices = [p.material_index for p in model.data.polygons]
    if name != "Publico":
        facets.extend(tuple(a + N for a in f) for f in faces)
        indices.extend(k + len(materials) for k in slots)
        materials.extend(
            [
                mat(
                    "Fieltro" + name,
                    (0.73, 0.536, 0.289) if name == "Jinete" else (0.046, 0.025, 0.017),
                ),
                mat(
                    "Cinto" + name, (0.117, 0.026, 0.006) if name == "Jinete" else (0.66, 0.04, 0.009)
                ),
                mat("Hilo" + name, (0.75, 0.45, 0.16)),
            ]
        )
    geom.from_pydata(shapes[0], [], facets)
    obj = bpy.data.objects.new(name, geom)
    bpy.context.collection.objects.link(obj)
    obj.location = V(pivot)
    for m in materials:
        geom.materials.append(m)
    for p, m in zip(geom.polygons, indices):
        p.material_index = m
        p.use_smooth = True
    uv = geom.uv_layers.new()
    for i, l in enumerate(model.data.uv_layers.active.data):
        uv.data[i].uv = l.uv
    geom.update()
    obj.shape_key_add(name="Base")
    key = obj.shape_key_add(name="Gesto")
    for v, co in zip(key.data, shapes[1]):
        v.co = co

    for o in new:
        bpy.data.objects.remove(o, do_unlink=True)
update()
path = work / "actores.glb"
bpy.ops.export_scene.gltf(
    filepath=str(path),
    export_format="GLB",
    export_yup=True,
    export_animations=False,
    export_morph=True,
    export_morph_normal=False,
    export_image_format="AUTO",
    export_jpeg_quality=86,
)
# Mantener la licencia completa dentro del binario y recortar el pelo por alfa.
raw = path.read_bytes()
header = json.loads(raw[20 : 20 + struct.unpack_from("<I", raw, 12)[0]])
rest = raw[20 + struct.unpack_from("<I", raw, 12)[0] :]
header["asset"]["copyright"] = (root / "studio/gente/LICENSE-ROCKETBOX.md").read_text()
for m in header["materials"]:
    if "opacity" in m["name"]:
        m.update(alphaMode="MASK", alphaCutoff=0.43, doubleSided=True)
payload = json.dumps(header, separators=(",", ":")).encode()
payload += b" " * ((-len(payload)) % 4)
dest = root / "public/3d/gente.glb"
dest.write_bytes(
    struct.pack("<4sIII4s", b"glTF", 2, 20 + len(payload) + len(rest), len(payload), b"JSON")
    + payload
    + rest
)
print("Exportado", dest, dest.stat().st_size)
