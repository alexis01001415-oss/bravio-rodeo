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
scene.render.resolution_x=1600
scene.render.resolution_y=1152
scene.render.film_transparent=True
scene.render.image_settings.file_format='PNG'
scene.render.image_settings.color_mode='RGBA'
scene.cycles.use_denoising=True
scene.cycles.samples=40
if scene.cycles.device=='GPU':
    scene.cycles.denoiser='OPTIX'
scene.cycles.max_bounces=4
scene.view_settings.view_transform='AgX'
scene.view_settings.look='AgX - Medium High Contrast'
scene.world.use_nodes=True
scene.world.node_tree.nodes['Background'].inputs['Color'].default_value=(.165,.175,.2,1.)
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
lamp((-4,-2,6),418,(1,.87,.75),4.2)
lamp((3,1.84,4),635,(1,.85,.69),2.8)
lamp((-1,3,4.2),185,(1,.85,.71),3.4)
lamp((0,-4,1.8),121,(.78,.88,1),3.3)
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
def rock(x,y,z):
    bpy.data.objects['Rotor'].rotation_euler.z=radians(z)
    for name in ('Toro','Montura','Cabezal'):
        ob=bpy.data.objects[name]
        ob.rotation_euler=tuple(map(radians,[x,y,z]))
        if name!='Cabezal':
            ob.location=Vector((0,0,.82))+ob.rotation_euler.to_matrix()@Vector((0,0,.2))
rock(-3,5,27)
render((-2.28,-10.35,4.81),(0,0,.84),50,root/'public'/'3d'/'bravio.png')
if '--solo' in sys.argv:
    (root/'tmp'/'modelo').mkdir(exist_ok=True,parents=True)
    for ob in ['Inflable','BocinaL','BocinaR','Control']:
        bpy.data.objects[ob].hide_render=True
    rock(-5,-8,1)
    scene.render.resolution_y=1310
    # Deja margen para la esquina del patín más cercana a la cámara.
    render((-4.38,-4.71,2.52),(-.11,0,.936),74,root/'tmp'/'modelo'/'solo.png')
