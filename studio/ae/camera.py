"""Bravío / Recorrido nocturno. No se guarda ningún cambio en el .blend de producto."""
from math import tau, pi, sin, cos, radians
from pathlib import Path
import bpy, os, sys, random
from mathutils import Vector, Quaternion, Matrix, Euler

root = Path(__file__).resolve().parents[2]

out = root / 'tmp' / 'ae' / 'frames'
out.mkdir(exist_ok=True, parents=True)
scene = bpy.context.scene
scene.render.engine='CYCLES'
scene.cycles.samples=int(os.getenv('SAMPLES','21'))
scene.cycles.use_denoising=True
scene.cycles.max_bounces=4
scene.cycles.diffuse_bounces=1
scene.cycles.glossy_bounces=2
scene.cycles.volume_bounces=0
scene.cycles.transparent_max_bounces=4
scene.cycles.sample_clamp_indirect=5
scene.render.use_persistent_data=True
scene.render.use_motion_blur=True
scene.render.motion_blur_shutter=.26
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
scene.view_settings.exposure=-1.52
scene.world=bpy.data.worlds.new('Cielo · medianoche')
scene.world.color=(.004,.006,.012)
scene.world.node_tree.nodes['Background'].inputs[0].default_value=(*scene.world.color,1)
scene.render.film_transparent=False
scene.frame_start=1
scene.frame_end=144
R=random.Random(3914)
V=Vector
# El set se produce alrededor del modelo en su escala original de metros.
def light(p, color, watt, size, t=(0,0,1), width=None, kind='AREA'):
    data=bpy.data.lights.new('Foco',kind)
    lamp=bpy.data.objects.new('Foco',data)
    scene.collection.objects.link(lamp)
    lamp.location=p
    lamp.rotation_euler=(V(t)-lamp.location).to_track_quat('-Z','Y').to_euler()
    data.energy=watt
    data.color=color
    if kind=='AREA':
        data.size=size
        if width:
            data.shape='RECTANGLE'
            data.size_y=width
    if kind=='SPOT':
        data.spot_size=size
        data.spot_blend=.84
        data.shadow_soft_size=.26
    return lamp

def surface(name, color, roughness=.42, metal=0, glow=0):
    mat=bpy.data.materials.new(name)
    p=mat.node_tree.nodes.get('Principled BSDF')
    p.inputs['Base Color'].default_value=(*color,1)
    p.inputs['Roughness'].default_value=roughness
    p.inputs['Metallic'].default_value=metal
    if glow:
        p.inputs['Emission Color'].default_value=(*color,1)
        p.inputs['Emission Strength'].default_value=glow
        mat.cycles.emission_sampling='NONE'
    return mat

def box(name, loc, sides, mat, basis=None):
    sx,sy,sz=[v*.5 for v in sides]
    unit=[(sx*i,sy*j,sz*k) for k in (-1,1) for j in (-1,1) for i in (-1,1)]
    return mesh(name,unit,[(0,2,3,1),(4,5,7,6),(1,3,7,5),(0,4,6,2),(0,1,5,4),(2,6,7,3)],mat,loc,basis)

def mesh(name,verts,faces,mat,loc=(0,0,0),basis=None):
    data=bpy.data.meshes.new(name)
    data.from_pydata(verts,[],faces)
    ob=bpy.data.objects.new(name,data)
    scene.collection.objects.link(ob)
    ob.location=loc
    if basis is not None:
        ob.rotation_euler=basis.to_euler()
    data.materials.append(mat)
    return ob

def rod(a,b,r,mat):
    delta=V(b)-V(a)
    return box('Viga',(V(a)+V(b))*.5,(r,r,delta.length),mat,delta.to_track_quat('Z','Y'))

def orb(loc,r,mat):
    if mat not in sphere_meshes:
        bpy.ops.mesh.primitive_uv_sphere_add(segments=12,ring_count=8,radius=1)
        ob=bpy.context.object
        ob.data.materials.append(mat)
        sphere_meshes[mat]=ob.data
    else:
        ob=bpy.data.objects.new('Bulbo',sphere_meshes[mat])
        scene.collection.objects.link(ob)
    ob.location=loc
    ob.scale=(r,r,r)
    ob.visible_shadow=False
    return ob

def texture(mat,scale,detail,dark,bright,bump_scale,bump_distance):
    tree=mat.node_tree
    nodes=tree.nodes
    link=tree.links.new
    p=nodes.get('Principled BSDF')
    tc=nodes.new('ShaderNodeTexCoord')
    def noise(s,d):
        n=nodes.new('ShaderNodeTexNoise')
        link(tc.outputs['Object'],n.inputs['Vector'])
        n.inputs['Scale'].default_value=s
        n.inputs['Detail'].default_value=d
        n.inputs['Roughness'].default_value=.72
        return n.outputs['Fac']
    colors=nodes.new('ShaderNodeValToRGB')
    colors.color_ramp.elements[0].color=(*dark,1)
    colors.color_ramp.elements[0].position=.30
    colors.color_ramp.elements[1].color=(*bright,1)
    colors.color_ramp.elements[1].position=.69
    link(noise(scale,detail),colors.inputs[0])
    link(colors.outputs[0],p.inputs['Base Color'])
    bump=nodes.new('ShaderNodeBump')
    bump.inputs['Strength'].default_value=.75
    bump.inputs['Distance'].default_value=bump_distance
    link(noise(bump_scale,3),bump.inputs['Height'])
    link(bump.outputs[0],p.inputs['Normal'])

# Estudio circular con dos pistas de luz bajo los altavoces y reflectores a contraluz.
ground=surface('Resina ahumada',(.035,.016,.014),.27,.33)
texture(ground,1.4,6,(.009,.006,.008),(.043,.027,.019),66,.0012)
box('Pista',(0,0,-.059),(100,100,.09),ground)
metal=surface('Acero',(.024,.016,.013),.36,.86)
white=surface('Filamento',(1,.72,.47),.2,0,83)
warm=surface('Filamento cálido',(1,.36,.074),.15,0,48)
ember=surface('Bermellón',(1,.052,.001),.15,0,14)
sphere_meshes={}
up=V((0,0,1))

def ring(radius,width,z,material):
    n=256
    verts=[(cos(i*tau/n)*r,sin(i*tau/n)*r,z) for r in (radius,radius+width) for i in range(n)]
    faces=[(i,i+n,(i+1)%n+n,(i+1)%n) for i in range(n)]
    mesh('Órbita',verts,faces,material)

ring(4.04,.028,-.011,ember)
ring(4.18,.011,-.011,ember)
ring(5.83,.018,-.011,ember)
for deg in (-157.5,-112.5,-67.5,-22.5,22.5,67.5,112.5,157.5):
    a=radians(deg)
    n=V((cos(a),sin(a),0))
    x=V((-sin(a),cos(a),0))
    basis=Matrix((x,n,-up)).transposed()
    c=n*8+up*2.12
    box('Carcasa',c,(1.18,.18,1.18),metal,basis)
    rod(c,c-up*2.12,.115,metal)
    for k in (-1,0,1):
        for row in (-1,0,1):
            orb(c+x*(k*.36)+up*(row*.36)-n*.14,.13,white if abs(deg) in (22.5,112.5) else warm)
    light(c-n*.5,(1,.16,.035),490,radians(35),(0,0,.5),kind='SPOT')
    for offs in (-.91,.91):
        c2=n*7.96+x*offs
        rod(c2+up*.22,c2+up*2.72,.043,ember)
        light(c2-n*.12+up*.54,(1,.048,.004),68,.09,t=c2-n*1.9,width=1)
for i in range(88):
    a=tau*i/88
    n=V((cos(a),sin(a),0))
    orb(n*6.57+up*.11,.047,ember if i%4 else warm)

# Las cajas alargadas recortan las astas y marcan los nervios del vinilo.
light((-2.66,-3.04,4.12),(1,.78,.62),246,2.9,t=(-.6,0,1.2),width=1.23)
light((.76,1.27,2.49),(.26,.52,1),118,1.14,t=(.18,0,1.3),width=.19)
light((1.74,2.13,3.17),(1,.27,.059),580,2.33,width=.46)
light((-1.42,2.16,2.53),(.22,.58,1),578,1.87,t=(-.92,0,1.4),width=.38)
light((2.4,-3.5,1.89),(1,.082,.007),260,1.97,width=.54)
light((-3.51,-2.32,1.63),(.38,.63,1),145,1.38,t=(-1,0,1.4),width=.31)
light((.6,-1.1,5.66),(1,.82,.54),290,3.13)
light((-.54,-1.19,4.29),(1,.77,.42),415,radians(42),(-.94,0,1.44),kind='SPOT')

# Difusión óptica localizada en las altas luces, después del cálculo de profundidad de campo.
graph=bpy.data.node_groups.new('Focos','CompositorNodeTree')
scene.compositing_node_group=graph
graph.interface.new_socket(name='Image',in_out='OUTPUT',socket_type='NodeSocketColor')
prev=graph.nodes.new('CompositorNodeRLayers')
fx=graph.nodes.new('CompositorNodeGlare')
for key,value in [('Type','Fog Glow'),('Quality','Medium'),('Threshold',1.88),('Size',.86),('Strength',.53),('Saturation',1.08)]:
    fx.inputs[key].default_value=value
sink=graph.nodes.new('NodeGroupOutput')
graph.links.new(prev.outputs['Image'],fx.inputs['Image'])
graph.links.new(fx.outputs['Image'],sink.inputs['Image'])

# Focal, distancia al plano de interés y giro varían con la posición de la cámara.
bpy.ops.object.camera_add()
cam=scene.camera=bpy.context.object
cam.rotation_mode='QUATERNION'
cam.data.dof.use_dof=True
cam.data.dof.aperture_blades=9
# Pivote real de la base. El balanceo arranca durante el paso por el ojo,
# gana recorrido al salir a la pista y se amortigua en el último contraplano.
pivot=V((0,0,.82))
def motor(frame):
    t=(frame-1)/143
    w=sin(pi*t)**1.45
    roll=w*6.9*sin(9*pi*t)
    pitch=.8+w*(13.6*sin(12*pi*t)+3.3*sin(24*pi*t))
    yaw=w*(54*sin(5*pi*t)-10*sin(10*pi*t))
    rotation=Euler(tuple(map(radians,[roll,pitch,yaw])),'XYZ')
    base=bpy.data.objects['Rotor']
    base.rotation_mode='XYZ'
    base.rotation_euler.z=rotation.z
    base.keyframe_insert(data_path='rotation_euler',frame=frame)
    for name in ['Toro','Montura','Cabezal']:
        ob=bpy.data.objects[name]
        ob.rotation_mode='XYZ'
        ob.rotation_euler=rotation
        if name!='Cabezal':
            ob.location=pivot+rotation.to_matrix()@V((0,0,.2))
            ob.keyframe_insert(data_path='location',frame=frame)
        ob.keyframe_insert(data_path='rotation_euler',frame=frame)
    return rotation.to_matrix()

# Plano secuencia. La columna final mezcla la cámara solidaria al toro con la
# órbita independiente del estudio. El ojo se mantiene en el recorte vertical.
# Cuadro / radio / azimut / altura / punto de interés / mm / alabeo / f / seguimiento
marks=[
    (1,  2.31,  0, 1.79, -1.11,    0,1.34, 37,  0,2.40,1),
    (10, 1.62, 26, 1.63, -1.09,-.103,1.38, 42, -4,2.13,1),
    (21,  .74, 66, 1.37, -1.04,-.193,1.42, 50,  4,2.81,1),
    (29,  .95, 81, 1.43,  -.92,-.171,1.44, 43,  8,2.42,.93),
    (36, 1.41, 88, 1.93,  -.49,-.086,1.63, 39,  5,2.23,.66),
    (42, 1.82, 93, 1.95,  -.27,-.085,1.53, 34,  2,2.24,.48),
    (54, 3.12,109, 2.56,  -.12,    0,1.31, 34, -9,2.74,.13),
    (67, 4.64,119, 5.63,     0,    0, .81, 30, -5,4.65,0),
    (86, 1.12, 98,10.86,     0,    0, .47, 28,  0,5.62,0),
    (94, 1.34, 89,11.23,     0,    0, .45, 28,  0,5.63,0),
    (109,5.54, 64, 6.54,     0,    0, .85, 29,  6,4.58,0),
    (122,4.39, 26, 2.59,  -.13,    0,1.21, 31, -3,3.18,.18),
    (133,3.13, 38, 1.82,  -.38, -.05,1.28, 34, -3,2.31,.46),
    (144,2.69, 45, 1.75,  -.51, -.04,1.28, 36,  0,2.25,.60),
]

def interpolated(frame):
    i=next(i for i in range(len(marks)-1) if frame<=marks[i+1][0])
    a,b,c,d=marks[max(0,i-1)],marks[i],marks[i+1],marks[min(i+2,len(marks)-1)]
    u=(frame-b[0])/(c[0]-b[0])
    return [q+(p2-p)*.5*u+(p-2.5*q+2*p2-.5*r)*u*u+(.5*(r-p)+1.5*(q-p2))*u*u*u for p,q,p2,r in zip(a,b,c,d)]

prev_rot=None
for frame in range(1,145):
    _,radius,angle,height,tx,ty,tz,lens,bank,fstop,follow=interpolated(frame)
    a=radians(angle)
    rotor=motor(frame)
    target=V((tx,ty,tz))
    offset=(rotor@(target-pivot)-(target-pivot))*follow
    target+=offset
    cam.location=V((tx-radius*cos(a),ty-radius*sin(a),height))+offset
    rot=(target-cam.location).to_track_quat('-Z','Y') @ Quaternion((0,0,1),radians(bank))
    if prev_rot and rot.dot(prev_rot)<0:
        rot.negate()
    prev_rot=rot
    cam.rotation_quaternion=rot
    cam.data.lens=lens
    cam.data.dof.focus_distance=(target-cam.location).length-(.014+.16*(1-follow))
    cam.data.dof.aperture_fstop=fstop
    for obj,key in [(cam,'location'),(cam,'rotation_quaternion'),(cam.data,'lens'),(cam.data.dof,'focus_distance'),(cam.data.dof,'aperture_fstop')]:
        obj.keyframe_insert(data_path=key,frame=frame)

scene.render.filepath=str(out/'rodeo-')
if '--' in sys.argv:
    for frame in sys.argv[sys.argv.index('--')+1:]:
        scene.frame_set(int(frame))
        scene.render.filepath=str(out.parent/'lookdev'/('f'+frame+'.png'))
        bpy.ops.render.render(write_still=True)
else:
    bpy.ops.render.render(animation=True)
