"""En Blender con bravio.blend abierto, ejecutar con el directorio del proyecto como root."""
import bpy
from pathlib import Path
from mathutils import Vector
import json

def fabricar_anclas(root):
    toro = bpy.context.scene.objects['Toro']
    mesh = toro.data
    eyes = {i for i, mat in enumerate(mesh.materials) if mat.name.startswith('Cristal')}
    vertices = {v for p in mesh.polygons if p.material_index in eyes for v in p.vertices}
    anchors = []
    for side in (-1, 1):
        # Frente de la córnea. Encuentra la superficie real con la normal del iris.
        axis = Vector((-.7926, -side * .5801, .188)).normalized()
        eye = [mesh.vertices[v].co for v in vertices if mesh.vertices[v].co.y * side < 0]
        center = sum(eye, Vector()) / len(eye)
        tip = max(axis.dot(v-center) for v in eye)
        surface = center + axis * (tip + .003)
        loc = tuple(round(n,6) for n in (surface.x,surface.z,-surface.y))
        anchors.append(loc)
        name = 'Destello.' + ('I' if side < 0 else 'D')
        obj = bpy.data.objects.get(name)
        if not obj:
            obj = bpy.data.objects.new(name,None)
            bpy.context.scene.collection.objects.link(obj)
        obj.parent = toro
        obj.location = surface
        obj.empty_display_type = 'CIRCLE'
        obj.empty_display_size = .012
        obj.rotation_euler = axis.to_track_quat('Z','Y').to_euler()
    path = Path(root) / 'src' / 'pupilas.json'
    path.write_text(json.dumps(anchors)+'\n',encoding='utf-8')
    print(anchors)

if __name__ == '__main__':
    fabricar_anclas(Path(bpy.data.filepath).parents[2])
