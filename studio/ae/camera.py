"""Bravío / La fiesta en el patio. No se guarda ningún cambio en el .blend de producto."""
from math import tau, sin, cos, radians
from pathlib import Path
import bpy, os, sys
from mathutils import Vector, Quaternion, Euler

root = Path(__file__).resolve().parents[2]

out = root / 'tmp' / 'ae' / 'frames'
out.mkdir(exist_ok=True, parents=True)
scene = bpy.context.scene
scene.render.engine='CYCLES'
scene.cycles.samples=int(os.getenv('SAMPLES','13'))
scene.cycles.use_denoising=True
scene.cycles.max_bounces=4
scene.cycles.diffuse_bounces=2
scene.cycles.glossy_bounces=2
scene.cycles.volume_bounces=0
scene.cycles.transparent_max_bounces=4
scene.cycles.sample_clamp_indirect=5
scene.render.use_persistent_data=True
scene.render.use_motion_blur=True
scene.render.motion_blur_shutter=.30
try:
    prefs=bpy.context.preferences.addons['cycles'].preferences
    prefs.compute_device_type='OPTIX'
    prefs.refresh_devices()
    for d in prefs.devices:
        d.use=d.type=='OPTIX'
    if any(d.use for d in prefs.devices):
        scene.cycles.device='GPU'
        scene.cycles.denoiser='OPTIX'
        scene.render.compositor_device='GPU'
except Exception as exc:
    print('CPU',exc)
scene.render.resolution_x=1920
scene.render.resolution_y=1080
scene.render.resolution_percentage=int(os.environ.get('SIZE','100'))
scene.render.fps=24
scene.render.image_settings.file_format='PNG'
scene.render.image_settings.color_mode='RGB'
scene.render.image_settings.compression=8
scene.view_settings.view_transform='AgX'
scene.view_settings.look='AgX - Medium High Contrast'


sys.path.insert(0,str(Path(__file__).resolve().parent))
from patio import build

scene.view_settings.exposure=.13
scene.render.film_transparent=False
scene.frame_start=1
scene.frame_end=144
V=Vector
build(scene)
camera=bpy.data.cameras.new('Teléfono · principal')
cam=scene.camera=bpy.data.objects.new('Cámara en mano',camera)
scene.collection.objects.link(cam)
cam.rotation_mode='QUATERNION'
camera.dof.use_dof=True
camera.dof.aperture_blades=9
camera.dof.aperture_fstop=6.2
pivot=V((0,0,.82))
def motor(frame, roll,pitch,yaw):
    # Rotor, cardán y lomo comparten pivote. El chasis permanece fijo.
    rotation=Euler(tuple(map(radians,[roll,pitch,yaw])),'XYZ')
    for name in ['Rotor','Toro','Montura','Cabezal']:
        ob=bpy.data.objects[name]
        ob.rotation_mode='XYZ'
        if name=='Rotor':
            ob.rotation_euler.z=rotation.z
        else:
            ob.rotation_euler=rotation
        if name in ['Toro','Montura']:
            ob.location=pivot+rotation.to_matrix()@V((0,0,.2))
            ob.keyframe_insert(data_path='location',frame=frame)
        ob.keyframe_insert(data_path='rotation_euler',frame=frame)

prev_rot=None
def shot(frame,pos,interest,lens,bank=0):
    global prev_rot
    cam.location=V(pos)
    rot=(V(interest)-cam.location).to_track_quat('-Z','Y') @ Quaternion((0,0,1),radians(bank))
    if prev_rot and rot.dot(prev_rot)<0:
        rot.negate()
    prev_rot=rot
    cam.rotation_quaternion=rot
    camera.lens=lens
    camera.dof.focus_distance=(V(interest)-cam.location).length
    for obj,key in [(cam,'location'),(cam,'rotation_quaternion'),(camera,'lens'),(camera,'dof.focus_distance')]:
        obj.keyframe_insert(data_path=key,frame=frame)

def fade(v):
    v=max(0.,min(v,1.))
    return v*v*(3-2*v)

def take():
    # Pasos al frente y un ajuste de encuadre al llegar al borde de la pista.
    for i in range(144):
        t=i/24
        u=i/143
        w=tau*(t*.96+.047*sin(t*2.16))
        step=.17+.83*(1-fade((u-.63)/.32))
        travel=.18*u+.82*fade(u/.95)
        aim=fade((u-.36)/.49)
        x=-.79+.73*travel+.079*sin(2.32*t)+step*.034*sin(w)
        y=-6.56+3.11*travel+.05*sin(3.82*t)+step*.013*sin(2*w)
        z=1.806+step*(.021*cos(2*w)+.009*sin(w))+.053*aim+.018*cos(3.34*t)
        tx=-.148-.244*aim+.033*cos(t*2.57)+.005*sin(22*t)
        ty=-.08-.024*sin(t*1.87)
        tz=1.21+.19*aim+.032*sin(3.71*t)+.006*cos(13.58*t)
        bank=.76*sin(2.74*t)+.25*cos(5.2*t)+.13*sin(13.7*t)+.057*sin(28*t)
        p=tau*(.747*t+.065*sin(t*2.1))
        motor(i+1,4.27*sin(p*.77+1.3),10.15*sin(p-.6)+1.78*sin(2*p),55+24*sin(t*2.18-.18)+5.2*sin(4.4*t+.4))
        shot(i+1,(x,y,z),(tx,ty,tz),24.5+5.5*aim,bank)

def sequence():
    motor(1,0,0,33)
    scene.frame_end=50
    scene.render.resolution_x=1080
    scene.render.resolution_y=810
    scene.render.use_motion_blur=False
    # Cuadro, centro de la cámara, punto de interés y óptica.
    keys=[
      (0,-1.56,-7.45,3.38, 0,-.21,1.10, 30),
      (5,-1.32,-6.93,3.39, 0,-.29,1.05, 30),
      (11,-.17,-4.01,2.29, .755,-2.084,.62, 30),
      (16,.19,-3.64,2.15, .77,-2.055,.56, 33),
      (23,-.94,-1.59,2.77, -.09,0,1.801, 36),
      (27,-.46,-1.45,2.66, -.052,0,1.81, 39),
      (30,1.56,-1.77,2.79, 1.45,-.451,1.22, 31),
      (34,2.89,-1.97,1.84, 2.973,-1.023,1.07, 38),
      (38,3.48,-1.87,1.96, 2.973,-1.023,1.07, 37),
      (45,4.46,-5.71,3.14, .49,-.77,1.02, 27),
      (49,4.53,-6.05,3.27, .44,-.63,1.02, 27),
    ]
    for i in range(50):
        k=next(n for n in range(len(keys)-1) if i<=keys[n+1][0])
        a,b,c,d=keys[max(0,k-1)],keys[k],keys[k+1],keys[min(k+2,len(keys)-1)]
        u=(i-b[0])/(c[0]-b[0])
        def interp(k):
            x,y,z,w=[pt[k] for pt in (a,b,c,d)]
            def slope(p,q):
                return 2*p*q/(p+q) if p*q>0 else 0
            left=slope(y-x,z-y)
            right=slope(z-y,w-z)
            return y+(z-y)*fade(u)+u*(1-u)*(left*(1-u)-right*u)
        camdata=[interp(j)for j in range(1,8)]
        shot(i+1,camdata[:3],camdata[3:6],camdata[6])

if os.environ.get('SECUENCIA')=='1':
    sequence()
    out=out.parent/'seguridad'
else:
    take()
scene.frame_set(1)
scene.render.filepath=str(out/'rodeo-')
if os.environ.get('PATIO_BLEND'):
    destination = Path(os.environ['PATIO_BLEND']).resolve()
    if destination == Path(bpy.data.filepath).resolve():
        raise ValueError('El .blend de destino debe ser distinto de la escena de producto')
    bpy.ops.wm.save_as_mainfile(filepath=str(destination),compress=True)
if '--' in sys.argv:
    for frame in sys.argv[sys.argv.index('--')+1:]:
        scene.frame_set(int(frame))
        scene.render.filepath=str(out.parent/'lookdev'/('f'+frame+'.png'))
        bpy.ops.render.render(write_still=True)
else:
    bpy.ops.render.render(animation=True)