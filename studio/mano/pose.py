"""Posar el índice derecho y extender el antebrazo para el plano del teléfono."""

import hashlib
import json
import math
import struct
from pathlib import Path

import bmesh
import bpy
import numpy as np
from mathutils import Euler, Matrix, Vector

root = Path(__file__).resolve().parents[2]
work = root / "tmp/dedo"
out = root / "public/3d/mano.glb"
# Blender 5.1 no importa la animación de morphs vacíos. Mantener el rig.
data = (work / "model.glb").read_bytes()
if (
    hashlib.sha256(data).hexdigest()
    != "945e7e477c3a1f0a3c3aa2df2a1f4e1db22e0efbab6d6092973807236fcc3cfb"
):
    raise ValueError("Se requiere la versión de la mano indicada en README.md")
end = 20 + struct.unpack("<I", data[12:16])[0]
gltf = json.loads(data[20:end])
gltf.pop("animations", None)
j = json.dumps(gltf, separators=(",", ":")).encode()
(work / "base.glb").write_bytes(data[:20] + j.ljust(end - 20) + data[end:])
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(work / "base.glb"), bone_heuristic="BLENDER")
rig = bpy.data.objects["hand_rig"]
skin = bpy.data.objects["hand_skin"]
parts = [skin] + [o for o in bpy.data.objects if o.name.startswith("nail_")]


def rotate(name, x=0, y=0, z=0):
    b = rig.pose.bones[name]
    b.rotation_mode = "XYZ"
    b.rotation_euler = tuple(math.radians(v) for v in (x, y, z))


def pose(name, angles, twist=0, spread=0):
    for i, x in enumerate(angles):
        rotate(
            "mixamorig:RightHand" + name + str(i + 1),
            x,
            twist if i == 0 else 0,
            spread if i == 0 else 0,
        )
        if i:
            joint = (("MCP", "IP") if name == "Thumb" else ("PIP", "DIP"))[i - 1]
            rotate(f"DEF_{name}_{joint}_volume", x * 0.51)


pose("Index", [-33, 9, 18], 0, 1)
pose("Middle", [-39, -88, -50], -4, 6)
pose("Ring", [-40, -81, -51], 3, 9)
pose("Pinky", [-35, -80, -51], 6, 12)
pose("Thumb", [-27, -8, 9], -42, 6)
bpy.context.view_layer.update()
view = Euler((math.radians(-14), 0, math.radians(13))).to_matrix()


def bone(finger, n):
    return rig.pose.bones["mixamorig:RightHand" + finger + str(n)]


def project_skin(obj):
    rest = obj.data.attributes.new(name="RestHand", type="FLOAT_VECTOR", domain="POINT")
    coords = np.empty(len(obj.data.vertices) * 3, dtype=np.float32)
    obj.data.vertices.foreach_get("co", coords)
    rest.data.foreach_set("vector", coords)


def photograph_uv(obj):
    # Lanzar la textura sobre la posición de reposo, antes de flexionar las falanges.
    mesh = obj.data
    coords = np.empty(len(mesh.vertices) * 3, dtype=np.float32)
    mesh.attributes["RestHand"].data.foreach_get("vector", coords)
    x, _y, z = (coords.reshape(-1, 3) * 1000).T
    vertices = np.asarray([v.co[:] for v in mesh.vertices]) * 1000
    if obj == skin:
        sleeve = vertices[:, 2] < 16.4
        z[sleeve] = vertices[sleeve, 2]
        x[sleeve] = vertices[sleeve, 0]

    # Centros y anchos medidos en los segmentos del dorso y el antebrazo.
    def mix(t):
        t = t.clip(0, 1)
        return t * t * (3 - 2 * t)

    def lerp(keys):
        return np.interp(z, *np.array(keys).T)

    a = lerp(
        [
            (-200, 250),
            (-35, 250),
            (0, 260),
            (35, 291),
            (65, 301),
            (120, 316),
            (160, 310),
        ]
    )
    b = lerp(
        [
            (-200, 2.45),
            (-50, 3.7),
            (0, 4.1),
            (36, 4.45),
            (70, 3.95),
            (110, 4.1),
            (145, 4.4),
        ]
    )
    U = a - b * x
    V = (
        lerp(
            [
                (-200, 861),
                (-170, 920),
                (-135, 824),
                (-104, 930),
                (-68, 830),
                (-34, 929),
                (0, 839),
                (36, 751),
                (68, 610),
                (115, 463),
                (145, 326),
            ]
        )
        + 0.24 * x
    )
    U = np.clip(
        U,
        lerp([(-200, 160), (-35, 155), (0, 165), (70, 153), (130, 143)]),
        lerp([(-200, 345), (-35, 356), (0, 368), (50, 423), (130, 465)]),
    )
    # Articulaciones y falanges, de la base a la punta. El orden de la tabla es
    # altura en milímetros, centro X, y coordenadas u,v y escala de la fotografía.
    fingers = [
        (
            x < -42,
            [
                (68, -49, 522, 603, 2.7),
                (88, -53, 562, 550, 3.6),
                (115, -68, 602, 475, 3.5),
                (136, -73, 631, 425, 2.6),
            ],
        ),
        (
            (x >= -42) & (x < -18),
            [
                (115, -27, 427, 469, 3.65),
                (137, -29, 429, 384, 3.95),
                (164, -32, 431, 266, 4.45),
                (188, -34, 433, 169, 3.55),
                (206, -35, 433, 133, 3.3),
            ],
        ),
        (
            (x >= -18) & (x < 4),
            [
                (121, -7, 313, 460, 4.2),
                (140, -6, 312, 374, 4.2),
                (174, -5, 309, 250, 4.4),
                (199, -5, 307, 134, 3.7),
                (222, -4, 309, 98, 3.1),
            ],
        ),
        (
            (x >= 4) & (x < 29.5),
            [
                (116, 14, 233, 483, 4.2),
                (140, 16, 223, 381, 4.0),
                (164, 18, 220, 286, 3.9),
                (188, 20, 223, 178, 3.35),
                (210, 22, 220, 137, 3.12),
            ],
        ),
        (
            (x >= 29.5),
            [
                (104, 32, 162, 485, 3.1),
                (129, 38, 135, 416, 3.7),
                (145, 41, 119, 365, 3.7),
                (164, 46, 99, 290, 3.45),
                (181, 49, 87, 248, 2.85),
            ],
        ),
    ]
    for k, (mask, points) in enumerate(fingers):
        levels, center, iu, iv, scale = np.array(points).T

        def val(n, heights=levels):
            return np.interp(z, heights, n)

        if k == 0:
            mask = (x < -43) | ((x < -42) & (z < 119))
        elif k == 1:
            mask = (x >= -43) & (x < -18)
        t = mix((z - levels[0] + 6) / (levels[1] - levels[0] + 6)) * mask
        dx = (x - val(center)) * val(scale)
        u = val(iu) - dx
        v = val(iv) + dx * [0.4, 0.04, 0.0, -0.07, -0.29][k]
        if k == 0:
            t *= mix((-x - 41) / 11)
            u = u.clip(514, 641)
        U += t * (u - U)
        V += t * (v - V)
    if obj != skin:
        # Toma el lecho ungueal de la propia fotografía. Los bordes se
        # diferencian por material y por la luz que recibe la curvatura.
        u0 = (x - x.min()) / (x.max() - x.min())
        v0 = (z - z.min()) / (z.max() - z.min())
        U = 444 - 34 * u0
        V = 123 - v0 * 37
    photo = np.column_stack(
        [U / (2490 * 1536 / 5313), 1 - V / (3296 * 1536 / 5313)]
    ).astype(np.float32)
    uv = mesh.uv_layers.new(name="Foto")
    idx = np.empty(len(mesh.loops), dtype=np.int32)
    mesh.loops.foreach_get("vertex_index", idx)
    uv.data.foreach_set("uv", photo[idx].ravel())
    mesh.attributes.remove(mesh.attributes["RestHand"])
    mesh.update()


def color_surface(mat, obj, rgba):
    attr = obj.data.color_attributes.new(name="Tono", type="BYTE_COLOR", domain="POINT")
    if not any(n.type == "TEX_IMAGE" for n in mat.node_tree.nodes):
        shader = mat.node_tree.nodes.get("Principled BSDF")
        texture = mat.node_tree.nodes.new("ShaderNodeTexImage")
        texture.image = bpy.data.images.load(
            str(work / "piel.jpg"), check_existing=True
        )
        mat.node_tree.links.new(texture.outputs[0], shader.inputs["Base Color"])
    attr.data.foreach_set("color", np.asarray(rgba, dtype=np.float32).flatten())


for o in parts:
    project_skin(o)
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.modifier_apply(modifier=o.modifiers[0].name)
    o.parent = None
    while len(o.data.uv_layers):
        o.data.uv_layers.remove(o.data.uv_layers[0])
    bpy.ops.mesh.customdata_custom_splitnormals_clear()
    while o.data.color_attributes:
        o.data.color_attributes.remove(o.data.color_attributes[0])
    bm = bmesh.new()
    bm.from_mesh(o.data)
    bmesh.ops.remove_doubles(bm, verts=list(bm.verts), dist=0.000001)
    if o == skin:
        height = 0.0163
        bmesh.ops.bisect_plane(
            bm,
            geom=list(bm.verts) + list(bm.edges) + list(bm.faces),
            dist=0.000001,
            plane_co=Vector((0, 0, height)),
            plane_no=Vector((0, 0, 1)),
            clear_inner=True,
        )
        rim = [
            e
            for e in bm.edges
            if e.is_boundary and max(v.co.z for v in e.verts) < height + 0.00001
        ]
        # Expandir la sección de la muñeca hasta la parte ancha del antebrazo.
        last = (1, 1)
        for i in range(1, 25):
            t = i / 24
            width = 1 + 0.80 * (math.sin(1.83 * t) ** 1.5)
            depth = 1 + 1.25 * (math.sin(1.76 * t) ** 1.5)
            extruded = bmesh.ops.extrude_edge_only(bm, edges=rim)["geom"]
            verts = {v for v in extruded if isinstance(v, bmesh.types.BMVert)}
            rim = [
                e
                for e in extruded
                if isinstance(e, bmesh.types.BMEdge)
                and all(v in verts for v in e.verts)
            ]
            for v in verts:
                v.co.x *= width / last[0]
                v.co.y *= depth / last[1]
                v.co.z = height - t * 0.208
            last = (width, depth)
        bmesh.ops.holes_fill(bm, edges=rim)
        bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
    bm.to_mesh(o.data)
    bm.free()
    if o == skin:
        sm = o.modifiers.new("Unir pliegues", "SMOOTH")
        sm.factor = 0.54
        sm.iterations = 8
        bpy.ops.object.modifier_apply(modifier=sm.name)
    dec = o.modifiers.new("Simplificar", "DECIMATE")
    dec.ratio = 0.16 if o == skin else 0.13
    bpy.ops.object.modifier_apply(modifier=dec.name)
    o.data.polygons.foreach_set(
        "use_smooth", np.ones(len(o.data.polygons), dtype=np.bool_)
    )
    if o.name.startswith("nail_thumb"):
        for v in o.data.vertices:
            v.co.y -= 0.00095
    if o == skin:
        vs = o.data.vertices
        verts = np.empty(len(vs) * 3, dtype=np.float32)
        vs.foreach_get("co", verts)
        X, Y, Z = verts.reshape(-1, 3).T
        X *= 1000
        Y *= 1000
        Z *= 1000

        def patch(center, radius, X=X, Y=Y, Z=Z):
            x, y, z = center
            a, b, c = radius
            return np.exp(
                -(((X - x) / a) ** 2) - ((Y - y) / b) ** 2 - ((Z - z) / c) ** 2
            )

        for x, z in [(-27, 115), (-7, 121), (14, 116), (32, 104)]:
            Y -= 4.6 * patch((x, -10, z - 3), (10, 12, 15))
            Y -= 2.1 * patch((x * Z / z, -10, 80), (5, 17, 34))
        X *= 1 + 0.055 * np.exp(-(((Z - 94) / 27) ** 2))
        Y -= 1.7 * patch((-22, -11, 23), (7, 20, 11))
        Y -= 2.2 * patch((23, -11, 27), (7, 20, 11))
        Y -= 0.9 * patch((-10, -16, 38), (3, 10, 41))
        Y -= 0.7 * patch((12, -16, 45), (4, 12, 50))
        # Pliegues dorsales sobre las articulaciones interfalángicas.
        folds = np.zeros_like(X)
        blush = np.zeros_like(X)
        for name in ("Index", "Thumb", "Middle", "Ring", "Pinky"):
            for number in (2, 3):
                a = bone(name, number - 1)
                b = bone(name, number)
                local = np.asarray((a.matrix.to_3x3() + b.matrix.to_3x3()) * 0.5)
                u, w, h = (
                    (verts.reshape(-1, 3) - np.asarray(b.head) * 1000).dot(local).T
                )
                region = np.exp(-((u / 6) ** 2) - ((h - 7) / 4.5) ** 2) * np.clip(
                    (Z - 113) / 21, 0, 1
                )
                blush += region * np.exp(-((w / 6) ** 2))
                stripe = w + 0.04 * u * u + 0.45 * np.sin(u * 0.55)
                weight = region * (
                    np.exp(-((stripe / 0.85) ** 2))
                    + 0.7 * np.exp(-(((stripe - 2.1) / 0.65) ** 2))
                    + 0.45 * np.exp(-(((stripe + 1.9) / 0.6) ** 2))
                )
                folds += weight
                Y += weight * 0.17
        X *= 0.001
        Y *= 0.001
        Z *= 0.001
        vs.foreach_set("co", verts)
        o.data.update()
    photograph_uv(o)
    o.data.transform(view.to_4x4())

for mat in bpy.data.materials:
    if not mat.node_tree:
        continue
    for n in list(mat.node_tree.nodes):
        if n.type not in ("OUTPUT_MATERIAL", "BSDF_PRINCIPLED"):
            mat.node_tree.nodes.remove(n)
    base = mat.node_tree.nodes.get("Principled BSDF")
    if not base:
        continue
    mat.use_backface_culling = True
    if mat.name.startswith("Skin"):
        base.inputs["Base Color"].default_value = (0.684, 0.347, 0.224, 1)
        base.inputs["Roughness"].default_value = 0.59
        X *= 1000
        Y *= 1000
        Z *= 1000
        reds = 0.23 * blush
        for x, z in [(-27, 115), (-7, 121), (14, 116), (32, 104)]:
            reds += patch((x, -10, z), (13, 19, 17))
        reds += 0.75 * patch((-31, 22, 159), (12, 21, 7))
        reds += 0.95 * patch((-32, 53, 190), (16, 20, 15))
        reds += 0.9 * patch((-64, 15, 125), (21, 28, 14))
        reds += 0.8 * patch((12, 33, 153), (50, 19, 17))
        noise = 0.016 * np.random.default_rng(11).standard_normal(len(X))
        hue = 0.81 + 0.19 * np.clip((Z + 30) / 120, 0, 1) + noise - 0.125 * folds
        hue *= 1 - 0.49 * np.exp(-(((Z - 18) / 12.2) ** 6))
        rgb = np.stack(
            [
                hue * 0.96 - 0.03 * reds,
                hue * 0.99 - 0.067 * reds,
                hue * 0.99 - 0.078 * reds,
                np.ones(len(X)),
            ],
            axis=1,
        ).astype(np.float32)
        # Oclusión ambiental horneada por vértice para usar la mano sin mapa de sombras.
        from mathutils.bvhtree import BVHTree

        accel = BVHTree.FromPolygons(
            [v.co.copy() for v in vs], [list(p.vertices) for p in skin.data.polygons]
        )
        samples = []
        count = 48
        for i in range(count):
            phi = i * 2.399963
            r = math.sqrt((i + 0.5) / count)
            samples.append(
                Vector((r * math.sin(phi), r * math.cos(phi), math.sqrt(1 - r * r)))
            )
        for i, v in enumerate(vs):
            if Z[i] < 10:
                continue
            n = v.normal
            rot = n.to_track_quat("Z", "Y")
            dv = 0
            p = v.co + n * 0.00018
            for dr in samples:
                d = accel.ray_cast(p, rot @ dr, 0.035)[3]
                if d is not None:
                    dv += 0.45 + 0.55 * math.exp(-d / 0.013)
            occlusion = min(0.82, dv / count)
            rgb[i, :3] *= np.array(
                [1 - occlusion * 0.98, 1 - occlusion * 1.11, 1 - occlusion * 1.14]
            )
        color_surface(mat, skin, rgb)
    elif mat.name.startswith("Nail plate"):
        base.inputs["Coat Weight"].default_value = 0
        base.inputs["Coat Roughness"].default_value = 0.03
        base.inputs["Roughness"].default_value = 0.42
        for o in parts[1:]:
            o.data.materials.clear()
            o.data.materials.append(mat)
            finger = o.name.split("_")[1].capitalize()
            phalanx = bone("Pinky" if finger == "Little" else finger, 3)
            nail = np.asarray([v.co[:] for v in o.data.vertices])
            mm = nail.dot(np.asarray(view @ phalanx.matrix.to_3x3())) * 1000
            u, w, _ = mm.T
            u = u - (u.min() + u.max()) / 2
            dist = w.max() - w - 0.035 * u * u
            tip = np.clip((1.75 - dist) / 0.87, 0, 1)
            moon = np.clip((1.9 - (w - w.min()) - 0.087 * u * u) / 1.1, 0, 1)
            tone = (
                np.array([0.80, 0.72, 0.74])
                + np.outer(tip, [0.09, 0.25, 0.16])
                + np.outer(moon, [0.03, 0.105, 0.085])
            )
            color_surface(mat, o, np.column_stack([tone, np.ones(len(nail))]))
bpy.ops.object.select_all(action="DESELECT")
for o in parts[1:]:
    o.select_set(True)
bpy.context.view_layer.objects.active = parts[1]
bpy.ops.object.join()
parts = parts[:2]
parts[1].name = "Uñas"
parts[1].data.name = "Uñas"
skin.name = "Mano derecha"


# Tira de cuero pespunteado. La sección sigue el perímetro de la muñeca.
def strap():
    coords, faces, tones = [], [], []

    def point(theta, z, depth):
        return (
            np.array(
                [
                    math.sin(theta) * (26.2 + depth),
                    1.3 - math.cos(theta) * (17.6 + depth),
                    z + 1.65 * math.sin(theta),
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

    base = (0.12, 0.034, 0.012)
    section = [
        (10, -1, 0.32),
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
    ]
    strip(64, section, base, 0, math.tau)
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
    for theta in [-0.73, 0.0, 0.73]:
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
                        theta + radius * math.cos(r) / 28,
                        18.25 + radius * math.sin(r),
                        depth,
                    )
                )
                tones.append([*dye, 1])
                if k:
                    here = len(coords) - 1
                    nxt = here + 1 if i < 17 else here - 17
                    faces.append((here - 18, nxt - 18, nxt, here))
    mesh = bpy.data.meshes.new("Correa")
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
    mat = bpy.data.materials.new("Cuero")
    if not mat.node_tree:
        mat.use_nodes = True
    color = mat.node_tree.nodes.new("ShaderNodeVertexColor")
    color.layer_name = attr.name
    shader = mat.node_tree.nodes.get("Principled BSDF")
    mat.node_tree.links.new(color.outputs["Color"], shader.inputs["Base Color"])
    shader.inputs["Roughness"].default_value = 0.45
    mesh.materials.append(mat)
    mesh.transform(view.to_4x4())
    o = bpy.data.objects.new("Pulsera", mesh)
    bpy.context.collection.objects.link(o)
    return o


parts.append(strap())

crests = [v.co.copy() for v in skin.data.vertices if v.co.z > 0.144 and v.co.x < -0.014]
pad = max(crests, key=lambda v: v.y)

bpy.ops.object.select_all(action="DESELECT")
for o in parts:
    o.select_set(True)
    o.data.transform(Matrix.Translation(-pad))
    assert max(v.co.y for v in o.data.vertices) < 1e-6, "La mano atraviesa la pantalla"
draft = work / "sin_comprimir.glb"
bpy.ops.export_scene.gltf(
    filepath=str(draft),
    use_selection=True,
    export_format="GLB",
    export_animations=False,
    export_vertex_color="ACTIVE",
    export_all_vertex_colors=False,
    export_skins=False,
    export_copyright="Mesh CC0 from WillItBlender https://willitblender.dev/assets/1fda09d0-bcdd-4696-a555-aff3022443ea. UV mapping and adapted texture from “Hand male both sides” by Sciencia58 (2021), https://commons.wikimedia.org/wiki/File:Hand_male_both_sides.jpg. Adapted asset licensed under CC BY-SA 4.0, https://creativecommons.org/licenses/by-sa/4.0/",
)

out.write_bytes(draft.read_bytes())
