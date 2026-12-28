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
pose("Middle", [-41, -85, -55], -2, 4)
pose("Ring", [-43, -83, -48], 3, 7)
pose("Pinky", [-37, -80, -51], 7, 11)
pose("Thumb", [-10, -3, 4], -4, -7)
bpy.context.view_layer.update()
view = Euler((math.radians(-14), 0, math.radians(13))).to_matrix()


def bone(finger, n):
    return rig.pose.bones["mixamorig:RightHand" + finger + str(n)]


def color_surface(mat, obj, rgba):
    attr = obj.data.color_attributes.new(name="Tono", type="BYTE_COLOR", domain="POINT")
    if not any(n.type == "VERTEX_COLOR" for n in mat.node_tree.nodes):
        color = mat.node_tree.nodes.new("ShaderNodeVertexColor")
        color.layer_name = attr.name
        shader = mat.node_tree.nodes.get("Principled BSDF")
        mat.node_tree.links.new(color.outputs["Color"], shader.inputs["Base Color"])
    attr.data.foreach_set("color", np.asarray(rgba, dtype=np.float32).flatten())


for o in parts:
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
            e for e in bm.edges if e.is_boundary and max(v.co.z for v in e.verts) < height + 0.00001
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
                if isinstance(e, bmesh.types.BMEdge) and all(v in verts for v in e.verts)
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
    dec.ratio = 0.14 if o == skin else 0.13
    bpy.ops.object.modifier_apply(modifier=dec.name)
    o.data.polygons.foreach_set("use_smooth", np.ones(len(o.data.polygons), dtype=np.bool_))
    if o.name.startswith("nail_thumb"):
        for v in o.data.vertices:
            v.co.y -= 0.0005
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
            return np.exp(-(((X - x) / a) ** 2) - ((Y - y) / b) ** 2 - ((Z - z) / c) ** 2)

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
                u, w, h = (verts.reshape(-1, 3) - np.asarray(b.head) * 1000).dot(local).T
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
        reds = 0.42 * blush
        for x, z in [(-27, 115), (-7, 121), (14, 116), (32, 104)]:
            reds += patch((x, -10, z), (13, 19, 17))
        reds += 0.75 * patch((-31, 22, 159), (12, 21, 7))
        reds += 0.95 * patch((-32, 53, 190), (16, 20, 15))
        reds += 0.9 * patch((-64, 15, 125), (21, 28, 14))
        reds += 0.8 * patch((12, 33, 153), (50, 19, 17))
        noise = 0.016 * np.random.default_rng(11).standard_normal(len(X))
        hue = 0.78 + 0.22 * np.clip((Z + 30) / 120, 0, 1) + noise - 0.125 * folds
        rgb = np.stack(
            [
                hue * 0.60 - 0.028 * reds,
                hue * 0.322 - 0.091 * reds,
                hue * 0.214 - 0.055 * reds,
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
            samples.append(Vector((r * math.sin(phi), r * math.cos(phi), math.sqrt(1 - r * r))))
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
                np.array([0.714, 0.36, 0.325])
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
    export_skins=False,
    export_copyright=gltf["asset"]["copyright"],
)

# El exportador produce colores en coma flotante. En el GLB final, usar
# RGBA8 lineal normalizado y alineado para que Three.js lo lea sin extensiones.
blob = draft.read_bytes()
start = 20 + struct.unpack_from("<I", blob, 12)[0]
scene = json.loads(blob[20:start])
colors = {}
for mesh in scene["meshes"]:
    for prim in mesh["primitives"]:
        accessor = scene["accessors"][prim["attributes"]["COLOR_0"]]
        colors[accessor["bufferView"]] = accessor
binary = bytearray()
for idx, v in enumerate(scene["bufferViews"]):
    offset = start + 8 + v.get("byteOffset", 0)
    part = blob[offset : offset + v["byteLength"]]
    if idx in colors:
        spec = colors[idx]
        assert spec["type"] == "VEC3" and spec["componentType"] == 5126
        raw = np.frombuffer(part, dtype="<f4").reshape((-1, 3))
        attr = np.full((len(raw), 4), 255, dtype=np.uint8)
        attr[:, :3] = np.round(np.clip(raw, 0, 1) * 255)
        part = attr.tobytes()
        spec.update(componentType=5121, normalized=True, type="VEC4")
    v.update(byteOffset=len(binary), byteLength=len(part))
    binary.extend(part)
    binary.extend(bytes(-len(part) % 4))
scene["buffers"][0]["byteLength"] = len(binary)
description = json.dumps(scene, separators=(",", ":")).encode()
description += b" " * (-len(description) % 4)
head = struct.pack(
    "<4sIII4s", b"glTF", 2, 28 + len(description) + len(binary), len(description), b"JSON"
)
out.write_bytes(head + description + struct.pack("<I4s", len(binary), b"BIN\x00") + binary)
print(out, out.stat().st_size, "bytes")
