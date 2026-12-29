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


GRIP = V((-0.163, -0.012, 1.942))


def wrap_rope(s, phase):
    # En la cara delantera la cuerda sale hacia el índice. La última
    # falange pasa bajo el trenzado y el pulgar cierra desde el lado opuesto.
    # Las dianas están en el mismo espacio que la curva de bravio.py.
    def bend(a, b, destination, amount):
        dest = pos(s + "Hand") + turn.inverted() @ (V(destination) - GRIP)
        arc = (pos(b) - pos(a)).rotation_difference(dest - pos(a))
        rotate(a, Q().slerp(arc, amount))

    for i, (x, y, z) in enumerate([
        (-0.214, 0.008, 1.874), (-0.216, -0.016, 1.874),
        (-0.218, -0.038, 1.872), (-0.221, -0.057, 1.870)
    ], 1):
        p = phase + (2.5 - i) * 0.21 * phase * (1 - phase)
        finger = s + "Finger" + str(i)
        # Mover de la mano abierta a las tangentes de cada nudillo.
        bend(finger, finger + "1", (x - 0.030, y, z - 0.014), 0.17 + 0.83 * p)
        bend(finger + "1", finger + "2", (x + 0.001, y, z - 0.031), 0.11 + 0.89 * p)
        rotate(finger + "2", q(X, 6 + (47 - 3 * i) * p))
    p = phase * phase * (2 - phase)
    bend(s + "Finger0", s + "Finger01", (-0.184, 0.030, 1.888), 0.18 + 0.82 * p)
    bend(s + "Finger01", s + "Finger02", (-0.189, 0.021, 1.857), 0.12 + 0.88 * p)
    rotate(s + "Finger02", q(X, -35 * p))


def arm(side, target, pole, fingers, roll, curl=0):
    s = side + " "
    ik(s + "UpperArm", s + "Forearm", s + "Hand", target, pole)
    aim(s + "Hand", s + "Finger2", fingers)
    rotate(s + "Hand", q(V(fingers).normalized(), roll))
    if curl:
        normal = (pos(s + "Finger4") - pos(s + "Finger1")).normalized()
        if side == "L" and name == "Jinete":
            axis = V(fingers).normalized()
            right = V((1, 0.091, -0.055))
            target = (right - axis * axis.dot(right)).normalized()
            current = (normal - axis * axis.dot(normal)).normalized()
            rotate(s + "Hand", Q(axis, atan2(axis.dot(current.cross(target)), current.dot(target))))
            wrap_rope(s, min(1, max(0, (curl - 0.11) / 0.81)))
            return
        for i in range(1, 5):
            digit = s + "Finger" + str(i)
            closed = curl
            if name == "Jinete":
                closed *= -(0.76 + i * 0.098)
            for j, amount in zip(["", "1", "2"], [48, 56, 34]):
                rotate(digit + j, q(normal, closed * amount * (-1 if side == "L" else 1)))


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
            (0.294 * d - m.hips, -0.226 - 0.041 * m.kick, -0.158 - m.lift + d * 0.033 * m.turn),
        )
        aim(
            s + "Calf",
            s + "Foot",
            (-0.012 * d + 0.024 * m.sway, 0.104 + 0.128 * m.heave + d * 0.076 * m.turn, -0.39),
        )
        ankle = get(s + "Foot")
        ankle.matrix = M.LocRotScale(ankle.head, rest[s + "Foot"], None)
        update()
        rotate(s + "Foot", rot(12 - m.heave * 15, 3 * m.sway, d * 11 + 7 * m.turn))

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
    smile(0.11 + m.effort * 0.72 + m.release * 0.73)
    # La mirada se adelanta a los hombros. El esfuerzo cambia cejas y párpados.
    for side in ("L", "R"):
        rotate(side + "Eye", rot(8 * (1 - m.high) + 4 * m.focus, 0, 7 * m.eyes))
        for label, dz in (("EyeBlinkTop", -0.82 * m.blink - 0.09 * m.brace),
                          ("EyeBlinkBottom", 0.27 * m.blink + 0.08 * m.brace),
                          ("InnerEyebrow", 0.20 * m.catch - 0.14 * m.brace),
                          ("OuterEyebrow", 0.18 * m.effort)):
            lid = get(side + label)
            local = lid.matrix.to_quaternion().inverted() @ get("Head").matrix.to_quaternion()
            lid.location += local @ (rest["Head"].inverted() @ V((0, 0, dz)))
    update()

    # Primero alcanzar, luego cerrar los dedos. Mientras dura la monta el
    # pulgar se opone a la palma y la muñeca queda fija en el espacio de la silla.
    goal = GRIP + V((0.092, -0.054, 0.129)) * m.reach
    wrist = center + turn.inverted() @ (goal - base)
    rotate("L Clavicle", rot(0, 7 + m.effort * 4, -9))
    span = (wrist - pos("L UpperArm")).length
    if span > 0.53:
        # Protracción del hombro en el extremo del giro.
        rotate("L Clavicle", rot(0, (span - 0.53) * 280, -(span - 0.53) * 140))
    arm(
        "L",
        wrist,
        (0.86, 0.50 + 0.31 * m.kick, -0.34 - 0.20 * m.turn),
        (0.004, -0.076, -0.04),
        -51,
        0.92 - 0.81 * m.loose,
    )
    err = (wrist - pos("L Hand")).length
    assert err < 0.0001, ("Fuera de alcance", span, err, m)

    # Se conserva una flexión real del codo en todo el arco de contrapeso.
    lift = m.high
    rotate("R Clavicle", rot(-4 + 6 * m.lash, 5 + lift * 15 - 6 * m.catch, -6 + m.sweep * 10))
    az = radians(-28 + 37 * lift + 43 * m.sweep - 24 * m.catch - 10 * m.relax)
    el = radians(-48 + 108 * lift + 33 * m.flare - 42 * m.brace - 28 * m.catch - 24 * m.relax)
    direction = V((-cos(el) * cos(az), cos(el) * sin(az), sin(el)))
    target = pos("R UpperArm") + direction * (
        0.412 + 0.098 * lift + 0.024 * m.effort - 0.071 * m.brace - 0.053 * m.relax
    )
    arm(
        "R",
        target,
        (-0.59, 0.95, -0.65 + 0.13 * m.flare),
        (
            -0.075 + lift * 0.062 + 0.046 * m.flare - 0.084 * m.brace + 0.042 * m.lash,
            -0.059 + m.sweep * 0.055,
            0.025 + 0.114 * lift - 0.062 * m.brace - 0.040 * m.catch,
        ),
        14 + 28 * m.sweep - 18 * m.lash,
        0.32 - 0.18 * lift + 0.28 * m.brace + 0.55 * m.relax,
    )


def smile(t):
    jaw = 0.4 + 5.2 * t * t if name == "Jinete" else 3.5 + 3.5 * t
    rotate("MJaw", rot(jaw, 0, 0))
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


def family(t):
    from familia import celebrate
    celebrate(globals(), t)


def crowd(t):
    from porras import cheering
    cheering(globals(), t, film)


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
    ("Operador", "Male_Adult_08", 180, (2.973, -1.59, 0), crowd),
    ("Publico", "Female_Adult_17", 103, (-3.055, -0.63, 0), crowd),
    ("Aficionado", "Male_Adult_06", 71, (-3.13, 0.59, 0), crowd),
    ("Animadora", "Female_Adult_01", -86, (3.14, -0.26, 0), crowd),
]
familia = "--familia" in sys.argv
if familia:
    roster = [
        ("Peque", "Male_Child_01", 28, (-0.375, 0, 0), family),
        ("Mama", "Female_Adult_02", -35, (0.398, 0.025, 0), family),
    ]
    from familia import FAMILY_FRAMES

# Permite validar una sola piel sin sustituir el archivo público.
solo = next((s[7:] for s in sys.argv if s.startswith("--solo=")), None)
if solo:
    roster = [r for r in roster if r[0] == solo]
    assert roster, solo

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

    # Enlazar una vez, con el suelo en el mismo sitio durante todo el clip.
    for bone in rig.pose.bones:
        bone.matrix_basis = M.Identity(4)
    update()
    pose(reaction(0.97) if name == "Jinete" else 0)
    verts = [world(v) for v in coordinates(model)]
    shift = 0 if name == "Jinete" else min(v.z for v in verts)
    for v in verts:
        v.z -= shift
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
        verts += [world(v) - V((0, 0, shift)) for v in brim]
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
    geom.from_pydata(verts, [], facets)
    obj = bpy.data.objects.new("Vaquero" if name == "Jinete" else "Piel_" + name, geom)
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
    transform = (
        M.Translation(base - V(pivot) - V((0, 0, shift)))
        @ turn.to_matrix().to_4x4()
        @ M.Translation(-center)
        @ rig.matrix_world
    )
    bind = snapshot(rig, transform)
    count = FAMILY_FRAMES if familia else FILM_FRAMES + 1 if film else WEB_FRAMES
    frames = []
    for frame in range(count):
        for bone in rig.pose.bones:
            bone.matrix_basis = M.Identity(4)
        update()
        # El importador glTF arranca en 0 y el rodaje de cámara en 1.
        t = max(0, frame - 1) / (FILM_FRAMES - 1) if film else frame / (count - 1)
        pose(reaction(t, film) if name == "Jinete" else t)
        frames.append(snapshot(rig, transform))
        if frame % 48 == 0:
            print(name, frame, "de", count, flush=True)
    animate(obj, rig, model, bind, frames, prefix, name)

    for o in new:
        bpy.data.objects.remove(o, do_unlink=True)
update()
path = work / ("familia.glb" if familia else "cine.glb" if film else "actores.glb")
if solo:
    path = work / (solo + ("-cine" if film else "") + ".glb")
# Cada FBX importado puede cambiar el reloj de la escena.
bpy.context.scene.render.fps = 24
bpy.context.scene.render.fps_base = 1.0
bpy.ops.export_scene.gltf(
    filepath=str(path),
    export_format="GLB",
    export_yup=True,
    export_animations=True,
    export_frame_range=True,
    export_force_sampling=True,
    export_animation_mode="ACTIONS",
    export_optimize_animation_keep_anim_armature=False,
    export_morph=False,
    export_image_format="AUTO",
    export_jpeg_quality=86,
)
# Mantener la licencia completa dentro del binario y recortar el pelo por alfa.
raw = path.read_bytes()
header = json.loads(raw[20 : 20 + struct.unpack_from("<I", raw, 12)[0]])
rest = raw[20 + struct.unpack_from("<I", raw, 12)[0] :]
header["asset"]["copyright"] = (root / "studio/gente/LICENSE-ROCKETBOX.md").read_text()
# Fusionar las acciones por referencia. Cada canal conserva sus muestras
# y su hueso, pero toda la escena responde a un único seek en Three.js.
actions = header["animations"]
assert len(actions) == len(roster), [a["name"] for a in actions]
clip = {"name": "Fiesta" if familia else "Monta", "channels": [], "samplers": []}
for action in actions:
    offset = len(clip["samplers"])
    clip["samplers"].extend(action["samplers"])
    for channel in action["channels"]:
        channel["sampler"] += offset
        clip["channels"].append(channel)
header["animations"] = [clip]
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
if solo:
    dest = path
dest.write_bytes(
    struct.pack("<4sIII4s", b"glTF", 2, 20 + len(payload) + len(rest), len(payload), b"JSON")
    + payload
    + rest
)
print("Exportado", dest, dest.stat().st_size)
