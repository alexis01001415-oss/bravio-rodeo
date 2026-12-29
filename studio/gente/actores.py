"""Posa los siete avatares MIT de Rocketbox para el montaje de Bravío.
Se ejecuta en Blender 5.1 con --background --factory-startup desde la raíz.
"""

import json
import struct
import sys
from math import atan2, cos, pi, radians, sin
from pathlib import Path

import bpy
from mathutils import Matrix as M
from mathutils import Quaternion as Q
from mathutils import Vector as V

root = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(Path(__file__).resolve().parent))
from esqueleto import animate, snapshot
from monta import END, FILM_FRAMES, START, WEB_FRAMES, motor, reaction

film = "--cine" in sys.argv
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
    return rig.pose.bones[prefix + name]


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
        if side == "L" and (name == "Jinete" or curl > 0.6):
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


def rider(m):
    # El centro usado por world() es siempre el de reposo. El desplazamiento
    # del jinete no arrastra el punto de contacto sobre la cuerda.
    pelvis = get("Pelvis")
    mat = pelvis.matrix.copy()
    mat.translation += rig.matrix_world.inverted().to_3x3() @ V((m.hips, m.slide, m.lift))
    pelvis.matrix = mat
    update()
    rotate("Spine", rot(12 + 3 * m.kick, m.side * 0.16, m.twist * 0.12))
    for s, d in [("L ", 1), ("R ", -1)]:
        aim(
            s + "Thigh",
            s + "Calf",
            (0.309 * d - m.hips, -0.224 - 0.033 * m.kick, -0.102 - m.lift + d * 0.021 * m.turn),
        )
        aim(
            s + "Calf",
            s + "Foot",
            (0.023 * d + 0.018 * m.sway, 0.127 + 0.142 * m.kick + d * 0.054 * m.turn, -0.39),
        )
        rotate(s + "Foot", rest[s + "Foot"] @ get(s + "Foot").matrix.to_quaternion().inverted())
        rotate(s + "Foot", rot(8 - m.kick * 12, 0, d * 9 + 5 * m.turn))

    # Los muslos nacen de Spine y las clavículas de Neck en este avatar.
    # Repartir la flexión entre dos vértebras permite estabilizar la mirada.
    for joint, fraction in (("Spine1", 0.57), ("Spine2", 0.43)):
        rotate(
            joint,
            rot(
                (m.lean - 12 - 3 * m.kick) * fraction,
                m.side * 0.84 * fraction,
                m.twist * 0.88 * fraction,
            ),
        )
    rotate("Head", rot(m.nod - m.lean, m.bank - m.side, m.glance - m.twist))
    smile(0.22 + m.effort * 0.7 + m.release * 0.35)

    # Primero alcanzar, luego cerrar los dedos. Mientras dura la monta el
    # pulgar se opone a la palma y la muñeca queda fija en el espacio de la silla.
    goal = V((-0.168, -0.039, 1.941)) + V((0.092, -0.054, 0.129)) * m.reach
    wrist = center + turn.inverted() @ (goal - base)
    rotate("L Clavicle", rot(0, 7 + m.effort * 4, -9))
    span = (wrist - pos("L UpperArm")).length
    if span > 0.53:
        # Protracción del hombro en el extremo del giro.
        rotate("L Clavicle", rot(0, (span - 0.53) * 280, -(span - 0.53) * 140))
    arm(
        "L",
        wrist,
        (0.86, 0.47 + 0.2 * m.kick, -0.34),
        (0.004, -0.076, -0.04),
        -51,
        0.92 - 0.78 * m.loose,
    )
    rotate("L Finger0", rot(0, 9 * m.loose, 10 * m.loose))
    err = (wrist - pos("L Hand")).length
    assert err < 0.0001, ("Fuera de alcance", span, err, m)

    # Se conserva una flexión real del codo en todo el arco de contrapeso.
    lift = m.high
    rotate("R Clavicle", rot(-4, 5 + lift * 17, -6 + m.sweep * 7))
    az = radians(-12 + 26 * lift + 40 * m.sweep)
    el = radians(-40 + 96 * lift + 43 * m.flare - 49 * m.brace - 16 * m.release)
    direction = V((-cos(el) * cos(az), cos(el) * sin(az), sin(el)))
    target = pos("R UpperArm") + direction * (
        0.435 + 0.068 * lift + 0.026 * m.effort - 0.068 * m.brace
    )
    arm(
        "R",
        target,
        (-0.48, 0.89, -0.71),
        (
            -0.064 + lift * 0.066 + 0.045 * m.flare - 0.101 * m.brace,
            -0.075 + m.sweep * 0.031,
            0.039 + 0.105 * lift - 0.068 * m.brace,
        ),
        11 + 26 * m.sweep,
        0.34 - 0.19 * lift + 0.24 * m.brace + 0.65 * m.release,
    )


def handler(t):
    stand()
    rotate("Spine1", rot(6, -3, 13))
    rotate("Spine1", rot(4, 0, 5))
    rotate("Head", rot(-19 + 11 * t, -2, 24 + 9 * t))
    arm("R", (-0.208, -0.336, 1.160), (-0.4, 0.8, -1), (0.008, -0.093, 0.001), -29, 0.96)
    rotate("R Finger0", rot(0, -9, 7))
    arm("L", (0.187, -0.385, 1.085), (0.59, 0.9, -1), (-0.011, -0.089, -0.017), 9, 0.05)


def audience(t):
    stand()
    rotate("Spine1", rot(-5, 4 - 7 * t, 4))
    rotate("Head", rot(-8 + 2 * t, -4, 7))
    smile(t)
    for s, d in [("L", 1), ("R", -1)]:
        rotate(s + " Clavicle", rot(0, -d * (15 + 11 * t), -5))
        target = pos(s + " UpperArm") + V(
            (d * (0.357 - 0.24 * t), -0.176 + 0.143 * t, 0.29 + 0.226 * t - d * 0.046)
        )
        arm(s, target, (d, 0.44, -0.5), (d * 0.06, -0.035, 0.143), d * -27, 0.13)


def supporter(t):
    stand()
    rotate("Spine1", rot(-1 - 4 * t, 3 + 6 * t, 3 + 5 * t))
    rotate("Head", rot(-8 - 3 * t, -4, 1 - 5 * t))
    rotate("R Clavicle", rot(0, 17 + 7 * t, 0))
    arm(
        "R",
        (-0.33 - 0.08 * t, -0.23 + 0.17 * t, 1.69 + 0.29 * t),
        (-1, 0.18, -0.4),
        (0.018, -0.025, 0.091),
        -7,
        0.92,
    )
    arm(
        "L",
        (0.257, -0.241, 1.262 + 0.082 * t),
        (0.9, 0.94, -0.63),
        (-0.032, -0.069, 0.036),
        16,
        0.67,
    )
    smile(t)


def dancer(t):
    stand()
    rotate("Spine1", rot(3 + 4 * t, -7 + 4 * t, -7))
    rotate("Head", rot(-13, -6, 4 + 5 * t))
    rotate("L Clavicle", rot(0, -16, -4))
    arm(
        "L",
        (0.37 + 0.19 * t, -0.186, 1.73 - 0.125 * t),
        (1, -0.15, -0.62),
        (0.027, -0.016, 0.082),
        0,
        0.12,
    )
    arm(
        "R",
        (-0.303 - 0.013 * t, -0.274 - 0.026 * t, 1.46 + 0.16 * t),
        (-1, 0.3, -0.86),
        (-0.01, -0.049, 0.074),
        0,
        0.12,
    )
    smile(t)


def smile(t):
    rotate("MJaw", rot(3.5 + 3.5 * t, 0, 0))
    for side, sign in (("L", 1), ("R", -1)):
        for end, delta in [
            ("MouthCorner", V((sign * 0.43, 0.34, 0.43 + 0.24 * t))),
            ("Cheek", V((sign * 0.11, 0.13, 0.29))),
        ]:
            if rig.pose.bones.get(prefix + side + end):
                bone = get(side + end)
                bone.location += (
                    rig.matrix_world.to_quaternion() @ bone.matrix.to_quaternion()
                ).inverted() @ delta
    update()


def palm(side, destination):
    s = side + " "
    axis = (pos(s + "Finger2") - pos(s + "Hand")).normalized()
    normal = (pos(s + "Finger4") - pos(s + "Finger1")).cross(axis).normalized()
    if side == "R":
        normal.negate()
    target = V(destination)
    target = (target - axis * target.dot(axis)).normalized()
    roll = atan2(axis.dot(normal.cross(target)), normal.dot(target))
    rotate(s + "Hand", Q(axis, roll))


# En la toma familiar, ambas muñecas se resuelven en coordenadas de la escena
# y se orientan las palmas hacia el punto de encuentro entre los dos actores.
def family(t):
    boy = name == "Peque"
    for side, d in [("L ", 1), ("R ", -1)]:
        aim(side + "Thigh", side + "Calf", (0.05 * d, -0.047, -0.39))
        aim(side + "Calf", side + "Foot", (0.048 * d, 0.047, -0.39))
        rotate(
            side + "Foot",
            rest[side + "Foot"] @ get(side + "Foot").matrix.to_quaternion().inverted(),
        )
        rotate(side + "Foot", rot(0, 0, 7 * d))
    if boy:
        rotate("Spine1", rot(-5 + 4 * t, 2 + 5 * t, 6))
        rotate("Head", rot(-14, -6, 28 + 7 * t))
        rotate("L Clavicle", rot(0, -12 - 5 * t, -8))
        rotate("R Clavicle", rot(0, 10 * t, -3))
        goal = V((-0.162 + 0.145 * t, -0.192, 1.215 + 0.098 * t))
        arm(
            "L",
            turn.inverted() @ (goal - base),
            (1, -0.08, -0.42),
            turn.inverted() @ V((0.001 + 0.02 * (1 - t), -0.007, 0.09)),
            0,
        )
        palm("L", turn.inverted() @ V((1, 0, 0)))
        arm(
            "R",
            (-0.32 - 0.102 * t, -0.25 + 0.13 * t, 1.16 + 0.236 * t),
            (-1, 0.2, -1),
            (-0.022, -0.033, 0.075),
            0,
            0.13,
        )
    else:
        rotate("Spine1", rot(4 + 5 * t, -1 - 3 * t, -6))
        rotate("Head", rot(13 - 3 * t, 5, -32 + 6 * t))
        goal = V((0.16 - 0.139 * t, -0.192, 1.345 - 0.048 * t))
        arm(
            "R",
            turn.inverted() @ (goal - base),
            (-1, 0.35, -1),
            turn.inverted() @ V((-0.002 - 0.022 * (1 - t), -0.007, 0.1)),
            0,
        )
        palm("R", turn.inverted() @ V((-1, 0, 0)))
        arm("L", (0.232, -0.071, 1.022), (0.83, 0.95, -0.16), (-0.037, -0.036, -0.068), 0, 0.20)
    for eye in ("LEye", "REye"):
        rotate(eye, rot(0, 0, 9 if boy else -11))
    smile(t)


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


roster = [
    ("Jinete", "Male_Adult_07", -90, (0, 0, 1.02), rider),
    ("Operador", "Male_Adult_08", 180, (2.973, -1.59, 0), handler),
    ("Publico", "Female_Adult_17", 103, (-3.055, -0.63, 0), audience),
    ("Aficionado", "Male_Adult_06", 71, (-3.13, 0.59, 0), supporter),
    ("Animadora", "Female_Adult_01", -86, (3.14, -0.26, 0), dancer),
]
familia = "--familia" in sys.argv
if familia:
    roster = [
        ("Peque", "Male_Child_01", 28, (-0.375, 0, 0), family),
        ("Mama", "Female_Adult_02", -35, (0.398, 0.025, 0), family),
    ]
for name, char, angle, pivot, pose in roster:
    src = work / char
    previous = set(bpy.context.scene.objects)
    bpy.ops.import_scene.fbx(filepath=str(src / (char + ".fbx")), use_anim=False)
    new = set(bpy.context.scene.objects) - previous
    rig = next(o for o in new if o.type == "ARMATURE")
    model = next(o for o in new if o.type == "MESH")
    prefix = next(b.name[:6] for b in rig.pose.bones if b.name.endswith(" Pelvis"))
    next(mod for mod in model.modifiers if mod.type == "ARMATURE").use_deform_preserve_volume = True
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

    # El jinete conserva su esqueleto. Los espectadores usan un solo gesto.
    shapes = []
    for t in [reaction(0.97)] if name == "Jinete" else [0, 1]:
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
        if name in ("Jinete", "Operador", "Peque"):
            headRot = (
                rig.matrix_world.to_quaternion()
                @ get("Head").matrix.to_quaternion()
                @ rest["Head"].inverted()
                @ rig.matrix_world.to_quaternion().inverted()
            )
            hat = (
                M.Translation(
                    pos("Head") + headRot @ V((0, 0.007, 0.114 if name == "Peque" else 0.14))
                )
                @ (headRot @ rot(-7, 4, 0)).to_matrix().to_4x4()
            )
            brim, faces, slots = stetson(hat @ M.Scale(0.91 if name == "Peque" else 1.0, 4))
            verts += [world(v) for v in brim]
        shapes.append(verts)
    geom = bpy.data.meshes.new(name)
    facets = [tuple(p.vertices) for p in model.data.polygons]
    indices = [p.material_index for p in model.data.polygons]
    if name in ("Jinete", "Operador", "Peque"):
        facets.extend(tuple(a + N for a in f) for f in faces)
        indices.extend(k + len(materials) for k in slots)
        materials.extend(
            [
                mat(
                    "Fieltro" + name,
                    (0.86, 0.16, 0.015)
                    if name == "Peque"
                    else (0.73, 0.536, 0.289)
                    if name == "Jinete"
                    else (0.046, 0.025, 0.017),
                ),
                mat(
                    "Cinto" + name,
                    (0.117, 0.026, 0.006) if name in ("Jinete", "Peque") else (0.66, 0.04, 0.009),
                ),
                mat("Hilo" + name, (0.75, 0.45, 0.16)),
            ]
        )
    geom.from_pydata(shapes[0], [], facets)
    obj = bpy.data.objects.new("Vaquero" if name == "Jinete" else name, geom)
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
    if name == "Jinete":
        transform = (
            M.Translation(base - V(pivot))
            @ turn.to_matrix().to_4x4()
            @ M.Translation(-center)
            @ rig.matrix_world
        )
        bind = snapshot(rig, transform)
        count = FILM_FRAMES + 1 if film else WEB_FRAMES
        frames = []
        for frame in range(count):
            for bone in rig.pose.bones:
                bone.matrix_basis = M.Identity(4)
            update()
            # El importador glTF arranca en 0 y el rodaje de cámara en 1.
            t = max(0, frame - 1) / (FILM_FRAMES - 1) if film else frame / (count - 1)
            rider(reaction(t, film))
            frames.append(snapshot(rig, transform))
            if frame % 24 == 0:
                print("Monta", frame, "de", count, flush=True)
        animate(obj, rig, model, bind, frames, prefix)
    else:
        obj.shape_key_add(name="Base")
        key = obj.shape_key_add(name="Gesto")
        for v, co in zip(key.data, shapes[1]):
            v.co = co

    for o in new:
        bpy.data.objects.remove(o, do_unlink=True)
update()
path = work / ("familia.glb" if familia else "cine.glb" if film else "actores.glb")
# Cada FBX importado puede cambiar el reloj de la escena.
bpy.context.scene.render.fps = 24
bpy.context.scene.render.fps_base = 1.0
bpy.ops.export_scene.gltf(
    filepath=str(path),
    export_format="GLB",
    export_yup=True,
    export_animations=not familia,
    export_frame_range=True,
    export_force_sampling=True,
    export_animation_mode="ACTIONS",
    export_morph=True,
    export_morph_normal=True,
    export_image_format="AUTO",
    export_jpeg_quality=86,
)
# Mantener la licencia completa dentro del binario y recortar el pelo por alfa.
raw = path.read_bytes()
header = json.loads(raw[20 : 20 + struct.unpack_from("<I", raw, 12)[0]])
rest = raw[20 + struct.unpack_from("<I", raw, 12)[0] :]
header["asset"]["copyright"] = (root / "studio/gente/LICENSE-ROCKETBOX.md").read_text()
if not familia and not film:
    # Las muestras del plato y las del cuerpo se generan con el mismo reloj.
    # Orden YZX de Three.js, con el cambio Z vertical → Y vertical de glTF.
    def drive(i):
        roll, pitch, yaw = motor(i / (WEB_FRAMES - 1), False)
        return [round(radians(a), 7) for a in (roll, yaw, -pitch)]

    header["extras"] = {"start": START, "end": END, "motor": [drive(i) for i in range(WEB_FRAMES)]}
for m in header["materials"]:
    if "opacity" in m["name"]:
        m.update(alphaMode="MASK", alphaCutoff=0.43, doubleSided=True)
payload = json.dumps(header, separators=(",", ":")).encode()
payload += b" " * ((-len(payload)) % 4)
dest = root / "public/3d" / ("familia.glb" if familia else "gente.glb")
if film:
    dest = work / "rodaje.glb"
dest.write_bytes(
    struct.pack("<4sIII4s", b"glTF", 2, 20 + len(payload) + len(rest), len(payload), b"JSON")
    + payload
    + rest
)
print("Exportado", dest, dest.stat().st_size)
