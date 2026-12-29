"""Reenlaza el avatar a su postura sentada para exportar una piel glTF estándar."""

import bpy
from mathutils import Matrix, Vector


def snapshot(rig, transform):
    # Las coordenadas pasan de cm a m una sola vez. Quitar la escala del
    # FBX evita deformaciones de la piel al interpolar las rotaciones.
    matrices = {}
    for bone in rig.pose.bones:
        mat = transform @ bone.matrix
        matrices[bone.name] = Matrix.LocRotScale(mat.translation, mat.to_quaternion(), None)
    return matrices


def animate(mesh, rig, source, bind, frames, prefix, actor):
    scene = bpy.context.scene
    scene.frame_start = 0
    scene.frame_end = len(frames) - 1
    scene.render.fps = 24
    # Los siete FBX usan Bip01. El mezclador de Three enlaza cada canal por
    # nombre de hueso, por lo que los demás actores necesitan su propio prefijo.
    def unique(label):
        return label if actor == "Jinete" else actor + " " + label.removeprefix(prefix)

    parent = bpy.data.objects.new(actor, None)
    scene.collection.objects.link(parent)
    parent.location = mesh.location.copy()
    data = bpy.data.armatures.new("Rig_" + actor)
    skeleton = bpy.data.objects.new("Rig_" + actor, data)
    scene.collection.objects.link(skeleton)
    skeleton.parent = parent
    mesh.parent = skeleton
    mesh.location = Vector((0, 0, 0))
    # Volver a pesar desde la pose sentada preserva el volumen de los muslos
    # al abrir las piernas. Todas las superficies comparten este esqueleto.
    bpy.context.view_layer.objects.active = skeleton
    bpy.ops.object.mode_set(mode="EDIT")
    parents = {}
    for b in rig.pose.bones:
        if b.name not in source.vertex_groups:
            continue
        label = b.name
        bone = data.edit_bones.new(unique(label))
        bone.tail = (0, 0.07, 0)
        bone.matrix = bind[label]
        ancestor = b.parent
        while ancestor and ancestor.name not in parents:
            ancestor = ancestor.parent
        parents[label] = ancestor.name if ancestor else None
        if ancestor:
            bone.parent = data.edit_bones[unique(ancestor.name)]
    bpy.ops.object.mode_set(mode="OBJECT")
    groups = [mesh.vertex_groups.new(name=unique(g.name)) for g in source.vertex_groups]
    for v in source.data.vertices:
        for g in v.groups:
            groups[g.group].add([v.index], g.weight, "REPLACE")
    mesh.vertex_groups[unique(prefix + "Head")].add(
        list(range(len(source.data.vertices), len(mesh.data.vertices))), 1.0, "REPLACE"
    )
    mesh.modifiers.new("Monta", "ARMATURE").object = skeleton
    for label, ancestor in parents.items():

        def local(frame, ancestor=ancestor, label=label):
            return frame[ancestor].inverted() @ frame[label] if ancestor else frame[label]

        origin = local(bind).inverted()
        bone = skeleton.pose.bones[unique(label)]
        transforms = [origin @ local(frame) for frame in frames]
        translate = any(m.translation.length > 1e-5 for m in transforms)
        rotate = any(abs(m.to_quaternion().w) < 0.9999999 for m in transforms)
        previous = None
        for i, mat in enumerate(transforms):
            if translate:
                bone.location = mat.translation
                bone.keyframe_insert(data_path="location", frame=i)
            if rotate:
                q = mat.to_quaternion()
                if previous and q.dot(previous) < 0:
                    q.negate()
                bone.rotation_quaternion = q
                bone.keyframe_insert(data_path="rotation_quaternion", frame=i)
                previous = q
    skeleton.animation_data.action.name = "Gesto_" + actor
    scene.frame_set(0)
