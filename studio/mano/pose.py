"""Construye la mano derecha articulada del teléfono a partir de MakeHuman MPFB."""

import json
import math
import os
import struct
import subprocess
from collections import defaultdict
from hashlib import sha256
from pathlib import Path

import bmesh
import bpy
import mathutils
import numpy as np
from mathutils import Matrix, Vector

if not bpy.app.background:
    raise RuntimeError(
        "Ejecuta el script en Blender con --background --factory-startup"
    )

root = Path(__file__).resolve().parents[2]
work = root / "tmp/mano10"
out = root / "public/3d/mano.glb"
for filename, expected in {
    "base.obj": "8e761e6624b8f54536409135d1636da63b32486a90d4897f84e121d144f6fb4c",
    "rig.default.json": "8b949de35c2dd70dbb5094e57a8586c3b9a9f650775a293212581a8f67be6797",
    "weights.default.json": "154b866774a8c2b055a8e86419f22a87b76c60440fdcb70bcb78345f00924e89",
}.items():
    if sha256((work / filename).read_bytes()).hexdigest() != expected:
        raise ValueError(f"Comprueba la versión de {filename} en studio/mano/README.md")
rig = json.loads((work / "rig.default.json").read_text())
weights = json.loads((work / "weights.default.json").read_text())["weights"]

# MPFB usa cajas de articulación en la malla de referencia. Sus centroides
# sirven de pivotes y coinciden con las posiciones en la malla en reposo.
positions, uv, body, joints = [], [], [], defaultdict(set)
with (work / "base.obj").open() as obj:
    group = ""
    for line in obj:
        cols = line.split()
        if not cols:
            continue
        if cols[0] == "g":
            group = cols[1]
        elif cols[0] == "v":
            positions.append(Vector(map(float, cols[1:4])) * 0.1)
        elif cols[0] == "vt":
            uv.append(Vector(map(float, cols[1:3])))
        elif cols[0] == "f":
            if group == "body":
                body.append(
                    [
                        (int(a) - 1, int(b) - 1)
                        for a, b in (p.split("/")[:2] for p in cols[1:])
                    ]
                )
            elif group.startswith("joint-r-"):
                joints[group].update(int(p.split("/")[0]) - 1 for p in cols[1:])
points = {
    name: sum((positions[i] for i in idx), Vector()) / len(idx)
    for name, idx in joints.items()
}


def finger(f, j):
    return points[f"joint-r-finger-{f}-{j}"]


wrist = points["joint-r-hand"]
# X apunta al meñique, Y al dedo medio y Z al observador.
yaxis = (finger(3, 1) - wrist).normalized()
zaxis = (finger(5, 1) - finger(2, 1)).cross(yaxis).normalized()
xaxis = yaxis.cross(zaxis)
basis = Matrix((xaxis, yaxis, zaxis))


# Malla derecha anatómica vista por el dorso, en metros.
def local(point):
    xyz = basis @ (point - wrist)
    # Se alargan juntos el índice y sus pivotes para compensar el escorzo.
    if xyz.x < -0.013 and xyz.y > 0.099:
        xyz.y += (xyz.y - 0.099) * 0.115
    return xyz


bones = [
    n
    for n in rig
    if n.endswith(".R") and n.startswith(("finger", "wrist", "metacarpal"))
]
allweights = defaultdict(dict)
for n in [*bones, "lowerarm01.R", "lowerarm02.R"]:
    k = "Forearm" if n.startswith("lowerarm") else n
    for i, w in weights[n]:
        if w > 0:
            allweights[i][k] = w + allweights[i].get(k, 0)
faces = [
    face
    for face in body
    if all(i in allweights and local(positions[i]).y > -0.070 for i, _ in face)
]
indices = sorted({i for f in faces for i, _ in f})
idx = {i: j for j, i in enumerate(indices)}

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.frame_start = 1
scene.frame_end = 13
scene.render.fps = 24


def link(name, data):
    obj = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(obj)
    return obj


arm = link("Right", bpy.data.armatures.new("MakeHuman"))
bpy.context.view_layer.objects.active = arm
arm.select_set(True)
bpy.ops.object.mode_set(mode="EDIT")
ed = arm.data.edit_bones
forearm = ed.new("Forearm")
forearm.head, forearm.tail = local(points["joint-r-elbow"]), Vector()
for name in bones:
    b = ed.new(name)
    b.head, b.tail = [
        local(points[rig[name][s]["cube_name"]]) for s in ["head", "tail"]
    ]
for name in bones:
    ed[name].parent = ed.get(rig[name]["parent"], forearm)
bpy.ops.object.mode_set(mode="OBJECT")
mesh = bpy.data.meshes.new("MPFB")
mesh.from_pydata(
    [local(positions[i]) for i in indices], [], [[idx[i] for i, v in f] for f in faces]
)
mesh.update()
hand = link("Palma", mesh)
bpy.context.view_layer.objects.active = hand
hand.select_set(True)
hand.parent = arm
for name in [*bones, "Forearm"]:
    hand.vertex_groups.new(name=name)
for i, j in idx.items():
    for name, w in allweights[i].items():
        hand.vertex_groups[name].add([j], w / sum(allweights[i].values()), "REPLACE")


# Atlas de dos islas (mano y muñeca) con margen para mipmaps.
def atlas(xy):
    x, y = xy
    sx, sy = x * 2048, (1 - y) * 2048
    u, v = (sx + 416, sy - 264) if sx < 570 else (sx - 728, sy - 1628)
    return u / 512, 1 - v / 416


t = mesh.uv_layers.new(name="Tacto")
for poly, source in zip(mesh.polygons, faces):
    for k, (i, v) in zip(poly.loop_indices, source):
        t.data[k].uv = atlas(uv[v])
    poly.use_smooth = True
(work / "islas.json").write_text(
    json.dumps(
        [
            [(atlas(uv[v])[0] * 512, (1 - atlas(uv[v])[1]) * 416) for i, v in f]
            for f in faces
        ]
    )
)
subprocess.run(
    ["node", str(Path(__file__).with_name("prepara.mjs"))], cwd=str(root), check=True
)
mat = bpy.data.materials.new("Piel")
if not mat.node_tree:
    mat.use_nodes = True
tex = mat.node_tree.nodes.new("ShaderNodeTexImage")
tex.image = bpy.data.images.load(str(work / "piel.jpg"))
pbsdf = mat.node_tree.nodes.get("Principled BSDF")
mat.node_tree.links.new(tex.outputs["Color"], pbsdf.inputs["Base Color"])
pbsdf.inputs["Roughness"].default_value = 0.56
mesh.materials.append(mat)
sub = hand.modifiers.new("Superficie", "SUBSURF")
sub.levels = 2
sub.render_levels = 2
bpy.ops.object.modifier_apply(modifier=sub.name)
skin = hand.modifiers.new("Rig", "ARMATURE")
skin.object = arm
# Evitar que el exportador descarte influjos importantes a posteriori.
bpy.ops.object.vertex_group_limit_total(limit=4, group_select_mode="ALL")
bpy.ops.object.vertex_group_normalize_all(lock_active=False)

# Modela tendones extensores, nudillos y pliegues del dorso en reposo.
# Coordenadas milimétricas para que el grano no dependa del viewport.
x, y, z = np.asarray([v.co[:] for v in mesh.vertices]).T * 1000
n = np.asarray([v.normal[:] for v in mesh.vertices])


def gauss(d, r):
    return np.exp(-((d / r) ** 2))


height = np.zeros_like(x)
blush = np.zeros_like(x)
lines = np.zeros_like(x)
for d in (2, 3, 4, 5):
    ex, ey, _ = local(finger(d, 1)) * 1000
    path = ex * (0.30 + 0.70 * y / ey) - 1.3 * np.sin(y * 0.06 + d * 0.5)
    tendon = gauss(x - path, 3.1) * gauss(y - ey * 0.55, 37)
    hill = gauss(x - ex, 7.8) * gauss(y - ey, 9)
    hollow = gauss(x - ex + 7, 4.5) * gauss(y - ey + 8, 10)
    height += 1.65 * tendon + 1.55 * hill - 0.85 * hollow
    blush += hill + 0.3 * hollow
    for j in (2, 3):
        px, py, pz = local(finger(d, j)) * 1000
        outer = gauss(x - px, 6) * gauss(y - py, 4)
        wrinkle = np.sin(2.6 * (y - py) + 0.4 * np.sin(x) + (x - px) ** 2 * 0.052)
        height += (0.7 + 0.18 * wrinkle) * outer
        lines += outer * (0.7 - 0.5 * wrinkle)
        blush += outer * 0.72
back = np.clip(n[:, 2], 0, 1) ** 2
height *= back
blush *= back
lines *= back
mesh.vertices.foreach_set(
    "co",
    ((np.stack((x, y, z), axis=1) + n * height[:, None]) * 0.001)
    .astype(np.float32)
    .ravel(),
)
mesh.update()


def bake_ao(verts, tree):
    # Oclusión ambiental de la pose de contacto. La articulación permanece
    # animada y la iluminación principal se calcula en tiempo real.
    data = hand.evaluated_get(bpy.context.evaluated_depsgraph_get()).data
    rays = []
    for i in range(28):
        h = (i + 0.5) / 14 - 1
        b = math.sqrt(1 - h * h)
        rays.append(Vector((math.cos(i * 2.4) * b, math.sin(i * 2.4) * b, h)))
    tones = np.ones((len(verts), 4), dtype=np.float32)
    for i, v in enumerate(data.vertices):
        origin = v.co + v.normal * 0.0001
        occ = 0
        for ray in rays:
            t = v.normal.dot(ray)
            if t < 0.035:
                continue
            dist = tree.ray_cast(origin, ray, 0.045)[3]
            if dist is not None:
                occ += t * (1 - dist / 0.045)
        shade = (1 - 0.108 * min(6, occ)) * (1 - 0.14 * lines[i])
        shade *= 1 - 0.57 * math.exp(-(((y[i] + 12) / 11) ** 2))
        b = min(1, blush[i])
        tones[i, :3] = np.array([1, 1 - 0.14 * b, 1 - 0.18 * b]) * shade
    attr = mesh.color_attributes.new(name="Oclusion", type="BYTE_COLOR", domain="POINT")
    attr.data.foreach_set("color", tones.ravel())


def X(deg):
    return Matrix.Rotation(math.radians(deg), 3, "X")


def Y(deg):
    return Matrix.Rotation(math.radians(deg), 3, "Y")


def Z(deg):
    return Matrix.Rotation(math.radians(deg), 3, "Z")


def turn(name, rot):
    bone = arm.pose.bones[name]
    rest = arm.data.bones[name].matrix_local.to_3x3()
    bone.rotation_quaternion = (rest.inverted() @ rot @ rest).to_quaternion()


def pose(p, s):
    # p = apoyo de la yema, s = extensión al desbloquear
    fore = Z(26) @ Y(-5) @ X(-14)
    palm = Z(23 + s * 2) @ Y(2 + p) @ X(-7 - 2 * p)
    turn("Forearm", fore)
    turn("wrist.R", fore.inverted() @ palm)

    # MCP, PIP y DIP son las flexiones relativas, de nudillo a punta.
    # La inclinación lateral de anular y meñique hace converger sus yemas
    # hacia la palma en lugar de doblarlas alrededor de ejes paralelos.
    def flex(f, spread, mcp, pip, dip):
        turn(f"finger{f}-1.R", Z(spread) @ Y([0, 0, 0, 0, 6, 21][f]) @ X(-mcp))
        turn(f"finger{f}-2.R", X(-pip) @ Z([0, 0, 0, 9, 15, 15][f]))
        turn(f"finger{f}-3.R", X(-dip) @ Z((f - 2) * 3 if f > 2 else 0))

    flex(1, -8 + 2 * p, -8, -4, 24)
    flex(2, -8 - 2 * s, 34 - 2 * p, 8 - 3 * p, -21 - 7 * p)
    flex(3, 4, 47 + 2 * p, 68, 23 + 5 * p)
    flex(4, 9, 50 + 2 * p, 67 + 2 * p, 21 + 4 * p)
    flex(5, 15, 51 + 3 * p, 62 + 4 * p, 20 + 3 * p)
    for d, twist in [(1, 10), (2, 5)]:
        for i in (1, 2):
            name = f"finger{d}-{i}.R"
            arm.pose.bones[name].rotation_quaternion.rotate(Y(twist))
    bpy.context.view_layer.update()


def evaluate():
    obj = hand.evaluated_get(bpy.context.evaluated_depsgraph_get())
    data = obj.data
    verts = np.empty(len(data.vertices) * 3, dtype=np.float32)
    data.vertices.foreach_get("co", verts)
    return verts.reshape(-1, 3)


# La única zona que debe tocar la pantalla es la falange distal del índice.
tip = hand.vertex_groups["finger2-3.R"].index
pad = [
    v.index
    for v in mesh.vertices
    if any(g.group == tip and g.weight > 0.9 for g in v.groups)
]


def cuff():
    coords, faces, tones = [], [], []

    def point(theta, z, depth):
        if z < 0:
            depth += (
                24 * math.sin(min(1, -z / 160) * 1.59) ** 1.2
                + (2 + 2 * math.cos(2 * theta + z * 0.16)) * min(1, -z / 42)
                + math.sin(7 * theta + 0.075 * z) * min(1, -z / 30) * 2
            )
        h = (z - 8) * 1.42 + 8 if z >= 0 else z - 4
        if z < -8:
            depth += 1.6 * math.sin(2 * theta - z * 0.28) + 2.4 * math.cos(
                5 * theta + z * 0.08
            )
        return (
            np.array(
                [
                    math.sin(theta) * (33 + depth),
                    1.3 - math.cos(theta) * (25 + depth),
                    h + 4 * math.sin(theta) + 0.8 * math.sin(2 * theta),
                ]
            )
            * 0.001
        )

    def strip(segments, section, tint, start, length):
        begin = len(coords)
        for i in range(segments + 1):
            theta = start + i * length / segments
            for j, (z, depth, dye) in enumerate(section):
                coords.append(point(theta, z, depth))
                tones.append([*np.array(tint) * dye, 1])
                if i:
                    here = begin + i * len(section) + j
                    next = begin + i * len(section) + (j + 1) % len(section)
                    faces.append((here - len(section), here, next, next - len(section)))

    base = (0.019, 0.048, 0.098)
    section = [
        (25, -8, 0.17),
        (9, -2, 0.23),
        (9, 1.1, 0.49),
        (9.2, 2.6, 0.76),
        (9.8, 3, 1.24),
        (10.6, 3.14, 0.77),
        (11.5, 3.08, 0.3),
        (12.6, 3.2, 0.87),
        (13, 3.1, 0.65),
        (15, 3.24, 1.0),
        (20, 3.32, 0.97),
        (22, 3.25, 0.94),
        (23, 3.1, 0.73),
        (24, 3.16, 0.78),
        (25, 3.1, 0.36),
        (26, 3.13, 0.89),
        (26.6, 3.03, 1.2),
        (27, 2.56, 0.74),
        (27, 1.25, 0.54),
        (26, -1, 0.35),
        (25, -13, 0.2),
    ]
    strip(88, section, base, 0, math.tau)
    sleeve = [
        (12, -5, 0.12),
        (9, 1, 0.46),
        (7.9, 2.2, 0.62),
        (6, 2.9, 0.81),
        (4, 3.2, 0.77),
        (2, 3.4, 0.82),
        (0, 3.8, 0.96),
    ]
    for z in range(-1, -410, -3):
        t = -z
        edge = 1.8 * math.sin(t * 0.28) * math.exp(-t * 0.013) + 1.6 * math.cos(
            t * 0.09
        )
        sleeve.append((z, 5 + edge, 0.78 + 0.073 * edge))
    sleeve.extend([(-412, -7, 0.34), (-1, -14, 0.22)])
    strip(80, sleeve, base, 0, math.tau)
    for z in [11.55, 25]:
        for i in range(39):
            if min(i, 39 - i) > 13:
                continue
            strip(
                3,
                [
                    (z - 0.26, 3.04, 0.42),
                    (z - 0.26, 3.37, 0.72),
                    (z, 3.50, 1.0),
                    (z + 0.26, 3.37, 0.78),
                    (z + 0.26, 3.04, 0.39),
                ],
                (0.68, 0.43, 0.19),
                i * math.tau / 39,
                0.109,
            )
    # Remaches de latón envejecido.
    for theta in [-0.12]:
        for k, (radius, depth, dye) in enumerate(
            [
                (2.95, 3.12, (0.05, 0.019, 0.009)),
                (2.57, 3.49, (0.15, 0.068, 0.02)),
                (2.32, 3.61, (0.67, 0.37, 0.105)),
                (1.83, 3.75, (0.21, 0.09, 0.034)),
                (1.72, 3.91, (0.55, 0.28, 0.077)),
                (0.96, 4.37, (0.8, 0.5, 0.2)),
                (0.018, 4.55, (0.6, 0.31, 0.104)),
            ]
        ):
            for i in range(18):
                r = i * math.tau / 18
                coords.append(
                    point(
                        theta + radius * 1.7 * math.cos(r) / 36,
                        18.25 + 1.23 * radius * math.sin(r),
                        depth,
                    )
                )
                tones.append([*dye, 1])
                if k:
                    here = len(coords) - 1
                    nxt = here + 1 if i < 17 else here - 17
                    faces.append((here - 18, nxt - 18, nxt, here))
    mesh = bpy.data.meshes.new("Mezclilla")
    mesh.from_pydata(coords, [], faces)
    mesh.update()
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
    bm.to_mesh(mesh)
    bm.free()
    mesh.polygons.foreach_set("use_smooth", np.ones(len(mesh.polygons), dtype=np.bool_))
    attr = mesh.color_attributes.new(name="Tono", type="BYTE_COLOR", domain="POINT")
    attr.data.foreach_set("color", np.array(tones, dtype=np.float32).ravel())
    mat = bpy.data.materials.new("Índigo")
    if not mat.node_tree:
        mat.use_nodes = True
    color = mat.node_tree.nodes.new("ShaderNodeVertexColor")
    color.layer_name = attr.name
    shader = mat.node_tree.nodes.get("Principled BSDF")
    mat.node_tree.links.new(color.outputs["Color"], shader.inputs["Base Color"])
    shader.inputs["Roughness"].default_value = 0.92
    mesh.materials.append(mat)
    mesh.transform(Matrix.Translation((0, -0.045, -0.014)) @ (Z(-3) @ X(-76)).to_4x4())
    o = bpy.data.objects.new("Manga", mesh)
    bpy.context.collection.objects.link(o)
    return o


sleeve = cuff()
sleeve.parent = arm
sleeve.vertex_groups.new(name="Forearm").add(
    list(range(len(sleeve.data.vertices))), 1, "REPLACE"
)
sleeve.modifiers.new("Rig", "ARMATURE").object = arm

for frame, p, s in [(1, 0, 0), (7, 1, 0), (13, 1, 1)]:
    root_bone = arm.pose.bones["Forearm"]
    root_bone.location = (0, 0, 0)
    pose(p, s)
    v = evaluate()
    lowest = v[pad][v[pad][:, 2].argmin()]
    if frame == 7:
        tree = mathutils.bvhtree.BVHTree.FromPolygons(
            v, [tuple(poly.vertices) for poly in mesh.polygons]
        )
        bake_ao(v, tree)
    root_bone.location = arm.data.bones[
        "Forearm"
    ].matrix_local.to_3x3().inverted() @ -Vector(lowest)
    root_bone.keyframe_insert("location", frame=frame)
    for bone in arm.pose.bones:
        bone.keyframe_insert("rotation_quaternion", frame=frame)
    bpy.context.view_layer.update()
# Comprueba también los fotogramas interpolados y las colisiones entre dedos.
polygons = [tuple(poly.vertices) for poly in mesh.polygons]
for frame in range(scene.frame_start, scene.frame_end + 1):
    scene.frame_set(frame)
    v = evaluate()
    nearest = v[:, 2].argmin()
    if nearest not in pad or abs(v[nearest, 2]) > 0.0003:
        raise ValueError(f"Se perdió el contacto con la yema en el cuadro {frame}")
    tree = mathutils.bvhtree.BVHTree.FromPolygons(v, polygons)
    if any(set(polygons[i]).isdisjoint(polygons[j]) for i, j in tree.overlap(tree)):
        raise ValueError(f"Se cruzan las superficies en el cuadro {frame}")
print("Verificadas 13 posiciones de la mano en Blender")
arm.animation_data.action.name = "Tocar"
scene.frame_set(7)
bpy.ops.export_scene.gltf(
    filepath=str(work / "poses.glb"),
    export_yup=False,
    export_format="GLB",
    export_animations=True,
    export_animation_mode="ACTIONS",
    export_frame_range=True,
    export_force_sampling=True,
    export_morph=False,
    export_vertex_color="ACTIVE",
    export_all_vertex_colors=False,
    export_skins=True,
    export_copyright="Mano derecha, esqueleto, pesos y piel de MakeHuman Community CC0. Adaptación para Bravío en Blender. https://github.com/makehumancommunity/mpfb2/blob/master/LICENSE.md",
)

# La compresión de geometría mantiene las formas y los datos de autoría.

packer = (
    root / "node_modules/.bin" / ("gltfpack.cmd" if os.name == "nt" else "gltfpack")
)
packed = work / "comprimida.glb"
subprocess.run(
    [
        str(packer),
        "-i",
        str(work / "poses.glb"),
        "-o",
        str(packed),
        "-cc",
        "-kn",
        "-km",
        "-vpf",
        "-vp",
        "16",
        "-vn",
        "12",
        "-vt",
        "14",
    ],
    check=True,
)


def header(path):
    raw = path.read_bytes()
    end = 20 + struct.unpack("<I", raw[12:16])[0]
    return raw, end, json.loads(raw[20:end])


raw, end, doc = header(packed)
doc["asset"]["copyright"] = header(work / "poses.glb")[2]["asset"]["copyright"]
encoded = json.dumps(doc, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
encoded += b" " * ((-len(encoded)) % 4)
chunk = raw[end:]
out.write_bytes(
    raw[:8]
    + struct.pack("<II", 20 + len(encoded) + len(chunk), len(encoded))
    + b"JSON"
    + encoded
    + chunk
)
