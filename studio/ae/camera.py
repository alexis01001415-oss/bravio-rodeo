"""Bravío / pase de cámara. Se ejecuta en Blender sobre una copia en memoria de bravio.blend."""
from math import pi, sin, cos, radians
from pathlib import Path
import bpy, os, sys
from mathutils import Vector, Quaternion

root = Path(__file__).resolve().parents[2]
out = root / 'tmp' / 'ae' / 'frames'
out.mkdir(exist_ok=True, parents=True)
scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.samples = 22
scene.cycles.use_denoising = True
scene.cycles.max_bounces = 4
scene.cycles.diffuse_bounces = 1
scene.cycles.glossy_bounces = 2
scene.render.use_persistent_data = True
try:
    prefs = bpy.context.preferences.addons['cycles'].preferences
    prefs.compute_device_type = 'OPTIX'
    prefs.refresh_devices()
    for d in prefs.devices:
        d.use = d.type == 'OPTIX' and '1660' not in d.name
        print(d.name, d.type, d.use)
    if any(d.use for d in prefs.devices):
        scene.cycles.device = 'GPU'
        scene.cycles.denoiser='OPTIX'
except Exception as exc:
    print('CPU', exc)
scene.render.resolution_x = 1600
scene.render.resolution_y = 900
scene.render.resolution_percentage = int(os.environ.get('SIZE','100'))
scene.render.fps = 24
scene.render.image_settings.file_format = 'PNG'
scene.render.image_settings.color_mode = 'RGB'
scene.render.image_settings.compression = 8
scene.view_settings.view_transform = 'AgX'
scene.view_settings.look = 'AgX - Medium High Contrast'
scene.world = bpy.data.worlds.new('Foro')
scene.world.color = (.009,.005,.003)
scene.render.film_transparent = False

def light(p, color, watt, size, t=(0,0,1), width=None):
    bpy.ops.object.light_add(type='AREA',location=p)
    l = bpy.context.object
    l.rotation_euler = (Vector(t)-l.location).to_track_quat('-Z','Y').to_euler()
    l.data.energy = watt
    l.data.color = color
    l.data.size = size
    if width:
        l.data.shape = 'RECTANGLE'
        l.data.size_y = width
    return l

light((-3.5,-2,4.5),(1,.78,.58),520,3)
light((2.5,2,3.9),(1,.31,.08),1350,2,width=.7)
light((-1,2,3.6),(1,.78,.50),440,1.4,width=.65)
light((2,-3,.9),(1,.07,.025),175,1.5,width=.4)
light((-3,-4,1.2),(.53,.65,1),110,2.1)
bpy.ops.mesh.primitive_plane_add(size=100, location=(0,0,-.018))
stage = bpy.context.object
mat = bpy.data.materials.new('Tarima')
mat.diffuse_color=(.025,.012,.009,1)
mat.metallic=.24
mat.roughness=.35
mat.use_nodes=True
p=mat.node_tree.nodes.get("Principled BSDF")
p.inputs["Base Color"].default_value=(.022,.012,.011,1)
p.inputs["Roughness"].default_value=.4
p.inputs["Metallic"].default_value=.26
stage.data.materials.append(mat)
scene.view_settings.exposure=-1.15

bpy.ops.object.camera_add()
cam=scene.camera=bpy.context.object
cam.rotation_mode='QUATERNION'
cam.data.dof.use_dof=True
cam.data.dof.aperture_blades=8
scene.frame_start=1
scene.frame_end=144
# [fotograma, distancia horizontal, azimut, altura, objetivo, óptica, giro, f]
marks=[
(1, 2.59, 20,1.61,(-.71,0,1.48),52,-4,5.2),
(22, 3.58, 41,2.03,(-.45,0,1.51),48,0,3.3),
(47, 4.78, 73,2.76,(-.02,0,1.36),44,4,4.5),
(73, 3.12,106,6.34,(0,0,.64),34,7,5.2),
(87, .38,117,10.3,(0,0,.24),28,1,6),
(103, 2,100,7.5,(0,0,.44),32,-4,5.6),
(129, 4.87,46,2.49,(-.14,0,1.37),51,1,3.1),
(144,3.58,30,1.86,(-.38,0,1.58),41,0,2.8),
]
for frame, radius, angle, height, target, lens, bank, fstop in marks:
    a=radians(angle)
    cam.location=(-radius*cos(a),-radius*sin(a),height)
    cam.rotation_quaternion=(Vector(target)-cam.location).to_track_quat('-Z','Y') @ Quaternion((0,0,1),radians(bank))
    cam.data.lens=lens
    cam.data.dof.focus_distance=(Vector(target)-cam.location).length
    cam.data.dof.aperture_fstop=fstop
    for obj,key in [(cam,'location'),(cam,'rotation_quaternion'),(cam.data,'lens'),(cam.data.dof,'focus_distance'),(cam.data.dof,'aperture_fstop')]:
        obj.keyframe_insert(data_path=key,frame=frame)
for frame in range(1,145):
    t=(frame-1)/143.
    s=sin(pi*t)**1.5
    for name in ['Toro','Montura']:
        ob=bpy.data.objects[name]
        ob.rotation_euler=tuple(map(radians,[s*6*sin(5*pi*t), -2+s*11*sin(7*pi*t), s*35*sin(4*pi*t)]))
        ob.keyframe_insert(data_path='rotation_euler',frame=frame)
scene.render.filepath=str(out/'rodeo-')
if '--' in sys.argv:
    for frame in sys.argv[sys.argv.index('--')+1:]:
        scene.frame_set(int(frame))
        scene.render.filepath=str(out.parent/('test'+frame+'.png'))
        bpy.ops.render.render(write_still=True)
else:
    bpy.ops.render.render(animation=True)
