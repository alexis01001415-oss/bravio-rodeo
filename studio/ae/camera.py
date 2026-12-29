"""Bravío / Recorrido nocturno. No se guarda ningún cambio en el .blend de producto."""
from math import tau, sin, cos, radians
from pathlib import Path
import bpy, os, sys, random
from mathutils import Vector, Quaternion, Matrix

root = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(root / "studio" / "gente"))
from monta import motor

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
scene.render.motion_blur_shutter=.29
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
scene.view_settings.exposure=-1.25
scene.world=bpy.data.worlds.new('Cielo · medianoche')
scene.world.color=(.012,.021,.043)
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

# Arena de tierra moteada y borde de tablones con unión de hierro.
ground=surface('Arena',(.12,.07,.03),.88)
texture(ground,2.5,8,(.024,.009,.005),(.245,.119,.049),76,.028)
box('Pista',(0,0,-.059),(100,100,.09),ground)
wood=surface('Madera',(.105,.043,.018),.84)
texture(wood,6,3,(.058,.022,.014),(.245,.097,.042),56,.009)
metal=surface('Acero',(.03,.028,.03),.33,.81)
rust=surface('Hierro',(.17,.065,.033),.44,.6)
sphere_meshes={}
pebbles=surface('Piedra',(.13,.061,.033),.95)
vv=[]; ff=[]
for k in range(3000):
    x,y=[R.uniform(-6,6) for _ in range(2)]
    if abs(x)<2.48 and abs(y)<2.48:continue
    scale=R.uniform(.002,.018)
    m=len(vv)
    vv.extend([(x+scale,y,-.013),(x-.4*scale,y+.7*scale,-.014),(x-.8*scale,y-.6*scale,-.014),(x,y,-.013+scale*.64)])
    ff.extend([(m,m+1,m+3),(m+1,m+2,m+3),(m+2,m,m+3)])
mesh('Grava',vv,ff,pebbles)
N=24
for i in range(N):
    angle=tau*i/N
    pos=lambda n: V((cos(n)*8.6,sin(n)*8.6,0))
    here=pos(angle)
    end=pos(angle+tau/N)
    box('Poste',here+V((0,0,.88)),(.19,.19,1.79),wood)
    for z in (.29,.74,1.18,1.61):
        rod(here+V((0,0,z)),end+V((0,0,z)),.13,wood)
        box('Abrazadera',here+V((0,0,z)),(.202,.202,.074),rust)

# Torres de estadio y dos líneas de guirnaldas con caída parabólica.
white=surface('Filamento',(.95,.81,.64),.23,0,78)
warm=surface('Filamento cálido',(1,.49,.13),.15,0,42)
copper=surface('Filamento bajo',(1,.23,.035),.15,0,9)
up=V((0,0,1))
for degree in (-128,-68,-1,59,119,173):
    a=radians(degree)
    n=V((cos(a),sin(a),0))
    x=V((-sin(a),cos(a),0))
    h=3.94 if degree<70 else 3.88
    c=n*9.6+up*h
    basis=Matrix((x,n,-up)).transposed()
    box('Carcasa',c,(2.04,.22,1.01),metal,basis)
    for i in (-.5,.5):
        rod(c+up*.2+x*i,c-up*h+x*i,.12,metal)
    for i in range(6):
        rod(c-up*(.4+.6*i)+x*.47,c-up*(1+.6*i)-x*.47,.045,metal)
    for k in range(-2,3):
        for row in (-1,0,1):
            bulb=orb(c+x*(k*.368)+up*(row*.32)-n*.16,.131,white if degree in (-1,-128,173) or R.random()>.4 else warm)
            bulb.scale.z=.128
    light(c-n*.5,(.43,.56,1) if degree in (-1,-128,173) else (1,.48,.17),1680,radians(40),(0,0,.28),kind='SPOT')
for i in range(12):
    p=lambda a:V((cos(a)*7.6,sin(a)*7.6,3.16))
    start=p(tau*i/12)
    stop=p(tau*(i+1)/12)
    rod(start-up*3.12,start,.064,metal)
    previous=start
    for j in range(1,11):
        u=j/10
        at=(1-u)*start+u*stop-up*(u*(1-u)*2.3)
        rod(previous,at,.011,metal)
        previous=at
        rod(at,at-up*.077,.032,metal)
        orb(at-up*.095,R.uniform(.030,.046),R.choice((warm,copper,warm)))

# Contraluz y relleno azulado para leer el cuero negro sin lavar el contraste.
light((-3.4,-2.5,5.2),(1,.84,.72),325,3.3)
light((2.4,1.34,3.54),(1,.37,.094),735,1.95,width=.51)
light((-.5,2.38,3.32),(.36,.54,1),350,1.5,width=.7)
light((2.5,-3.5,1.56),(1,.24,.066),130,1.5,width=.47)
light((-3,-3.86,1.91),(.32,.55,1),165,2.2)
light((.5,-1.2,6.2),(.49,.63,1),340,3.5)
if os.getenv('MIST','0')=='1':
    mat=bpy.data.materials.new('Calima')
    nd=mat.node_tree.nodes
    mist=nd.new('ShaderNodeVolumeScatter')
    mist.inputs['Density'].default_value=.0013
    mist.inputs['Color'].default_value=(.94,.85,.76,1)
    mist.inputs['Anisotropy'].default_value=.37
    sink=nd.get('Material Output')
    mat.node_tree.links.remove(sink.inputs['Surface'].links[0])
    mat.node_tree.links.new(mist.outputs['Volume'],sink.inputs['Volume'])
    box('Calima',(0,0,6.3),(19.8,19.8,13),mat)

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
# El importador de glTF activa el primer clip. Si cada actor llega en un
# clip propio, su acción y su ranura permanecen en una pista NLA silenciada.
bpy.ops.import_scene.gltf(filepath=str(root / 'tmp' / 'gente' / 'rodaje.glb'))
for name in ('Jinete', 'Operador', 'Publico', 'Aficionado', 'Animadora'):
    actor = bpy.data.objects[name]
    rig = next((obj for obj in actor.children_recursive if obj.type == 'ARMATURE'), None)
    if not rig or not rig.animation_data:
        raise RuntimeError(f'{name} sin esqueleto animado. Regenera rodaje.glb con --cine.')
    anim = rig.animation_data
    if not anim.action:
        clips = [s for track in anim.nla_tracks for s in track.strips if s.action]
        if len(clips) != 1:
            raise RuntimeError(f'{name} necesita una acción de rodaje y tiene {len(clips)}.')
        anim.action = clips[0].action
        anim.action_slot = clips[0].action_slot
    start, end = anim.action.frame_range
    if start > 1.01 or abs(end - 144) > 0.01:
        raise RuntimeError(f'{name} no sigue el reloj de rodaje a 24 fps ({start}–{end}).')
    print('Rodaje', name, anim.action.name, start, end, flush=True)

# Fotograma, radio, azimut, altura, objeto de interés, focal, inclinación, diafragma
marks=[
    (1,2.78,81,1.57,(-.21,-.08,1.94),30,-2,1.85),
    (18,3.85,58,1.74,(-.21,-.15,1.9),30,2,1.95),
    (34,3.89,45,2.15,(-.22,0,1.87),32,3.2,2.45),
    (48,5.12,67,2.99,(-.11,0,1.64),31,3,3.3),
    (67,4.68,106,5.62,(0,0,.92),29,4,4.6),
    (86,1.8,98,10.5,(0,0,.47),28,1,5.6),
    (94,1.52,89,10.78,(0,0,.45),28,0,5.6),
    (115,5.28,68,6.47,(0,0,1.32),29,-4,4.5),
    (134,4.27,41,2.39,(-.12,0,1.8),32,-1,1.78),
    (144,3.74,28,1.92,(-.2,0,1.78),30,0,1.75)
]

def interpolated(frame):
    points=[[f,r,a,h,*tar,lens,bank,fstop] for f,r,a,h,tar,lens,bank,fstop in marks]
    i=next(i for i in range(len(points)-1) if frame<=points[i+1][0])
    a,b,c,d=points[max(0,i-1)],points[i],points[i+1],points[min(i+2,len(points)-1)]
    u=(frame-b[0])/(c[0]-b[0])
    return [q+(p2-p)*.5*u+(p-2.5*q+2*p2-.5*r)*u*u+(.5*(r-p)+1.5*(q-p2))*u*u*u for p,q,p2,r in zip(a,b,c,d)]

for frame in range(1,145):
    _,radius,angle,height,tx,ty,tz,lens,bank,fstop=interpolated(frame)
    a=radians(angle)
    t=(frame-1)/143
    cam.location=(-radius*cos(a),-radius*sin(a),height)
    target=V((tx,ty,tz))
    cam.rotation_quaternion=(target-cam.location).to_track_quat('-Z','Y') @ Quaternion((0,0,1),radians(bank))
    cam.data.lens=lens
    cam.data.dof.focus_distance=(target-cam.location).length-.23
    cam.data.dof.aperture_fstop=fstop
    for obj,key in [(cam,'location'),(cam,'rotation_quaternion'),(cam.data,'lens'),(cam.data.dof,'focus_distance'),(cam.data.dof,'aperture_fstop')]:
        obj.keyframe_insert(data_path=key,frame=frame)
    # Oscilación vertical y giro sobre el pivote del motor, con entrada y frenado progresivos.
    roll,rocking,yaw = motor(t, True)
    base=bpy.data.objects['Rotor']
    base.rotation_mode='XYZ'
    base.rotation_euler.z=radians(yaw)
    base.keyframe_insert(data_path='rotation_euler',frame=frame)
    for name in ['Toro','Montura','Jinete','Cabezal']:
        ob=bpy.data.objects[name]
        ob.rotation_mode='XYZ'
        ob.rotation_euler=tuple(map(radians,[roll,rocking,yaw]))
        if name!='Cabezal':
            ob.location=Vector((0,0,.82))+ob.rotation_euler.to_matrix()@Vector((0,0,.2))
            ob.keyframe_insert(data_path='location',frame=frame)
        ob.keyframe_insert(data_path='rotation_euler',frame=frame)

scene.render.filepath=str(out/'rodeo-')
if '--' in sys.argv:
    for frame in sys.argv[sys.argv.index('--')+1:]:
        scene.frame_set(int(frame))
        scene.render.filepath=str(out.parent/'lookdev'/('f'+frame+'.png'))
        bpy.ops.render.render(write_still=True)
else:
    bpy.ops.render.render(animation=True)
