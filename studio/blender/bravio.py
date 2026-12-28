"""Bravío | Rodeo mecánico · diseño original para WebGL y After Effects.
Blender 5.1. Ejecutar en una sesión vacía desde la raíz con
blender --background --factory-startup --python studio/blender/bravio.py
Distancias en metros; X negativo hacia la cabeza, Z hacia arriba.
"""
import bpy, bmesh
from math import sin,cos,sqrt,exp,pi,tau,atan2
from mathutils import Vector, Euler
import os, pathlib, random, numpy as np
from functools import lru_cache
V = Vector
R = random.Random(39713)
root=pathlib.Path(__file__).resolve().parents[2]
scene=bpy.context.scene
if bpy.data.filepath or bpy.data.is_dirty:
    raise RuntimeError("Generar el modelo en una sesión de Blender vacía con --factory-startup.")
for ob in list(scene.objects): bpy.data.objects.remove(ob, do_unlink=True)
for data in (bpy.data.meshes,bpy.data.materials,bpy.data.images):
    for item in list(data):
        if not item.users: data.remove(item)
scene.render.engine='CYCLES'
scene.cycles.samples=12
scene.render.resolution_x=1280
scene.render.resolution_y=800
scene.render.resolution_percentage=100
# Textura normal periódica, grano irregular del cuero y la lona.
def grain():
    rng=np.random.default_rng(143)
    size=256
    a=rng.standard_normal((size,size))
    h=a*.13
    for i in range(6):
        a=(a+np.roll(a,1,1)+np.roll(a,-1,1)+np.roll(a,1,0)+np.roll(a,-1,0))/5
        h+=a*.35
    xyz=np.stack((np.roll(h,1,1)-h, np.roll(h,1,0)-h, np.ones_like(h)),axis=2)
    xyz=xyz/np.linalg.norm(xyz,axis=2,keepdims=True)
    img=bpy.data.images.new('Grano fino',size,size,alpha=False)
    img.colorspace_settings.name='Non-Color'
    img.pixels.foreach_set(np.concatenate((xyz*.5+.5,np.ones_like(h)[:,:,None]),axis=-1).astype(np.float32).ravel())
    img.pack()
    return img
normal=grain()
def material(name,metal,rough,bump=0):
    mat=bpy.data.materials.new(name)
    mat.use_nodes=True
    nodes=mat.node_tree.nodes
    links=mat.node_tree.links
    p=nodes.get('Principled BSDF')
    p.inputs['Metallic'].default_value=metal
    p.inputs['Roughness'].default_value=rough
    if name.startswith('Piel'): p.inputs['Specular IOR Level'].default_value=.27
    c=nodes.new('ShaderNodeVertexColor')
    c.location=(-390,460)
    c.layer_name='COLOR_0'
    links.new(c.outputs[0],p.inputs[0])
    if bump:
        n=nodes.new('ShaderNodeNormalMap')
        n.location=(-350,40)
        n.inputs['Strength'].default_value=bump
        tex=nodes.new('ShaderNodeTexImage')
        tex.location=(-720,40)
        tex.image=normal
        links.new(tex.outputs[0],n.inputs['Color'])
        links.new(n.outputs['Normal'],p.inputs['Normal'])
    return mat
mats=[material(*x) for x in [
    ('Piel · antracita',0,.64,.45),('Cuero · vaqueta',0,.44,.52),
    ('Latón · herrajes',.77,.29),('Goma técnica',.06,.48),
    ('Lona · PVC',.02,.32,.18),('Vidrio',.18,.12),
    ('Paliacate · algodón',0,.75,.33), ('Acero lacado',.63,.30)]]
H,L,G,B,P,E,F,M=range(8)
ink='19181B'; black='16161A';coal='30282A'; tan='99502C'; dark='50271A'
brass='E0A756'; brass2='A9753A'; cream='FFE9B9'; red='DC2815'; iron='39393C'; steel='ABA695'
def col(c,k=1):
    if type(c)==str: c=hexcolor(c)
    return tuple(min(1,max(0,x*k)) for x in c[:3])
@lru_cache(None)
def hexcolor(c):
    return tuple(((int(c[i:i+2],16)/255+.055)/1.055)**2.4 for i in (0,2,4))
def mix(a,b,f):
    f=min(1,max(f,0))
    return tuple(x+(y-x)*f for x,y in zip(col(a),col(b)))
def begin(name,base=(0,0,0)):
    global verts,faces,colors,uv,mid,basepos,part
    verts,faces,colors,uv,mid=[],[],[],[],[]
    basepos=V(base);part=name
def finish():
    data=bpy.data.meshes.new(part)
    mat_ids=sorted(set(mid))
    for m in mat_ids: data.materials.append(mats[m])
    data.from_pydata(verts,[],faces)
    data.update()
    data.polygons.foreach_set('material_index',np.array([mat_ids.index(m) for m in mid],np.int32))
    data.polygons.foreach_set('use_smooth',np.ones(len(faces),bool))
    uvs=data.uv_layers.new(name='UVMap')
    loops=np.empty(len(data.loops),np.int32)
    data.loops.foreach_get('vertex_index',loops)
    uvs.data.foreach_set('uv',np.array(uv,np.float32)[loops].ravel())
    color=data.color_attributes.new('COLOR_0','BYTE_COLOR','POINT')
    color.data.foreach_set('color',np.asarray(colors,np.float32).ravel())
    bm=bmesh.new()
    bm.from_mesh(data)
    bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
    bm.to_mesh(data)
    bm.free()
    data.validate(verbose=True)
    data.update()
    ob=bpy.data.objects.new(part,data)
    ob.location=basepos
    scene.collection.objects.link(ob)
    print(part,len(data.vertices),'verts')
    return ob
def vertex(pos,c,u,v):
    verts.append(tuple(V(pos)-basepos))
    colors.append((*col(c),1.))
    uv.append((u,v))
def face(indices,m):
    faces.append(indices);mid.append(m)
def surface(fn,n,k,c,m,wrap=True,cap=True,scale=(4,4)):
    idx=len(verts);w=n if wrap else n+1
    for j in range(k+1):
        v=j/k
        for i in range(w):
            u=i/n
            pos=fn(u,v)
            vertex(pos,c(u,v) if callable(c) else c,u*scale[0],v*scale[1])
            if j and (wrap or i<n):
                a=idx+(j-1)*w+i;b=idx+(j-1)*w+(i+1)%w
                face((a,b,b+w,a+w),m)
    if wrap and cap:
        face(tuple(idx+i for i in reversed(range(n))),m)
        face(tuple(idx+k*w+i for i in range(n)),m)
def spline(path,t):
    f=max(0,min(1,t))*(len(path)-1);i=min(len(path)-2,int(f));f-=i
    a,b,c,d=[path[min(len(path)-1,max(0,j))] for j in (i-1,i,i+1,i+2)]
    return tuple(y+.5*f*((z-x)+f*((2*x-5*y+4*z-w)+f*(3*y-x-3*z+w))) for x,y,z,w in zip(a,b,c,d))
def curve(path,r,c,m,n=8,res=3,axis=None):
    if r is not None:path=[(*pt,r) for pt in path]
    k=(len(path)-1)*res
    frame=[]
    for i in range(k+1):
        v=i/k
        p=spline(path,v)
        d=(V(spline(path,v+.0001)[:3])-V(spline(path,v-.0001)[:3])).normalized()
        if i==0:
            a=V(axis or ((0,0,1) if abs(d.z)<.95 else (1,0,0)))
        b=d.cross(a).normalized()
        a=b.cross(d).normalized()
        frame.append((V(p[:3]),a*p[3],b*p[-1]))
    def fn(u,v):
        center,a,b=frame[round(v*k)]
        return center+a*cos(tau*u)+b*sin(tau*u)
    surface(fn,n,k,c,m,scale=(1,3))
def ball(pos,size,c,m,n=16,k=10,angles=(0,0,0)):
    rot=Euler(angles).to_matrix()
    def fn(u,v):
        t=tau*u;a=(v-.5)*3.127
        return V(pos)+rot@V((size[0]*cos(a)*cos(t),size[1]*cos(a)*sin(t),size[2]*sin(a)))
    surface(fn,n,k,c,m,scale=(2,1))
def lathe(x,y,pr,c,m,n=40):
    def fn(u,v):
        z,r=pr[round(v*(len(pr)-1))]
        return x+r*cos(tau*u),y+r*sin(tau*u),z
    surface(fn,n,len(pr)-1,c,m,scale=(6,2))
def cyl(x,y,z,r,h,c,m,n=20,b=.003):
    b=min(b,h*.3,r*.3)
    lathe(x,y,[(z,r-b),(z+b,r),(z+h-b,r),(z+h,r-b)],c,m,n)
def ring(center,a,b,rad,c,m,num=32,n=6):
    path=[V(center)+V(a)*cos(i*tau/num)+V(b)*sin(i*tau/num) for i in range(num+1)]
    curve(path,rad,c,m,n,1,axis=V(a).normalized())
def box(pos,dim,c,m,bevel=.015,rot=0):
    r=Euler((0,0,rot)).to_matrix()
    a,b,h=[x*.5 for x in dim]
    bevel=min(a*.6,b*.6,h*.6,bevel)
    def fn(u,v):
        i=round(u*16)
        j=round(v*3)
        d=[bevel*.92,0,0,bevel*.92][j]
        z=[-h,-h+bevel,h-bevel,h][j]
        ang=(i//4+(i%4)/3)*pi/2
        dx,dy=[(1,1),(-1,1),(-1,-1),(1,-1)][i//4]
        return V(pos)+r@V(((a-bevel)*dx+(bevel-d)*cos(ang),(b-bevel)*dy+(bevel-d)*sin(ang),z))
    surface(fn,16,3,c,m)
def volX(path,c,m,n=32,res=3,mod=None):
    # (x, semiancho, cota inferior, cota superior)
    def fn(u,v):
        x,y,b,t=spline(path,v)
        a=tau*u
        if mod: return mod(a,v,x,y,b,t)
        return x,y*sin(a),(b+t)/2+(t-b)*cos(a)/2
    surface(fn,n,(len(path)-1)*res,c,m,scale=(6,6))
def star(center,a,b,c,m):
    idx=len(verts)
    vertex(center,c,0,0)
    for i in range(10):
        t=i*pi/5
        vertex(V(center)+(V(a)*sin(t)+V(b)*cos(t))*(1 if i%2==0 else .45),c,0,0)
        face((idx,idx+i+1,idx+1+(i+1)%10),m)

# Eje, placas de anclaje, guardapolvos y latiguillos
begin('Motor')
for z,r,h,c,m in [(0,.63,.064,iron,M),(.06,.51,.03,ink,B),(.083,.36,.29,iron,M),(.37,.37,.025,steel,G),(.397,.31,.06,ink,M),(.46,.27,.08,iron,M),(.55,.165,.39,steel,G),(.925,.205,.045,iron,M),(.975,.3,.053,black,M)]:
    cyl(0,0,z,r,h,c,m,44,.009)
for radius,z in [(.56,.064),(.338,.395),(.232,.54)]:
    for i in range(10):
        a=tau*i/10;x=cos(a)*radius;y=sin(a)*radius
        cyl(x,y,z,.021,.009,steel,G,10)
        cyl(x,y,z+.009,.016,.016,brass2,G,6)
for i in range(7):
    z=.535+i*.055
    lathe(0,0,[(z,.157),(z+.021,.202),(z+.027,.206),(z+.035,.202),(z+.055,.157)],ink,B,32)
box((.281,0,.61),(.127,.223,.325),iron,M)
for d in [-1,1]:
    curve([(.29,.065*d,.70),(.39,.084*d,.765),(.34,.114*d,.92),(.19,.088*d,.948)],.014,ink,B)
    cyl(.29,.065*d,.758,.024,.025,brass2,G,6)
finish()

# Cuerpo tubular acolchado; contornos de cabeza y mandíbula trazados por secciones
pivot=(0,0,1.02)
begin('Toro',pivot)
body=[(-.86,.04,1.28,1.54),(-.795,.25,1.17,1.685),(-.68,.359,1.057,1.781),(-.48,.375,1.029,1.791),(-.29,.37,1.024,1.769),(.12,.366,1.024,1.751),(.55,.363,1.026,1.752),(.79,.36,1.04,1.753),(.925,.328,1.075,1.713),(1.018,.242,1.148,1.633),(1.065,.112,1.28,1.505),(1.077,.02,1.365,1.415)]
volX(body,lambda u,v:col('242023',(.74+.34*cos(u*tau))*R.uniform(.8,1.21)),H,40,3)
for x in [-.29,.148,.625,.805]:
    ring((x,0,1.392),(0,.365,0),(0,0,.362),.006,ink,L,40,5)
for d in [-1,1]:
    curve([(-.68,d*.227,1.123),(-.26,d*.237,1.116),(.72,d*.237,1.113),(.952,d*.185,1.16)],.009,coal,L)
    for i in range(15):
        ball((-.57+.092*i,d*.248,1.121),(.009,)*3,brass2,G,7,4)
# Rostro bovino, sienes y morro
head=[(-1.369,.032,1.325,1.38),(-1.33,.138,1.255,1.44),(-1.272,.171,1.22,1.506),(-1.218,.189,1.225,1.628),(-1.162,.22,1.244,1.747),(-1.08,.26,1.264,1.798),(-.97,.281,1.265,1.827),(-.903,.291,1.254,1.794),(-.79,.273,1.248,1.737),(-.721,.205,1.29,1.591),(-.69,.07,1.377,1.495)]
def face_mod(a,v,x,y,b,t):
    return x,y*sin(a)*(1+.087*cos(a)),(b+t)*.5+(t-b)*cos(a)*.5
volX(head,lambda u,v:col('251D1A',(.7+.3*cos(tau*u))*R.uniform(.85,1.21)),H,48,4,face_mod)
ball((-1.224,0,1.255),(.13,.154,.068),'281E1E',H,24,10)
volX([(-1.416,.035,1.296,1.365),(-1.399,.105,1.274,1.392),(-1.352,.157,1.259,1.426),(-1.293,.174,1.258,1.442),(-1.238,.154,1.267,1.411),(-1.205,.115,1.302,1.365)],'493632',L,28,3)
for d in [-1,1]:
    # Morro, ollares y belfo
    ball((-1.367,d*.101,1.363),(.032,.056,.057),'56413A',L,22,10,(0,.2,-d*.53))
    def nostril(u,v):
        a=tau*u
        y=.117+.026*cos(a)*v+.016*sin(a)*v
        z=1.366+.041*sin(a)*v
        x=-1.405+.52*(y-.117)-.005*v**2
        return x,d*y,z
    surface(nostril,24,4,lambda u,v:mix('070504','1F100A',v),B,True,False)
    def muzzle(u,v):
        x,y,z=nostril(u,1)
        return x+v*v*.065,d*.117+(y-d*.117)*(1+.36*sin(v*2.5))-d*.032*v,1.366+(z-1.366)*(1+.39*sin(v*2.5))-.012*v
    surface(muzzle,24,6,lambda u,v:mix('492D21','52362C',v),L,True,False)
    curve([nostril(i/28,1) for i in range(29)],.004,'492E26',L,6,1)
    curve([(-1.34,0,1.248),(-1.317,d*.083,1.246),(-1.271,d*.143,1.266),(-1.2,d*.15,1.288)],.004,'100C0A',B)
    # Ojos con párpados asimétricos, iris, pupila y ceño
    p=V((-1.159,d*.195,1.573))
    a=V((.64,d*.768,0));norm=V((-.768,d*.64,0))
    def eye(x,y,z):return tuple(p+x*a+y*norm+V((0,0,z)))
    ball(eye(0,-.008,0),(.066,.032,.048),'180D09',B,20,10,(0,-.35,d*.87))
    ball(eye(0,.009,0),(.035,.023,.032),'B05E21',E,18,10,(0,-.2,d*.87))
    ball(eye(-.005,.016,0),(.027,.019,.027),'160D09',E,16,10,(0,-.2,d*.87))
    ball(eye(-.012,.034,.011),(.005,.005,.005),cream,E,8,5)
    curve([(*eye(-.078,-.016,-.025),.008),(*eye(-.025,.031,.009),.015),(*eye(.024,.029,.035),.014),(*eye(.085,-.021,.031),.007)],None,coal,L)
    curve([(*eye(-.055,0,-.027),.006),(*eye(-.005,.018,-.033),.009),(*eye(.037,.011,-.018),.008),(*eye(.067,-.02,.023),.003)],None,'593B2C',L)
    curve([(*eye(-.104,-.038,-.01),.008),(*eye(-.053,-.003,.028),.037),(*eye(.006,0,.064),.049),(*eye(.096,-.039,.089),.043),(*eye(.14,-.072,.098),.008)],None,'30231E',H,12,4)
    # Orejas plegadas
    curve([(-.876,d*.197,1.585,.029,.022),(-.903,d*.306,1.606,.069,.041),(-.944,d*.459,1.651,.062,.046),(-.963,d*.572,1.647,.004,.002)],None,'291F1C',H,14,5)
    curve([(-.929,d*.281,1.61,.006,.004),(-.951,d*.35,1.62,.044,.018),(-.984,d*.443,1.64,.033,.016),(-.981,d*.55,1.647,.004,.002)],None,'5A372E',H,12,4)
    # Asta bicolor de radio decreciente
    def horn(u,v):
        c=mix('A07044','FFE7BB',v*2.3)
        c=mix(c,'34241C',(v-.56+R.uniform(-.03,.03))*6.8)
        return col(c,R.uniform(.58,1.19)*(.92+.11*sin(u*tau*4)))
    curve([(-.953,d*.156,1.712,.096),(-.964,d*.284,1.749,.087),(-.962,d*.458,1.806,.068),(-.981,d*.575,1.91,.048),(-1.025,d*.597,2.03,.032),(-1.075,d*.535,2.135,.018),(-1.121,d*.452,2.203,.003)],None,horn,L,22,7)
ring((-1.411,0,1.272),(0,.076,0),(0,0,.077),.012,brass,G,44,10)
# Mechones sobre la frente
for i in range(105):
    y=R.uniform(-.193,.193)
    z=1.846-2.12*y*y+R.uniform(-.019,.017)
    x=-1.03+R.uniform(-.084,.088)
    bias=R.uniform(-.052,.052)
    z-=.019*max(0,-(x+1.03)*9)
    curve([(x+.045,y,z-.08,.021,.022),(x-.01,y,z-.008,.022,.016),(x-.069,y+bias,z-.01,.017,.011),(x-.117,y+bias*1.3,z-.035,.012,.008),(x-.125,y+bias*1.1,z-.066,.002,.001)],None,R.choice(['2B201D','1B1614','312725','201A18']),H,6,2)
# Paliacate con dos cenefas bordadas y puntas onduladas
def scarf(u,v):
    a=tau*u
    w=(.058+.114*abs(cos(a))**4)
    r=.396+.009*sin(4.3*v*pi+.63*sin(9*a))+.004*cos(2*a)-.048*max(0,-cos(a))**5
    r-=.009*abs(cos(a))
    return (-.596+.075*cos(a)+(v-.5)*w*1.86,r*sin(a),1.412+r*cos(a)-.081*(.5-v)*(max(0,-cos(a))**6))
surface(scarf,72,12,lambda u,v:mix('8A0307','E32817',.52+.47*sin(4.3*v*pi+.63*sin(9*u*tau))),F,True,False)
for v in (.073,.86):
    curve([V(scarf(i/90,v))+V((0,.005*sin(tau*i/90),.005*cos(tau*i/90))) for i in range(91)],.0026,cream,F,5,1)
for d in [-1,1]:
    ball((-.618,d*.395,1.395),(.046,.045,.065),'AE0C06',F,17,10,(.2,0,.6))
    for t in [-1,1]:
        curve([(-.661,d*.386,1.43),(-.624+t*.011,d*.439,1.417),(-.596+t*.012,d*.44,1.385),(-.588,d*.398,1.359)],.013,red,F,7,3)
    for i in range(2):
        def tail(u,v):
            w=(.011+.075*sin(pi*v)**.8)*(1-v*.38)
            x=-.607+(.458-i*.099)*v
            y=d*(.418+.029*sin(v*pi*2)+.042*v+.019*sin(v*15+u*5+i))
            z=1.389+(.113-i*.18)*sin(v*pi)-v*(.017+i*.205)+(u-.5)*w*1.74+.017*sin(v*10+u*4)
            return (x,y,z)
        surface(tail,9,24,lambda u,v:mix('8E0905','E82917',.53+.45*sin(6*u+9*v)),F,False,False,(.5,2))
        for u in (.11,.89):
            curve([V(tail(u,j/30))+V((0,.005*d,0)) for j in range(31)],.0021,cream,F,5,1)
        for j in range(4):
            v=.175+j*.179
            curve([V(tail(u,v+w))+V((0,.005*d,0)) for u,w in [(.5,-.053),(.29,0),(.5,.047),(.71,0),(.5,-.053)]],.0021,cream,F,5,2)
finish()
begin('Montura',pivot)
# Faldones de cuero moldeado y bordes de vivo
def skirt(u,v):
    x=-.29+1.07*u
    a=(v-.5)*1.924*(.935+.062*sin(5*pi*u)-.21*(2*u-1)**16)
    r=.384-.007*sin(pi*u)
    return x,r*sin(a),1.397+r*cos(a)
surface(skirt,40,28,lambda u,v:col('8A4324',.67+.32*sin(v*pi)+R.uniform(-.16,.21)),L,False,False)
for d in [-1,1]:
    for v,r,z,c in [(0,.012,0,dark),(.03,.003,.004,'ECA864'),(.082,.004,.002,'5D2C17')]:
        curve([V(skirt(i/42,v if d<0 else 1-v))+V((0,z*d,z)) for i in range(43)],r,c,L,6,1)
    # Grabado floral sobre la piel
    for i in range(4):
        u=.18+.208*i
        for j in range(6):
            theta=j*pi/3
            path=[]
            for k in range(9):
                t=tau*k/8
                x=.031+.029*cos(t)
                y=.013*sin(t)
                a=u+x*cos(theta)-y*sin(theta)
                b=.176+x*sin(theta)+y*cos(theta)
                path.append(V(skirt(a,b if d<0 else 1-b))+V((0,.004*d,.002)))
            curve(path,.0021,'C07846',L,4,1)
for u in [0,1]:
    curve([skirt(u,i/27) for i in range(28)],.013,dark,L,8,1)
# Asiento de vaqueta, borrén delantero, teja y pomo
volX([(-.202,.061,1.77,1.845),(-.148,.196,1.738,1.914),(-.075,.207,1.721,1.903),(.016,.17,1.734,1.833),(.145,.171,1.739,1.806),(.34,.186,1.727,1.806),(.46,.21,1.714,1.855),(.555,.23,1.7,1.924),(.603,.198,1.74,1.935),(.643,.132,1.762,1.891),(.65,.028,1.808,1.84)],lambda u,v:mix('461F13','A8582C',.58+.37*cos(tau*u)),L,32,3)
lathe(-.14,0,[(1.882,.072),(1.917,.061),(1.94,.038),(1.993,.034),(2.016,.04),(2.023,.061),(2.031,.068),(2.052,.067),(2.057,.06)],tan,L,28)
cyl(-.14,0,2.052,.059,.008,brass,G,32)
star((-.14,0,2.061),(.045,0,0),(0,.045,0),dark,L)
for d in [-1,1]:
    curve([(-.18,.151*d,1.823),(-.13,.197*d,1.821),(-.08,.206*d,1.811),(.014,.172*d,1.785),(.145,.171*d,1.773),(.34,.187*d,1.767),(.46,.211*d,1.787),(.555,.23*d,1.812),(.603,.198*d,1.837),(.642,.131*d,1.829)],.008,'BF7542',L)
    for x in [-.093,.628]:
        # Correas, botones de latón y estribos de fundición
        def belt(u,v):
            a=.56+1.09*v
            return x+(u-.5)*.078+v*.062,d*(.402*sin(a)+.043*v),1.392+.403*cos(a)
        surface(belt,3,18,tan,L,False,False)
        for u in (0,1):
            curve([belt(u,i/15) for i in range(16)],.006,dark,L,6,1)
        for i in range(6):
            a=.21+.112*i
            ball(V(belt(.5,a))+V((0,.002*d,.002)),(.007,.007,.007),dark,L,7,4)
        ball((x,d*.249,1.724),(.043,.024,.04),brass,G,16,8,(.62*d,0,0))
        ball((x,d*.267,1.74),(.03,.014,.026),brass2,G,12,8,(.62*d,0,0))
        curve([V(belt(u,v))+V((0,.007*d,.004)) for u,v in [(-.1,.6),(-.1,.71),(1.1,.71),(1.1,.6),(-.1,.6)]],.006,brass,G,6,2)
        xx=x+.062
        yy=.444*d
        curve([(xx-.038,yy,1.349),(xx+.038,yy,1.349),(xx+.086,yy,1.181),(xx+.08,yy,1.155),(xx-.08,yy,1.155),(xx-.086,yy,1.181),(xx-.038,yy,1.349)],.012,'C0A079',G,8,4)
        box((xx,yy,1.158),(.167,.074,.019),steel,G,.007)
    # Lazo visto en tres vueltas
    curve([(-.068,.226*d,1.74),(-.017,.282*d,1.746),(.028,.293*d,1.731),(.038,.24*d,1.687)],.023,dark,L,9,3)
    for j in range(3):
        path=[]
        for i in range(43):
            a=tau*i/42
            t=.235-.018*j
            path.append((.121-.098*cos(a)+.165*sin(a)*.56+.008*j,d*(.356+.094*sin(a)+.012*j),1.506-t*sin(a)-.026*cos(a)))
        curve(path,.014,lambda u,v:mix('AC6D33','F8C888',.55+.4*sin(tau*(u*3-v*18))),L,8,1)
finish()
# Cámara de aire: gajos radiales con soldaduras perimetrales y zócalo bicolor
begin('Inflable')
cyl(0,0,.006,2.382,.228,'971915',P,88,.062)
def pad(u,v):
    a=tau*u
    r=.318+1.78*v
    h=.284+.035*(abs(sin(a*12))**.63)*(.36+.64*v)+.012*sin(pi*v)
    return r*cos(a),r*sin(a),h
surface(pad,192,8,lambda u,v:mix('E7BD89','FDE6B7',(.51+.41*abs(sin(u*tau*12)))*(.44+.56*v)),P,True,False,(22,6))
lathe(0,0,[(.206,.334),(.293,.336),(.324,.365),(.354,.402),(.36,.455),(.33,.5),(.297,.521)],red,P,72)
def wall(u,v):
    a=tau*u;t=tau*v
    mod=.989+.011*(abs(sin(a*12))**.4)
    r=2.183+.32*cos(t)*mod
    return r*cos(a),r*sin(a),.492+.39*sin(t)*mod
surface(wall,192,32,lambda u,v:mix('C7180D','DF2512',abs(sin(12*u*tau))**.65),P,True,False,(24,6))
for v in [.135,.359,.859,.64]:
    p=wall(0,v)
    ring((0,0,p[2]),(p[0],0,0),(0,p[0],0),.021,cream,P,112,6)
for v in [.103,.391,.891,.609]:
    p=wall(0,v)
    ring((0,0,p[2]),(p[0],0,0),(0,p[0],0),.012,ink,P,112,6)
# Aplicaciones en lona
for i in range(24):
    a=(i+.5)*tau/24
    for r,sz in [(2.506,.157),(1.857,.125)]:
        idx=len(verts)
        star((r*cos(a),r*sin(a),.5),(-sz*sin(a),sz*cos(a),0),(0,0,sz),cream,P)
        for idx_v in range(idx,len(verts)):
            x,y,z=verts[idx_v]
            rho=2.183+(.326 if r>2 else -.326)*sqrt(1-((z-.492)/.39)**2)
            angle=atan2(y,x)
            verts[idx_v]=(rho*cos(angle),rho*sin(angle),z)
for z,r,h,c in [(.026,2.85,.20,'99150E'),(.21,2.77,.112,red)]:
    box((0,-r+.346,z+h*.5),(.963,.841,h),c,P,.084)
for i in range(5):
    box((-.36+i*.18,-2.557,.335),(.193,.736,.057),cream,P,.028)
finish()
# Pupitre, paro de emergencia, control manual y monitor
begin('Control')
cx,cy=2.68,-.635
box((cx,cy,.494),(.612,.464,.94),ink,M,.023)
box((cx,cy,.524),(.565,.479,.842),red,P,.015)
for d in [-1,1]:
    box((cx+d*.278,cy,.49),(.024,.495,.94),steel,G,.009)
box((cx,cy,.985),(.675,.517,.104),iron,M)
box((cx,cy,1.039),(.621,.462,.016),ink,B,.004)
box((cx-.08,cy+.103,1.049),(.289,.166,.022),'29444A',E,.009)
for j in range(7):
    box((cx-.193+j*.038,cy+.099,1.062),(.016,.044+.039*sin(j),.004),'5CF2D1',E,.001)
for j in range(4):
    cyl(cx-.221+j*.072,cy-.051,1.048,.027,.013,'9CEE89' if j%2==0 else cream,P,12)
cyl(cx+.191,cy+.113,1.048,.071,.019,'FFBA0D',P)
cyl(cx+.191,cy+.113,1.063,.045,.075,red,P)
cyl(cx+.191,cy-.095,1.048,.062,.026,iron,B)
curve([(cx+.191,cy-.095,1.058),(cx+.145,cy-.107,1.179)],.014,steel,G)
ball((cx+.145,cy-.107,1.179),(.042,)*3,red,P)
star((cx,cy-.241,.56),(.226,0,0),(0,0,.226),cream,P)
finish()
# Sonido de dos vías
for d in [-1,1]:
    begin('BocinaL' if d<0 else 'BocinaR')
    x,y=d*1.98,1.92
    cyl(x,y,.016,.236,.041,iron,M,25)
    cyl(x,y,.042,.033,1.021,ink,M,16)
    cyl(x,y,.57,.042,.087,steel,M,16)
    box((x,y,1.404),(.481,.394,.794),black,B,.049)
    box((x,y-.192,1.412),(.434,.033,.734),iron,M,.014)
    for z,r in [(1.303,.178),(1.632,.091)]:
        ball((x,y-.226,z),(r,.041,r),'161419',B,24,8)
        ring((x,y-.23,z),(r,0,0),(0,0,r),.012,red,P,30,6)
        ring((x,y-.245,z),(r*.85,0,0),(0,0,r*.85),.013,iron,B,24,6)
        ball((x,y-.26,z),(.37*r,.042,.37*r),iron,M,18,8)
    box((x,y-.224,1.079),(.134,.022,.027),brass,G,.004)
    rot=Euler((0,0,-d*.355)).to_matrix()
    verts[:]=[tuple(rot@(V(point)-V((x,y,0)))+V((x,y,0))) for point in verts]
    finish()

for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type=='VIEW_3D':
            view=area.spaces.active
            view.shading.type='MATERIAL'
            view.overlay.show_overlays=False
            view.region_3d.view_distance=7.1
            view.region_3d.view_location=(0,0,.96)
            view.region_3d.view_rotation=V((3.4,5.2,-2.54)).to_track_quat('-Z','Y')
out=root/'public'/'3d'
out.mkdir(parents=True,exist_ok=True)
bpy.ops.wm.save_as_mainfile(filepath=str(root/'studio'/'blender'/'bravio.blend'),compress=True)
bpy.ops.export_scene.gltf(filepath=str(out/'bravio.glb'),export_format='GLB',export_vertex_color='MATERIAL',export_yup=True)
