"""Genera la lámina PNG de respaldo. Ejecutar con bravio.blend abierto.
blender --background studio/blender/bravio.blend --python studio/blender/render.py
"""
import bpy
from mathutils import Vector
from pathlib import Path
from math import radians
import sys
root=Path(__file__).resolve().parents[2]
scene=bpy.context.scene
scene.render.engine='CYCLES'
prefs=bpy.context.preferences.addons['cycles'].preferences
prefs.refresh_devices()
if any(d.type=='OPTIX' for d in prefs.devices):
    prefs.compute_device_type='OPTIX'
    for d in prefs.devices:
        d.use=d.type=='OPTIX'
    scene.cycles.device='GPU'
scene.render.resolution_percentage=100
scene.render.resolution_x=1500
scene.render.resolution_y=1080
scene.render.film_transparent=True
scene.render.image_settings.file_format='PNG'
scene.render.image_settings.color_mode='RGBA'
scene.cycles.use_denoising=True
scene.cycles.samples=24
scene.cycles.max_bounces=4
scene.view_settings.view_transform='AgX'
scene.view_settings.look='AgX - Medium High Contrast'
scene.world.use_nodes=True
scene.world.node_tree.nodes['Background'].inputs['Color'].default_value=(.25,.217,.2,1.)
def lamp(pos,energy,color,size):
    light=bpy.data.lights.new('Estudio','AREA')
    light.energy=energy
    light.shape='DISK'
    light.color=color
    light.size=size
    ob=bpy.data.objects.new('Estudio',light)
    scene.collection.objects.link(ob)
    ob.location=pos
    ob.rotation_euler=(Vector((0,0,1.14))-ob.location).to_track_quat('-Z','Y').to_euler()
lamp((-4,-2,6),467,(1,.87,.72),4.6)
lamp((3,1.84,4),760,(1,.85,.69),2.95)
lamp((-1,3,4.2),210,(1,.85,.71),3.4)
lamp((0,-4,1.8),149,(.78,.88,1),3.3)
bpy.ops.mesh.primitive_plane_add(size=24, location=(0,0,-.003))
bpy.context.object.is_shadow_catcher=True
def render(pos,focus,lens,path):
    scene.camera=bpy.data.objects.new('Cámara',bpy.data.cameras.new('Cámara'))
    scene.collection.objects.link(scene.camera)
    scene.camera.location=pos
    scene.camera.rotation_euler=(Vector(focus)-scene.camera.location).to_track_quat('-Z','Y').to_euler()
    scene.camera.data.lens=lens
    scene.render.filepath=str(path)
    bpy.ops.render.render(write_still=True)
for name in ('Toro','Montura'):
    bpy.data.objects[name].rotation_euler=(radians(2),radians(6),radians(17))
render((-3.45,-8.4,4.64),(.05,0,.73),52,root/'public'/'3d'/'bravio.png')
if '--solo' in sys.argv:
    (root/'tmp'/'modelo').mkdir(exist_ok=True,parents=True)
    for ob in ['Inflable','BocinaL','BocinaR','Control']:
        bpy.data.objects[ob].hide_render=True
    for name in ('Toro','Montura'):
        bpy.data.objects[name].rotation_euler=(radians(-5),radians(-8),radians(1))
    scene.render.resolution_y=1330
    render((-4.82,-4.44,2.52),(-.19,0,1.09),80,root/'tmp'/'modelo'/'solo.png')
