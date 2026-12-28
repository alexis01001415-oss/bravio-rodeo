"""Bravío · toro pinto y cuadrilátero hinchable. Blender 5.1, metros.
Ejecutar desde una copia del repositorio. La orientación del morro es −X.
blender --background --factory-startup --python studio/blender/bravio.py
"""
import bpy, bmesh
from math import sin,cos,sqrt,exp,pi,tau,atan2,copysign
from mathutils import Vector as V, Euler
import pathlib, random, numpy as np
from functools import lru_cache
root=pathlib.Path(__file__).resolve().parents[2]
scene=bpy.context.scene
if bpy.data.filepath or bpy.data.is_dirty:
    raise RuntimeError("Ejecutar en una sesión nueva de Blender con --factory-startup.")
for ob in list(scene.objects): bpy.data.objects.remove(ob,do_unlink=True)
for data in (bpy.data.meshes,bpy.data.materials,bpy.data.images):
    for item in list(data):
        if not item.users: data.remove(item)
scene.render.engine='CYCLES'
scene.cycles.samples=16
scene.render.resolution_x=1280
scene.render.resolution_y=800
scene.render.resolution_percentage=100
scene.view_settings.look='AgX - Medium High Contrast'
R=random.Random(8264)
rng=np.random.default_rng(143)
def pixels(name,a,linear=True):
    h,w=a.shape[:2]
    img=bpy.data.images.new(name,w,h,alpha=False)
    img.colorspace_settings.name='Non-Color' if linear else 'sRGB'
    a=np.clip(a,0,1)
    if not linear: a=np.where(a<=.04045,a/12.92,((a+.055)/1.055)**2.4)
    img.pixels.foreach_set(np.concatenate((a,np.ones((h,w,1))),axis=-1).astype(np.float32).ravel())
    img.pack()
    return img
def field(x,y,m,n=None):
    n=n or m
    h=rng.standard_normal((n,m)).astype(np.float32)
    u=x*m; v=y*n
    i=np.floor(u).astype(np.int32)
    j=np.floor(v).astype(np.int32)
    u=u-i;v=v-j
    u=u*u*(3-2*u);v=v*v*(3-2*v)
    return (h[j%n,i%m]*(1-u)+h[j%n,(i+1)%m]*u)*(1-v)+(h[(j+1)%n,i%m]*(1-u)+h[(j+1)%n,(i+1)%m]*u)*v
def normal(name,a):
    xyz=np.stack((np.roll(a,1,1)-a,np.roll(a,1,0)-a,np.ones_like(a)),axis=2)
    return pixels(name,xyz/np.linalg.norm(xyz,axis=2,keepdims=True)*.5+.5)
def maps():
    v,u=np.mgrid[:384,:384].astype(np.float32)/384
    a=sum(field(u,v,m)*b for m,b in [(8,.6),(32,.31),(128,.26),(360,.115)])
    leather=normal('Vaqueta granulada',a)
    b=field(u,v,9)*.026+field(u,v,18)*.007
    h=field(u,v,5)*.55+field(u,v,20)*.132+field(u,v,125)*.018
    h+=np.maximum(0,field(u+b,v,25,4)-.97)*field(u,v,5)*.61
    h+=np.maximum(0,field(u,v+b,4,27)-.98)*field(u,v,5)*.27
    h+=np.sin(2*pi*131*u)*.014+np.sin(2*pi*131*v)*.011
    vinyl=normal('Vinilo · pliegues',h)
    # Mechones en dirección longitudinal con ligeros remolinos
    v,u=np.mgrid[:512,:512].astype(np.float32)/512
    w=u+field(u,v,4)*.017+field(u,v,12)*.003
    t=field(w,v,388,64)*.22+field(w,v,173,9)*.22+field(w,v,421,120)*.17+field(w,v,46,7)*.15
    wool=normal('Pelo corto',t)
    return leather,vinyl,wool
leather,vinyl,wool=maps()
def coat(head=False):
    # Coordenada transversal continua, costura en el vientre
    dim=512 if head else 1024
    v,u=np.mgrid[:dim,:dim].astype(np.float32)/dim
    def warp():
        return sum(field(u,v,f)*a for f,a in [(5,.015),(13,.016),(27,.0077),(65,.0035),(150,.0014),(288,.00072)])
    x=u+warp()
    y=v+warp()
    def blob(cx,cy,rx,ry,s=0):
        return 1-((x-cx+(y-cy)*s)/rx)**2-((y-cy)/ry)**2
    if head:
        mask=np.maximum.reduce((blob(.511,.804,.086,.167,.14),blob(.501,.7,.024,.148,-.03),blob(.526,.931,.144,.138),blob(.517,.516,.011,.11,.06)))
    else:
        spots=[(.29,.449,.059,.086,.12),(.243,.531,.037,.066,.32),(.326,.542,.027,.071,-.08),(.313,.624,.032,.061,-.21),(.146,.49,.101,.071,.19),(.155,.365,.034,.056),(.218,.335,.024,.044,-.15),(.186,.627,.033,.04),(.42,.504,.066,.071),(.371,.76,.021,.043,.18),(.267,.789,.042,.046),(.337,.228,.029,.044),(.209,.19,.031,.051,.35),(.275,.091,.016,.044),(.765,.355,.076,.086),(.826,.468,.093,.126,.13),(.758,.553,.064,.086,.31),(.703,.643,.031,.071,.12),(.636,.742,.034,.052),(.724,.824,.016,.036,.35),(.786,.701,.04,.064),(.687,.208,.031,.068,-.3),(.857,.178,.027,.037),(.596,.557,.067,.087),(.536,.481,.074,.103,-.1)]
        mask=-np.maximum.reduce([blob(*q) for q in spots])
    w=u+field(u,v,5)*.006+field(u,v,21)*.001
    hairs=field(w,v,dim-10,dim//11)*.065+field(w,v,dim//2,dim//17)*.04+field(u,v,dim)*.022
    mask=np.clip(.5+mask*8+hairs*3,0,1)
    shade=field(u,v,7)*.05+field(u,v,26)*.028+field(u,v,77)*.016
    black=np.array([.067,.059,.054])+((shade+hairs)*.46)[...,None]
    white=np.array([.924,.9,.84])+((shade+hairs)*.52)[...,None]
    if head:
        global hairmask
        hairmask=mask
    return pixels('Frente · lucero' if head else 'Piel · pinta',black+(white-black)*mask[...,None],False)
def material(name,metal,rough,relief=None,base=None,spec=.5):
    mat=bpy.data.materials.new(name)
    nodes=mat.node_tree.nodes;links=mat.node_tree.links
    p=nodes.get('Principled BSDF')
    p.inputs['Metallic'].default_value=metal
    p.inputs['Roughness'].default_value=rough
    p.inputs['Specular IOR Level'].default_value=spec
    c=nodes.new('ShaderNodeVertexColor')
    c.location=(-340,460)
    c.layer_name='COLOR_0'
    color=c.outputs[0]
    if base:
        tex=nodes.new('ShaderNodeTexImage');tex.image=base;tex.location=(-840,460)
        comb=nodes.new('ShaderNodeMix');comb.data_type='RGBA';comb.blend_type='MULTIPLY';comb.location=(-113,445);comb.inputs[0].default_value=1
        links.new(color,comb.inputs[6]);links.new(tex.outputs[0],comb.inputs[7])
        color=comb.outputs[2]
    links.new(color,p.inputs[0])
    if relief:
        maps,strength=relief
        n=nodes.new('ShaderNodeNormalMap')
        n.location=(-335,0)
        n.inputs['Strength'].default_value=strength
        tex=nodes.new('ShaderNodeTexImage');tex.location=(-704,0);tex.image=maps
        links.new(tex.outputs[0],n.inputs['Color']);links.new(n.outputs['Normal'],p.inputs['Normal'])
    return mat
mats=[material(*x) for x in [
    ('Pelo · negro',0,.64,(wool,.68),None,.26),
    ('Piel · engrasada',0,.43,(leather,.63)),
    ('Acero pulido',.81,.23),
    ('Caucho',.015,.55,None,None,.35),
    ('PVC · satinado',.015,.386,(vinyl,1.12),None,.42),
    ('Cristal',.15,.14),
    ('Asta · marfil',.03,.39,(leather,.34)),
    ('Acero · pavonado',.69,.37),
    ('Pelo · bicolor',0,.69,(wool,.77),coat(),.25),
    ('Pelo · frontal',0,.64,(wool,.64),coat(True),.23),
    ('Cuerda de sisal',0,.73,(wool,.73))]]
H,L,G,B,P,E,F,M,C,D,S=range(11)
ink='17161A';black='141419';coal='30282A';tan='955134';dark='44261A'
brass='C99958';brass2='936241';cream='EEE2C5';red='C4051C';iron='3F4245';steel='CBD0D2';grey='A5A6A7'
def ss(x,p):return copysign(abs(x)**p,x)
def soft(x):return max(0,min(1,x))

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
def rod(p0,p1,r,c,m,n=16):
    a=V(p0);b=V(p1);shift=(b-a).normalized()*min(.003,(b-a).length*.2,r*.16)
    curve([(*a,.865*r),(*(a+shift),r),(*(b-shift),r),(*b,.865*r)],None,c,m,n,1)
def bolt(x,y,z,r=.018):
    cyl(x,y,z,r*1.32,.004,steel,G,12)
    cyl(x,y,z+.004,r,.73*r,'969698',G,6)
    cyl(x,y,z+.004+.73*r,r*.53,.001,'383932',M,6)
# Partes mecánicas. Los auxiliares locales insertan piezas repetidas sin crear nodos adicionales.
def orient(start,pivot,rotation):
    o=V(pivot); rot=Euler(rotation).to_matrix()
    verts[start:]=[tuple(o+rot@(V(p)-o)) for p in verts[start:]]
def block(pos,size,c,m,rot=(0,0,0),b=.004):
    start=len(verts)
    box(pos,size,c,m,b)
    orient(start,pos,rot)
def plate(a,b,r,c,m,n=12):
    # Un tramo recto prescinde de redondeos añadidos en piezas diminutas.
    curve([a,b],r,c,m,n,1)
def screw(point,axis,r=.012):
    p=V(point);d=V(axis)*r
    plate(p,p+d*.24,r*1.29,steel,G,10)
    plate(p+d*.19,p+d*.82,r,'A8ADB0',G,6)
    plate(p+d*.81,p+d*.85,r*.47,'232730',B,6)
def brace(a,b,width,depth,c,m):
    diff=V(b)-V(a)
    block((V(a)+V(b))/2,(width,depth,diff.length),c,m,diff.to_track_quat('Z','Y').to_euler())
# Las superficies de la fundición tienen un grano distinto al de los vástagos cromados.
u,v=np.mgrid[:160,:160].astype(np.float32)/160
metalmap=normal('Fundición · grano',rng.standard_normal(u.shape).astype(np.float32)*.036+field(u,v,20)*.07)
CAST=len(mats)
mats.append(material('Fundición · esmalte horneado',.46,.42,(metalmap,.63)))
graphite='31383F';gun='485058';oxide='912C1F';burnish='8B9499';petrol='315568'; machinery='274457'
# Dos grupos motrices separados por un colector giratorio. Las proporciones son
# ilustrativas. Véanse el manual y los límites de representación en README.md.
# Todo lo que se define con coordenadas de escena se genera antes de establecer
# el pivote local del cabezal.
claret='962F22'; signal='E4A037'; slate='44555B'; darksteel='252B2F'
motorcoat='305967'; flange='547787'
def motorfan(x,front,back,z):
    ax=lambda y:(x,y,z)
    for a,b,r,c,m in [(front,front+.042,.093,motorcoat,CAST),
                      (front+.04,front+.055,.095,flange,CAST),
                      (front+.05,back-.035,.074,motorcoat,CAST),
                      (back-.044,back-.024,.096,flange,CAST),
                      (back-.025,back,.091,burnish,M)]:
        rod(ax(a),ax(b),r,c,m,24)
    for j in range(20):
        a=tau*j/20
        block((x+.082*sin(a),(front+back+.011)/2,z+.082*cos(a)),
              (.006,back-front-.07,.024),flange,CAST,(0,a,0),.0015)
    for s in (-1,1):
        for d in (-1,1):
            px=x+.061*s;pz=z+.061*d
            plate((px,front+.043,pz),(px,back-.036,pz),.004,steel,G,7)
            screw((px,front,pz),(0,-1,0),.006)
    plate(ax(front),ax(front-.002),.082,black,B,32)
    for j in range(4):
        r=.018+j*.0178
        ring(ax(front-.005),(r,0,0),(0,0,r),.0029,flange,CAST,28,4)
    for j in range(10):
        a=tau*j/10
        plate(ax(front-.004),(x+.084*cos(a),front-.004,z+.084*sin(a)),.0028,motorcoat,CAST,5)
    rod(ax(front-.002),ax(front-.009),.023,motorcoat,CAST)
    # Caja de bornes y leyenda de tensión sobre la carcasa del motor.
    y=front+.114
    box((x-.083,y,z),(.052,.111,.089),motorcoat,CAST,.007)
    box((x-.112,y,z),(.009,.126,.101),flange,CAST,.004)
    for a in [-1,1]:
        for b in [-1,1]:screw((x-.117,y+.052*a,z+.039*b),(-1,0,0),.005)
    box((x-.117,y,z),(.004,.074,.054),'D1D0BB',G,.001)
    for j in range(5):
        box((x-.12,y-.012,z+.014-j*.008),(.002,.032,.0025),black,B,.0006)
    box((x-.12,y+.019,z),(.002,.022,.042),signal,B,.0005)
    curve([(x-.122,y+.015,z+.016),(x-.122,y+.023,z),(x-.122,y+.014,z+.001),(x-.122,y+.021,z-.016)],.0016,black,B,5,1)
    for j in range(3):
        rod((x-.089,y+.054+j*.01,z),(x-.089,y+.064+j*.01,z),.012,brass if j==1 else steel,G,8)

def flange_ring(z,r,h,n,paint):
    cyl(0,0,z,r,h,paint,CAST,48)
    for j in range(n):
        a=tau*j/n+pi/n
        bolt((r-.022)*cos(a),(r-.022)*sin(a),z+h,.009)
def facecap(x,y,z,r,sign):
    for a,b,rr,c,m in [(0,.2,1,slate,CAST),(.18,.25,.85,burnish,G),(.24,.29,.67,gun,M),(.27,.36,.43,burnish,G),(.36,.41,.28,ink,B)]:
        rod((x,y+a*r*sign,z),(x,y+b*r*sign,z),r*rr,c,m,24)
    for j in range(6):
        a=j*tau/6
        screw((x+r*.78*cos(a),y+sign*.24*r,z+r*.78*sin(a)),(0,sign,0),r*.09)

# Soporte de suelo. Cruz de cuatro patines abiertos, cuatro diagonales y
# estabilizadores de sección menor que se alojan en el bastidor.
begin('Motor')
box((0,0,.078),(.43,.408,.04),graphite,CAST,.009)
for k in range(4):
    t=pi/4+k*pi/2
    start=len(verts)
    box((.29,0,.067),(.386,.112,.092),graphite,CAST,.006)
    box((.464,0,.067),(.044,.123,.105),slate,CAST,.005)
    box((.557,0,.061),(.189,.083,.071),claret,CAST,.004)
    box((.648,0,.061),(.012,.085,.073),ink,B,.0035)
    box((.585,0,.024),(.172,.154,.019),gun,M,.003)
    box((.585,0,.011),(.171,.153,.022),black,B,.006)
    for side in [-1,1]:
        bolt(.584,.056*side,.033,.009)
        screw((.459,.062*side,.065),(0,side,0),.013)
    bolt(.421,0,.113,.014)
    for xr in [.53,.56,.59]:
        cyl(xr,0,.096,.006,.0015,black,B,10)
    # Cada travesaño nace en el patín y se une al soporte de la caja central.
    brace((.371,0,.101),(.143,0,.321),.058,.073,slate,CAST)
    block((.333,0,.137),(.145,.092,.016),graphite,CAST,(0,.81,0))
    for side in [-1,1]:
        curve([(.318,side*.039,.112),(.351,side*.039,.117),(.414,side*.039,.114)],.004,burnish,M,6,1)
    orient(start,(0,0,0),(0,0,t))
# Motor inferior transversal, conectado a la caja fija de giro.
box((0,0,.199),(.249,.241,.212),machinery,CAST,.016)
for side in [-1,1]:
    rod((side*.118,0,.199),(side*.14,0,.199),.087,flange,CAST,24)
    rod((side*.138,0,.199),(side*.149,0,.199),.061,gun,M,22)
    for j in range(6):
        a=j*tau/6
        screw((side*.14,.076*cos(a),.199+.076*sin(a)),(side,0,0),.006)
rod((0,-.104,.203),(0,-.139,.203),.093,gun,CAST,26)
motorfan(0,-.368,-.133,.203)
box((0,-.183,.096),(.17,.209,.039),slate,CAST,.004)
box((0,-.156,.069),(.131,.187,.037),graphite,CAST,.005)
curve([(-.089,-.17,.203),(-.104,-.141,.167),(-.142,-.107,.128),(-.192,-.025,.163),(-.168,.03,.235),(-.091,.121,.229)],.009,ink,B,8,4)
# Receptáculo de conexión y placa de identificación.
box((0,.167,.183),(.215,.112,.162),graphite,CAST,.01)
box((0,.218,.183),(.223,.016,.166),slate,CAST,.004)
for x in [-.05,.05]:
    rod((x,.223,.18),(x,.241,.18),.036,gun,M)
    rod((x,.237,.18),(x,.246,.18),.031,ink,B)
    for y in [-1,1]: screw((x+.027*y,.226,.217),(0,1,0),.006)
# Colector y unión entre el accionamiento fijo y el plato giratorio.
flange_ring(.291,.201,.028,12,graphite)
for z,r,h,c,m in [(.318,.159,.019,slate,CAST),(.336,.131,.018,steel,G),(.354,.119,.045,black,B),(.399,.138,.012,burnish,G)]:
    cyl(0,0,z,r,h,c,m,48)
for z in [.36,.38,.389]:ring((0,0,z),(.119,0,0),(0,.119,0),.004,brass,M,44,5)
base=finish()

# Rotor azimutal. La corona, el segundo motorreductor y la cuna giran
# solidariamente. La horquilla se cierra en la articulación transversal.
begin('Rotor')
flange_ring(.411,.206,.022,12,graphite)
cyl(0,0,.429,.18,.024,claret,CAST,40)
box((0,0,.463),(.426,.35,.031),darksteel,CAST,.008)
box((0,0,.482),(.368,.303,.014),gun,CAST,.005)
for s in (-1,1):
    for d in (-1,1):
        bolt(.19*s,.152*d,.478,.011)
box((.056,.054,.581),(.227,.174,.192),machinery,CAST,.021)
rod((.131,-.023,.578),(.131,-.065,.578),.085,burnish,G)
motorfan(.131,-.287,-.061,.578)
facecap(.062,.136,.581,.089,1)
# Cárter con tapa lateral y pernos perimetrales sobre el conjunto reductor.
box((-.117,-.026,.589),(.129,.253,.196),slate,CAST,.015)
box((-.179,-.026,.59),(.028,.242,.193),graphite,CAST,.009)
for d in (-1,1):
    for s in (-1,1):screw((-.195,-.026+.098*d,.59+.084*s),(-1,0,0),.009)
for j in range(6):
    block((-.194,-.026,.546+.017*j),(.012,.151,.009),slate,CAST,(0,-.26,0),.003)
curve([(.042,-.092,.578),(.019,-.067,.548),(.004,-.098,.511),(-.037,-.188,.538),(-.065,-.237,.555),(-.129,-.191,.542),(-.127,-.139,.551)],.009,ink,B,8,5)
curve([(-.088,.128,.594),(-.133,.171,.56),(-.11,.212,.519),(-.026,.181,.495),(.073,.129,.487)],.011,black,B,8,4)
# Carcasa del eje basculante. Rótula central y dos soportes de cojinete.
for s in [-1,1]:
    sy=.134*s
    block((-.026,sy,.688),(.154,.055,.235),motorcoat,CAST,(0,.19,0),.012)
    rod((0,sy-.032,.82),(0,sy+.032,.82),.068,motorcoat,CAST,26)
    facecap(0,.163*s,.82,.064,s)
    rod((0,.071*s,.82),(0,.115*s,.82),.043,burnish,G,24)
    brace((-.14,sy,.618),(-.041,sy,.79),.02,.062,flange,CAST)
    for j in range(4):
        block((-.027,sy+s*.029,.652+j*.019),(.138,.016,.009),flange,CAST,(0,-.08,0),.002)
rod((0,-.119,.82),(0,.119,.82),.034,steel,G,28)
rotor=finish()
rotor.parent=base

# Cabezal articulado. La placa de apoyo se desplaza con el toro, manteniendo
# el centro del cardán en el mismo punto que el cojinete del rotor.
begin('Cabezal')
ball((0,0,.82),(.071,.076,.068),burnish,M,32,16)
cyl(0,0,.835,.054,.092,gun,M,30)
box((0,0,.915),(.283,.145,.038),slate,CAST,.005)
for side in [-1,1]:
    box((0,.117*side,.945),(.607,.062,.042),graphite,CAST,.007)
    box((0,.117*side,.968),(.612,.062,.012),black,B,.004)
    box((0,.117*side,.976),(.612,.061,.009),burnish,M,.002)
    for s in [-1,1]:
        screw((.272*s,.117*side,.924),(0,0,-1),.011)
        box((.308*s,.117*side,.944),(.014,.058,.044),ink,B,.003)
        box((.211*s,.147*side,.943),(.084,.015,.038),burnish,G,.003)
        screw((.21*s,.156*side,.942),(0,side,0),.009)
    box((.203*side,0,.937),(.057,.227,.046),gun,CAST,.004)
    box((.203*side,0,.977),(.064,.212,.038),black,B,.004)
capJoint=finish()
capJoint.parent=base
capJoint.location=(0,0,.82)
for vert in capJoint.data.vertices:vert.co.z-=.82
capJoint.data.update()

# Almohadillado taurino. La sección del lomo es redonda y los flancos
# descienden con una transición casi vertical hasta las dos ancas.
pivot=(0,0,1.02)
begin('Toro',pivot)
profile=[(-.827,.038,1.167,1.463),(-.789,.211,1.015,1.57),(-.72,.316,.902,1.67),(-.61,.363,.87,1.741),(-.456,.37,.871,1.768),(-.295,.362,.912,1.718),(-.112,.355,.96,1.689),(.083,.342,.974,1.672),(.255,.351,.968,1.686),(.414,.373,.941,1.708),(.579,.39,.921,1.734),(.714,.38,.912,1.713),(.813,.333,.914,1.665),(.878,.232,.921,1.564),(.908,.117,1.009,1.476),(.914,.024,1.231,1.351)]
def skin(u,v):
    x,r,b,t=spline(profile,v)
    a=tau*(u-.5)
    y=ss(sin(a),.86)*r
    z=ss(cos(a),.849 if cos(a)>0 else .315)
    knee=max(0,-cos(a))
    hip=max(soft((x-.44)*2.85),soft((-.18-x)*2.7))
    z=(t+b)*.5+z*(t-b)*.5+hip*knee*exp(-(y/.121)**2)*.164
    y*=1-.097*hip*knee**2
    x-=.044*hip*exp(-(y/.067)**2)*soft((x-.65)*6.7)*soft((1.44-z)*2.7)
    w=(.0017*sin(a*11+x*7)+.0013*sin(a*22-x*8)+.0016*sin(a*7+x*9))*(.5+hip)
    return V((x,y+w*sin(a),z+w*cos(a)))
def shade(u,v):
    x,y,z=skin(u,v)
    f=1-.21*soft((1.3-z)*3)-.46*exp(-((x+.744)/.119)**2-(y/.251)**2)
    f-=.41*soft((z-1.47)*6)*soft((.46-abs(x-.097))*10)
    return col('FFFFFF',max(.24,f))
surface(skin,62,45,shade,C,False,False,(1,1))
# Juntas del tapizado bajo el vientre
for d in [-1,1]:
    def endtrim(i):
        return skin(.5+d*.392,.073+.844*i)+V((0,.004*d,-.001))
    curve([endtrim(i/45) for i in range(46)],.009,'3F3530',L,7,1)
# Rabo flexible y borla negra de crin
curve([(.829,0,1.559,.024),(.918,.002,1.479,.031),(.941,.025,1.271,.024),(.963,.046,1.113,.02),(.976,.037,.981,.022),(1.038,-.013,.91,.009)],None,ink,H,10,5)
for i in range(12):
    y=R.uniform(-.019,.019)
    curve([(.96,.047,1.057,.013),(.998,.024+y,.911,.014),(1.079+y,.013+y,.816,.011),(1.172+y*1.85,.035+y*1.52,.786+.75*y,.001)],None,R.choice([ink,'251F1A','141515']),H,5,2)
# Secciones inclinadas del testuz, las órbitas y la mandíbula
muzzle0=V((-1.236,0,1.139))
axis=V((.735,0,.678)).normalized()
up=V((-axis.z,0,axis.x))
side=V((0,1,0))
skull=[(-.038,.088,.066,.076),(.016,.129,.072,.079),(.078,.137,.106,.096),(.132,.137,.121,.103),(.19,.154,.138,.107),(.239,.188,.16,.125),(.296,.221,.19,.149),(.351,.251,.219,.169),(.408,.253,.241,.176),(.46,.256,.253,.182),(.501,.257,.252,.168),(.546,.248,.237,.153),(.591,.216,.182,.101),(.649,.158,.122,.017),(.693,.053,.047,-.059)]
def facepoint(u,v):
    a=tau*(u-.5)
    t,r,b,h=spline(skull,v)
    c=cos(a)
    z=(h+b)/2*(ss(c,.88)-1)+h
    y=ss(sin(a),.794)*r
    cheek=exp(-((t-.334)/.075)**2)
    z+=.011*exp(-((t-.15)/.11)**2-(y/.065)**2)
    z+=.019*exp(-((t-.413)/.072)**2-((abs(y)-.158)/.066)**2)
    z-=.021*cheek*exp(-((abs(y)-.182)/.04)**2)
    y+=.01*sin(2*a)*exp(-((t-.255)/.098)**2)
    return muzzle0+axis*t+side*y+up*z+V((.052*soft((.074-t)/.08),0,0))
surface(facepoint,60,42,lambda u,v:col('FFFFFF',.61+.39*sin(pi*u)**2),D,False,False,(1,1))
# Hocico de goma texturada con ollares asimétricos biselados y belfo
def nose_shape(u,v):
    a=tau*u
    x,h,w=spline([(-1.325,.001,.001),(-1.322,.036,.055),(-1.309,.055,.096),(-1.286,.078,.136),(-1.25,.088,.153),(-1.203,.081,.148),(-1.161,.068,.098)],v)
    y=w*ss(sin(a),.88)
    z=1.143+h*ss(cos(a),.899)-.014*exp(-(y/.043)**2)+.027*soft((x+1.255)*9)
    rho=sqrt(((abs(y)-.093-.327*(z-1.157))/.03)**2+((z-1.157)/.039)**2)
    x+=(.038*exp(-(rho/.835)**4)-.014*exp(-((rho-1)/.298)**2))*soft((-1.209-x)*17)
    return x,y,z,rho
def rubber(u,v):
    x,y,z,r=nose_shape(u,v)
    return mix('08070A','372E2D',soft((r-.61)*3+v*.126+soft((x+1.226)*27)))
surface(lambda u,v:nose_shape(u,v)[:3],72,29,rubber,L,True,True,(2,2))
ball((-1.156,0,1.082),(.139,.118,.056),'251F1D',H,24,10,(0,-.284,0))
for d in [-1,1]:
    curve([(-1.284,0,1.06),(-1.272,d*.07,1.064),(-1.193,d*.117,1.096),(-1.118,d*.123,1.148)],.004,'140E0A',B,6)
    # Párpados finos y ojo lateral de vidrio oscuro
    u=.5+.141*d
    p=facepoint(u,.461)
    tangent=(facepoint(u,.482)-facepoint(u,.437)).normalized()
    across=(facepoint(u-.009*d,.461)-facepoint(u+.009*d,.461)).normalized()
    eye_normal=tangent.cross(across).normalized()
    if eye_normal.y*d<0:eye_normal=-eye_normal
    def eye(x,y,z):return tuple(p+tangent*x+eye_normal*y+across*z)
    ball(eye(0,-.009,0),(.035,.026,.027),'140D08',E,18,9)
    ball(eye(0,.005,0),(.02,.016,.019),'392311',E,15,8)
    ball(eye(0,.012,0),(.017,.012,.014),'090606',E,14,7)
    curve([(*eye(-.046,-.005,-.001),.004),(*eye(-.022,.013,.012),.007),(*eye(0,.016,.017),.009),(*eye(.027,.009,.013),.008),(*eye(.055,-.009,.002),.004)],None,'211919',L,7,3)
    curve([(*eye(-.04,-.005,-.002),.003),(*eye(-.02,.013,-.015),.004),(*eye(.006,.014,-.019),.006),(*eye(.043,-.004,0),.002)],None,'34241A',L,7,3)
    # Pabellón auricular cóncavo
    def ear(u,v):
        a=tau*u
        w=sin(pi*v)**.66
        x=-.827+.143*v+.018*w*sin(a)-.031*w*cos(a)**2
        y=d*(.146+.291*v)
        z=1.443-.043*v+.038*sin(v*pi)+cos(a)*(.067*w+.003)
        return x,y,z
    surface(ear,16,15,lambda u,v:mix('191719','473428',max(0,-sin(tau*u))**3*sin(pi*v)**.32),H)
    # Crecimiento mineral del asta, raíz estriada, base beige y punta oscura
    def ivory(u,v):
        c=mix('85735B','EFE0BE',soft((v-.06)*3.6))
        c=mix(c,'D1AD7A',soft((v-.51)*3.8))
        c=mix(c,'37271D',soft((v-.77)*4.4))
        return col(c,R.uniform(.86,1.12)*(.97+.08*sin(u*tau*7+v*6))*(.89+.11*cos(v*144)))
    curve([(-.901,d*.063,1.497,.071),(-.89,d*.169,1.547,.081),(-.877,d*.228,1.582,.079),(-.869,d*.313,1.588,.063),(-.867,d*.416,1.591,.045),(-.892,d*.492,1.618,.032),(-.946,d*.539,1.669,.018),(-.981,d*.547,1.71,.004)],None,ivory,F,20,7)
    for i in range(4):
        ring((-.877,d*(.23+i*.01),1.582),(.08-i*.001,0,0),(0,0,.08-i*.001),.0028,'9C8460',F,18,4)
# Mechones finos siguiendo la dirección del pelo
for i in range(680):
    u=R.uniform(.33,.67);v=R.uniform(.375,.87)
    p=facepoint(u,v)
    w=R.uniform(.0003,.0014)
    a=(facepoint(u+.002,v)-p).normalized()
    b=(facepoint(u,v-.004)-p).normalized()
    n=a.cross(b).normalized()
    if n.dot(up)<0:n=-n
    length=R.uniform(.008,.025)
    idx=len(verts)
    color=R.choice(['161618','211B1A','120F0D','171515']) if hairmask[int(v*512),int(u*512)]<.7 else R.choice(['F3F0E5','E4D9BA','CFBFA2'])
    vertex(p-a*w-n*.001,color,0,0);vertex(p+a*w-n*.001,color,1,0)
    vertex(p+b*length+n*.008+a*R.uniform(-.008,.008),color,.5,1);face((idx,idx+1,idx+2),B)
finish()

begin('Montura',pivot)
# Chaquetilla y asiento de vaqueta con costura perimetral
def saddle(u,v,thick=.022,wide=1):
    phi=sin(pi*u)**.31
    t=.321+.309*u
    a=(v-.5)*.279*(.624+.395*phi+.061*cos(u*3*pi))*wide
    p=skin(.5+a,t)
    p+=V((0,sin(a*tau),cos(a*tau)))*thick
    return p
surface(lambda u,v:saddle(u,v,.012,1.035),36,22,'3A2114',L,False,False,(3,3))
for d in (0,1):
    surface(lambda u,v:saddle(u,d)-V((0,0,v*.04)),36,2,dark,L,False,False)
    surface(lambda u,v:saddle(d,u)-V((0,0,v*.04)),24,2,dark,L,False,False)
surface(saddle,36,24,lambda u,v:mix('6E341C','98512A',.4+.49*sin(pi*v)*sin(pi*u)),L,False,False,(3,3))
for d in [0,1]:
    for g,m,c in [(0,.008,dark),(.021,.0025,'D29C59'),(.077,.003,'653421')]:
        curve([saddle(i/48,abs(d-g),.025) for i in range(49)],m,c,L,6,1)
    for i in range(32):
        rod(saddle((i+.23)/32,abs(d-.049),.024),saddle((i+.78)/32,abs(d-.049),.024),.0014,'E1B36A',L,4)
    for i in range(6):
        p=saddle(.067+i*.17,abs(d-.12),.024)
        ball(p,(.009,)*3,brass,G,8,5)
    curve([saddle(d,i/22,.017) for i in range(23)],.009,dark,L,6,1)
# Almohadilla central de poca altura con cantle y grip antideslizante
def pad(u,v):
    a=(.094+.812*u)
    return saddle(a,.5+(v-.5)*.677,
        .029+.021*sin(v*pi)*sin(u*pi)+.026*sin(pi*v)**.66*(abs(2*u-1)**2.37+.416*cos(2*u*pi)),.919-.096*sin(u*pi))
surface(pad,36,19,lambda u,v:mix('4F2817','8C4625',sin(pi*v)**.42),L,False,False,(2,2))
for i in [0,1]:
    curve([pad(j/32,i) for j in range(33)],.005,'AB6435',L,6,1)
    curve([pad(i,j/24) for j in range(25)],.009,'542812',L,7,1)
    surface(lambda u,v:pad(i,u)-V((0,0,v*.074)),24,3,'512716',L,False,False,(1,.5))
    surface(lambda u,v:pad(u,i)-V((0,0,v*.041)),32,2,'68381C',L,False,False,(1,.5))
    a=saddle(.117,abs(i-.21))
    for j in range(2):
        ball(a+V((.025*j,0,.016)),(.024,.024,.021),brass2,G,12,7)
        ball(a+V((.025*j,0,.026)),(.019,.018,.015),brass,G,12,6)
# Agarradera de cuerda trenzada de tres cabos
grip=[saddle(.117,.21),(-.229,-.135,1.783),(-.234,-.103,1.854),(-.218,-.04,1.872),(-.211,.048,1.874),(-.226,.119,1.839),(-.226,.132,1.762),saddle(.117,.79)]
for j in range(3):
    path=[]
    for i in range(88):
        t=i/87;a=tau*(t*8+j/3)
        p=V(spline(grip,t))
        d=(V(spline(grip,t+.001))-V(spline(grip,t-.001))).normalized()
        left=d.cross(V((1,0,0))).normalized()
        path.append(p+.009*(sin(a)*left+cos(a)*d.cross(left)))
    curve(path,.0104,lambda u,v:mix('9D6A33','DAC189',.53+.44*cos(tau*(u+v*19))),S,6,1)
finish()

# Piso de PVC termo-soldado, canales ondulados con ribetes de plata
begin('Inflable')
# Base con un hueco real. El perfil interior rodea los cuatro pies y
# deja pasar el eje. El perfil exterior redondea las esquinas del tapiz.
def speedway(u,v):
    i=round(u*80)%80;quad=i//20;theta=(quad+i%20/19)*pi*.5
    dx,dy=[(1,1),(-1,1),(-1,-1),(1,-1)][quad]
    r=.249+.074*sin(v*pi)
    return (2.281*dx+r*cos(theta),2.281*dy+r*sin(theta),.016+.266*v)
def hollow(u,v):
    a=tau*u+pi*.25
    ring=[(.71,.016),(.716,.034),(.704,.132),(.496,.221),(.471,.263),(.477,.282)]
    r,z=ring[round(v*5)]
    return (r*cos(a),r*sin(a),z)
def slab(u,v):
    # Perímetro exterior e interior sincronizados por ángulo para evitar
    # caras largas superpuestas en los cuatro tramos rectos.
    i=round(u*168)%168
    q=i//42;j=i%42
    if j<20:
        x,y,z=speedway((q*20+j)/80,0)
    else:
        p=V(speedway((q*20+19)/80,0))
        x,y,z=p.lerp(V(speedway((q*20+20)/80,0)),(j-19)/23)
    face=round(v*3)
    z=[.016,.016,.282,.282][face]
    if face in (0,3):
        radius=[.704,.716,.713,.474][face]/sqrt(x*x+y*y)
        return radius*x,radius*y,z
    return x,y,z
surface(slab,168,3,'A10716',P,True,False,(13,.55))
surface(hollow,84,5,'721317',P,True,False,(5,.66))
surface(speedway,80,8,lambda u,v:mix('890415','CF071C',sin(pi*v)**.44),P,True,False,(22,.66))
for v,colr in [(.134,'490F17'),(.615,'EC1B24'),(.876,'750B16')]:
    path=[]
    for q in range(4):
        for j in range(15):
            path.append(speedway((q*20+round(j/14*19))/80,v))
    curve(path+[path[0]],.006,colr,P,5,1,axis=(0,0,1))
# Los canales que llegan al centro se dividen en dos bolsas selladas, con
# sus caras interiores redondeadas siguiendo el borde de la apertura.
for i in range(12):
    x=(i-5.5)*.418
    split=abs(x)<.8
    for side in [-1,1] if split else [0]:
        def channel(u,v):
            t=tau*u
            a=abs((v-.5)*2)
            y=4.93*(v-.5)
            if side:
                y=side*2.465*v
                a=v
            xp=x+(.243+.002*sin(y*4))*sin(t)*(1-.113*a**28)
            crown=.144+.004*cos(i)+.005*sin(4*y+i)
            puck=.0034*sin((y*.5+x)*26+sin(19*y))+.003*sin(x*12+3*y+u*24)+.009*a**7*sin(x*71+u*49+6*y)
            press=1-.556*a**27
            if side:
                press-=.33*(1-v)**11
                clearance=.704-.215*soft(.5+.793*cos(t))
                y+=side*sqrt(max(.0004,clearance**2-xp**2))*(1-v)
            return (xp,y,.204+(.033+crown*press)*cos(t)+puck)
        surface(channel,24,18 if split else 32,lambda u,v:mix('8B0312','C8061A',soft(.37+.68*cos(tau*u))),P,True,True,(1.42,3.5 if split else 7))
    if i:
        for side in [-1,1] if abs(x-.209)<.5 else [0]:
            def weld(u,v):
                a=abs((v-.5)*2)
                y=4.88*(v-.5)
                if side:
                    a=v
                    y=side*(2.44*v+sqrt(.524**2-(x-.209)**2)*(1-v))
                return x-.209+.034*sin(tau*u),y,.303+(.032*cos(tau*u)-.044*(a**24))+.0024*sin(y*8+x)
            surface(weld,7,10 if side else 16,lambda u,v:mix('626269','B7B9BB',soft(.7+.5*cos(tau*u))),P,True,True,(.31,3 if side else 5))
# La chapa acolchada que rodea la máquina es anular. Una manga de PVC
# plisada oculta los accionamientos al terminar la secuencia de armado.
def matZ(x,y):
    return .398+.003*sin(42*x+2*y)+.012*cos(tau*x/.418+pi)*sqrt(x*x+y*y)
def mat(u,v):
    a=tau*u
    r=.412*(1-v)+v/((cos(a)/.863)**14+(sin(a)/.739)**14)**(1/14)
    x=r*cos(a);y=r*sin(a)
    return x,y,matZ(x,y)
surface(mat,112,10,lambda u,v:mix('550B11','B50E1C',soft(v*1.25)),P,True,False,(8,1))
curve([mat(j/112,1) for j in range(113)],.0085,'790612',P,6,1)
def sleeve(u,v):
    a=tau*u
    r,z=spline([(.412,.389),(.427,.418),(.42,.445),(.407,.453),(.412,.491),
        (.402,.529),(.408,.542),(.398,.569),(.396,.617),(.395,.658),(.38,.683),
        (.342,.695),(.276,.71),(.264,.695)],v)
    r+=.003*sin(16*a+v*7)+.005*sin(9*a-2*v)+.001*sin(41*a-v)
    return r*cos(a),r*sin(a),z+.004*sin(6*a+v*4)+.002*cos(19*a+v)
surface(sleeve,72,26,lambda u,v:mix('2E1D1C','532E25',.5+.38*cos(tau*3*v)+.14*sin(tau*u*9)),L,True,False,(4,.8))
for v,r,c in [(.135,.009,'7B3120'),(.511,.004,'CB8953'),(.766,.006,'A34B28'),(.925,.006,'3A1B12')]:
    curve([sleeve(j/72,v) for j in range(73)],r,c,L,7,1)
for j in range(8):
    curve([sleeve(j/8,k/26) for k in range(25)],.004,'3B201A',L,5,1)

# Postes acolchados con soldaduras, juntas de unión y doble valla
def post(x,y,h,r=.155):
    def wall(u,v):
        z,rad=spline([(.212,.64),(.275,.95),(.34,.999),(.389,.928),(.467,.958),(.535,1.),(.724,1.01),(h-.182,.995),(h-.094,.979),(h-.043,.866),(h-.017,.617),(h-.004,.337),(h,.044)],v)
        s=rad*r+.0029*sin(u*tau*9+z*3)+.002*sin(11*z)+.0048*exp(-55*(z-.46)**2)*sin(12*z+u*62)
        return x+cos(u*tau)*s,y+sin(u*tau)*s,z
    surface(wall,20,20,lambda u,v:mix('545960','90939B',.83-.26*cos(v*pi*2)),P,True,True,(1.2,2.1))
    for z,rad,c in [(.357,r*.973,'6A696B'),(h-.093,r*.979,'888C8D')]:
        ring((x,y,z),(rad,0,0),(0,rad,0),.005,c,P,16,5)
    for ang in [.72,3.86]:
        curve([wall(ang/tau,i/12) for i in range(2,13)],.003,'717477',P,4,1)
    # Faja de soldadura y doble vivo en cada columna.
    for height,width,shade in [(.439,.059,'941528'),(.501,.016,'E0B397'),(h-.158,.025,'722433')]:
        cyl(x,y,height,r*1.022,width,shade,P,20,.004)
    for ang in (0,pi):
        curve([wall(ang/tau,i/20) for i in range(5,19)],.004,'5A585C',P,4,1)
spacing=1.212
for i in range(-2,3):
    for j in range(-2,3):
        if (abs(i)==2 or abs(j)==2) and (j!=-2 or i!=0) and (j!=2 or abs(i)==2):
            post(i*spacing,j*spacing,1.304)
def rail(x,y,dx,dy,z,r):
    length=sqrt(dx*dx+dy*dy)
    def tube(u,v):
        t=tau*u
        a=abs((v-.5)*2)
        rad=r*(1-.18*a**13)+.0025*sin(t*9+v*21)+.004*a**5*sin(t*5-v*17)
        return x+dx*v+dy/length*sin(t)*rad,y+dy*v-dx/length*sin(t)*rad,z+cos(t)*rad-.021*sin(v*pi)
    surface(tube,14,9,lambda u,v:mix('7C0312','BD0418',soft(.21+.96*sin(v*pi)**.59)),P,True,True,(1.3,2))
    for t in (.127,.873):
        # Manguitos de refuerzo en los empalmes de la valla.
        a=V((x,y,z))+V((dx,dy,0))*t
        b=a+V((dx,dy,0))*(.039 if t<.5 else -.039)
        rod(a,b,r*1.04,'8E081A',P,15)
    for u in (.17,.67):
        curve([tube(u,i/10) for i in range(11)],.0035,'A70613',P,4,1)
    for v in (.112,.888):
        curve([tube(i/16,v) for i in range(17)],.004,'B0031F',P,5,1)
for z,r in [(.675,.092),(1.106,.111)]:
    for i in range(-2,2):
        for d in [-2,2]:rail(d*spacing,i*spacing,0,spacing,z,r)
    for j in [-2,1]:
        for d in [-2,2]:rail(j*spacing,d*spacing,spacing,0,z,r)
# Arco pinto de entrada con astas neumáticas
# Manguitos de refuerzo alrededor de los pies y válvulas
for d in [-1,1]:
    for y in (-2,-1,0,1,2):
        ring((2*d*spacing,y*spacing,.327),(.165,0,0),(0,.165,0),.016,'7C1015',P,16,5)
    for j in (-1,1):
        x=d*1.869
        rod((x,j*2.585,.147),(x,j*2.618,.147),.057,'202020',B,16)
        rod((x,j*2.616,.147),(x,j*2.636,.147),.042,'545453',B,12)
        box((x,j*2.636,.147),(.064,.014,.011),ink,B,.003)
    post(d*spacing,spacing*2,2.087,.213)
    for z in [1.017,1.171]:
        ring((d*spacing,2*spacing,z),(.215,0,0),(0,.215,0),.009,'960D14',P,24,6)
    curve([(d*spacing,spacing*2-.14,1.253,.099),(d*spacing,spacing*2-.188,1.172,.094),(d*spacing,spacing*2-.217,1.003,.064),(d*spacing,spacing*2-.224,.923,.036)],None,red,P,12,3)
    curve([(d*spacing,spacing*2-.17,1.215,.046),(d*1.482,spacing*2-.212,1.248,.046),(d*1.64,spacing*2-.224,1.308,.023),(d*1.705,spacing*2-.22,1.401,.006)],None,red,P,12,4)
def overarch(u,v):
    a=tau*u
    r=1-.43*(2*v-1)**36
    return (v-.5)*3.09,2.423+.222*ss(sin(a),.58)*r,2.04+.235*ss(cos(a),.52)*r+.014*sin(v*pi)
surface(overarch,22,32,lambda u,v:mix('626368','8D8D92',sin(v*pi)**.28),P,True,True,(2.65,4))
for u in (.393,.607,.114,.886):
    curve([overarch(u,i/37) for i in range(38)],.006,'666669',P,6,1)
curve([(-.631,2.425,2.307,.072),(-.551,2.425,2.311,.144),(-.291,2.425,2.322,.146),(.291,2.425,2.322,.146),(.551,2.425,2.311,.144),(.631,2.425,2.307,.072)],None,'626467',P,16,4)
for d in [-1,1]:
    curve([(.421*d,2.425,2.274,.098),(.688*d,2.425,2.281,.127),(1.004*d,2.409,2.296,.113),(1.269*d,2.396,2.386,.082),(1.369*d,2.372,2.542,.055),(1.337*d,2.362,2.737,.016)],None,lambda u,v:mix('676767','242324',soft((v-.4)*1.4)),P,18,5)
    for j in [0,1]:
        ring((d*(.655+j*.052),2.425,2.285),(0,.127,0),(0,0,.127),.005,'777777',P,18,4)
# Asas de lona con lengüetas de refuerzo en los laterales.
for side in (-1,1):
    for n in (-1,0,1):
        y=1.626*n
        for t in (-1,1):
            box((2.597*side,y+.133*t,.142),(.027,.1,.129),'80111A',P,.009)
        curve([(2.602*side,y-.139,.142),(2.66*side,y-.099,.16),(2.66*side,y+.099,.16),(2.602*side,y+.139,.142)],.015,graphite,B,8,3)
# Collarín en torno al apoyo motriz y costura radial sobre la lona.
for rad,thick,c in [(.423,.021,'6B1516'),(.444,.007,'D23C30'),(.463,.004,'EFA890')]:
    edge=[(rad*cos(tau*j/72),rad*sin(tau*j/72)) for j in range(73)]
    curve([(x,y,matZ(x,y)+.001) for x,y in edge],thick,c,P,6,1)
for j in range(12):
    x=.524*cos(tau*j/12);y=.524*sin(tau*j/12)
    cyl(x,y,matZ(x,y)-.004,.022,.013,'651321',P,10)
    cyl(x,y,matZ(x,y)+.009,.015,.004,'BB9F7C',M,10)
    cyl(x,y,matZ(x,y)+.013,.008,.001,'331B19',B,8)
# Escalón neumático de acceso
for i in range(4):
    y=-2.542-.103*i
    h=.191-.022*i
    curve([(-.621,y,h/2,.048),(-.55,y,h/2,.49*h,.074),(.55,y,h/2,.49*h,.074),(.621,y,h/2,.043)],None,red if i<3 else grey,P,14,3)
for d in (-1,1):
    curve([(.534*d,-2.468,.165),(.534*d,-2.572,.196),(.534*d,-2.76,.152),(.534*d,-2.884,.117)],.015,'750A17',P,8,3)
    # Banda oscura de vinilo protectora sobre los primeros dos tubos.
    for i in (0,1,2):
        y=-2.542-.103*i
        curve([(.034*d,y,.192-.022*i),(.276*d,y,.192-.022*i),(.479*d,y,.19-.022*i)],.008,'73101A',P,6,1)
finish()


# Atlas de rótulos dibujado con una matriz de puntos propia.
glyphs={
 'A':'0E11111F111111','B':'1E11111E11111E','C':'0F10101010100F','D':'1E11111111111E',
 'E':'1F10101E10101F','F':'1F10101E101010','G':'0F10101711110F','H':'1111111F111111',
 'I':'1F04040404041F','J':'0702020212120C','K':'11121418141211','L':'1010101010101F',
 'M':'111B1515111111','N':'11191513111111','O':'0E11111111110E','P':'1E11111E101010',
 'Q':'0E11111115120D','R':'1E11111E141211','S':'0F10100E01011E','T':'1F040404040404',
 'U':'1111111111110E','V':'11111111110A04','W':'1111111515150A','X':'11110A040A1111',
 'Y':'11110A04040404','Z':'1F01020408101F','0':'0E11131519110E','1':'040C040404040E',
 '2':'0E11010204081F','3':'1E01010601011E','4':'02060A121F0202','5':'1F10101E01011E',
 '6':'0E10101E11110E','7':'1F010204040404','8':'0E11110E11110E','9':'0E11110F01010E',
 ' ':'00000000000000','-':'0000001F000000',':':'00040000000400'}
labels=['BRAVIO','GIRO','RITMO','MODO','PARO','MANUAL','INICIO','RESET','AUTO','00:24','LISTO','BR-24','B-12','RODEO']
atlas=np.zeros((512,384,3),dtype=np.float32)
for j,word in enumerate(labels):
    for i,ch in enumerate(word):
        for row,bits in enumerate(bytes.fromhex(glyphs[ch])):
            for x in range(5):
                if (bits>>(4-x))&1:
                    yy=j*32+4+(6-row)*3;xx=i*48+x*8+4
                    atlas[yy:yy+3,xx:xx+8,:]=1.
PRINT=len(mats)
mats.append(material('Rotulación · serigrafía',.04,.46,None,pixels('Placas',atlas,False)))
def lettering(word,pos,width,height,c='FFE8B6',front=False):
    j=labels.index(word)
    def label(u,v):
        x=pos[0]+(u-.5)*width
        if front:return x,pos[1],pos[2]+(v-.5)*height
        return x,pos[1]+(v-.5)*height,pos[2]
    start=len(verts)
    surface(label,1,1,c,PRINT,False,False,(len(word)/8,1/16))
    uv[start:]=[(a,b+j/16) for a,b in uv[start:]]
# Pupitre de control, caja de transporte con perfiles de aleación y cerraduras.
begin('Control')
cx,cy=2.973,-1.023
for d in (-1,1):
    for s in (-1,1):
        cyl(cx+.239*d,cy+.18*s,.001,.037,.062,black,B,12)
box((cx,cy,.498),(.605,.46,.904),'211F20',B,.016)
for d in [-1,1]:
    x=cx+d*.293
    box((x,cy,.492),(.018,.482,.891),oxide,CAST,.006)
    for s in [-1,1]:
        box((x,cy+s*.23,.51),(.039,.039,.918),burnish,G,.009)
        for z in [.079,.892]:
            box((x,cy+s*.226,z),(.058,.066,.06),steel,G,.012)
        for z in [.164,.438,.666,.819]:
            screw((x,cy+s*.25,z),(0,s,0),.005)
    # Asidero de transporte empotrado y enganche lateral.
    box((cx+.303*d,cy,.621),(.013,.231,.137),black,B,.006)
    box((cx+.314*d,cy,.626),(.014,.188,.09),gun,M,.004)
    curve([(cx+.315*d,cy-.077,.633),(cx+.334*d,cy-.077,.646),(cx+.346*d,cy-.063,.638),(cx+.346*d,cy+.063,.638),(cx+.334*d,cy+.077,.646),(cx+.315*d,cy+.077,.633)],.009,burnish,G,7,2)
    plate((cx+.346*d,cy-.061,.638),(cx+.346*d,cy+.061,.638),.013,black,B)
    box((cx+.219*d,cy-.24,.774),(.072,.02,.144),steel,G,.009)
    box((cx+.219*d,cy-.253,.768),(.046,.014,.074),graphite,M,.005)
    screw((cx+.219*d,cy-.261,.765),(0,-1,0),.015)
    for z in [.722,.833]:screw((cx+.219*d,cy-.251,z),(0,-1,0),.006)
for z,h in [(.064,.044),(.781,.029),(.899,.029)]:
    box((cx,cy,z),(.618,.483,h),burnish,G,.008)
for j in range(8):box((cx,cy-.236,.21+.022*j),(.344,.017,.011),gun,M,.003)
box((cx,cy-.234,.569),(.326,.013,.119),graphite,CAST,.004)
lettering('BRAVIO',(cx,cy-.242,.565),.268,.069,cream,True)
for s in [-1,1]:
    for t in [-1,1]:screw((cx+.15*s,cy-.241,.567+.044*t),(0,-1,0),.005)
# Panel inclinado en bloque. La cara frontal queda a -Y.
start=len(verts)
box((cx,cy,.981),(.688,.535,.094),graphite,CAST,.018)
box((cx,cy,1.025),(.69,.532,.017),burnish,G,.005)
box((cx,cy,1.037),(.657,.494,.012),'20242A',B,.004)
for d in (-1,1):
    for s in (-1,1):bolt(cx+.309*d,cy+.22*s,1.043,.007)
    box((cx+.332*d,cy,1.032),(.024,.509,.045),gun,M,.005)
# Pantalla, retroiluminación y escalas.
box((cx-.084,cy+.099,1.048),(.321,.168,.023),graphite,M,.01)
box((cx-.084,cy+.099,1.06),(.295,.149,.013),black,B,.004)
box((cx-.084,cy+.099,1.067),(.274,.133,.004),'071B1C',E,.002)
lettering('00:24',(cx-.154,cy+.114,1.07),.122,.063,'9BFFE7')
lettering('MANUAL',(cx-.156,cy+.058,1.071),.098,.023,'B1FFB3')
lettering('LISTO',(cx-.016,cy+.133,1.071),.081,.023,'B1FFB3')
for i in range(2):
    for j in range(9):
        color='37454B' if j>(3+2*i) else ('FFD046' if j>4 else '39E4B0')
        box((cx-.07+j*.013,cy+.056+i*.026,1.071),(.009,.019,.001),color,E,.0003)
lettering('BR-24',(cx-.088,cy+.212,1.045),.085,.019)
# Pulsadores de arranque, modos y restablecimiento.
for j,word in enumerate(['INICIO','MANUAL','AUTO','RESET']):
    x=cx-.22+j*.072
    cyl(x,cy-.052,1.043,.027,.012,steel,G,14)
    cyl(x,cy-.052,1.054,.023,.009,ink,B,14)
    cyl(x,cy-.052,1.062,.019,.009,['7FD267',cream,'F4B63C','C0331B'][j],E,14)
    lettering(word,(x,cy-.094,1.045),.061,.016)
# Seta de paro con collarín de contraste.
x=cx+.191;y=cy+.112
cyl(x,y,1.044,.08,.013,'FFBC16',P,28)
cyl(x,y,1.057,.05,.02,black,B,22)
lathe(x,y,[(1.073,.03),(1.109,.03),(1.116,.045),(1.124,.049),(1.138,.049),(1.143,.042),(1.145,.024)],'D4060F',P,28)
ring((x,y,1.143),(.031,0,0),(0,.031,0),.0013,cream,P,18,4)
lettering('PARO',(x,cy+.211,1.045),.085,.019)
# Joystick con fuelle de caucho.
x=cx+.19;y=cy-.11
cyl(x,y,1.044,.073,.009,gun,M,22)
for j in range(4):
    z=1.053+j*.016
    r=.061-.011*j
    lathe(x-.002*j,y,[(z,r-.007),(z+.007,r),(z+.011,r),(z+.017,r-.012)],black,B,18)
rod((x-.006,y,1.11),(x-.012,y-.012,1.153),.012,steel,G,12)
ball((x-.012,y-.012,1.156),(.037,)*3,'C82116',P)
for j in range(3):
    x=cx-.213+j*.105;y=cy-.157
    cyl(x,y,1.043,.036,.012,gun,M,18)
    cyl(x,y,1.054,.028,.032,black,B,18)
    cyl(x,y,1.085,.025,.007,burnish,G,18)
    for t in range(11):
        a=(t-5)*.44
        plate((x+sin(a)*.039,y+cos(a)*.039,1.045),(x+sin(a)*.046,y+cos(a)*.046,1.045),.0012,cream if t<9 else red,B,4)
    a=(j-1)*.7
    plate((x,y,1.093),(x+sin(a)*.026,y+cos(a)*.026,1.093),.002,ink,B,5)
    lettering(['GIRO','RITMO','MODO'][j],(x,cy-.215,1.045),.06,.017)
orient(start,(cx,cy,1.032),(.16,0,0))
# Conectores flexibles y recorridos a ras del suelo.
for i in range(2):
    sy=cy-.066*i
    for j in range(3):
        rod((cx-.299-.017*j,sy,.189),(cx-.317-.017*j,sy,.189),.026-j*.004,ink if j!=1 else steel,M,10)
    curve([(cx-.349,sy,.189),(cx-.355,sy,.165),(2.632,sy-.089,.021),(2.651+.026*i,cy-.34,.012),(2.717+.02*i,cy-.604,.012),(2.668,cy-.73+.084*i,.073),(2.595,cy-.751+.084*i,.131)],.009,black,B,7,4)
    rod((2.555,cy-.751+.084*i,.131),(2.612,cy-.751+.084*i,.131),.022,'2C2A2A',B,12)
finish()

# Panel microperforado. Una baldosa de dieciséis perforaciones se repite sobre el recinto.
v,u=np.mgrid[:96,:96].astype(np.float32)/96
g=(u*4+np.floor(v*4)*.5)%1
d=np.sqrt((g-.5)**2+((v*4)%1-.5)**2)
val=np.clip((d-.31)*25,0,1)
grill=pixels('Rejilla · microperforaciones',np.repeat((.096+val*.904)[:,:,None],3,axis=2),False)
grip=normal('Rejilla · relieve',np.clip((d-.28)*11,0,1)*2)
PERF=len(mats)
mats.append(material('Rejilla acústica',.49,.43,(grip,.8),grill))
for d in [-1,1]:
    begin('BocinaL' if d<0 else 'BocinaR')
    x,y=d*2.969,1.716
    # Trípode telescópico con tirantes y collar de bloqueo.
    cyl(x,y,.154,.023,1.041,graphite,M,16)
    cyl(x,y,.692,.018,.511,burnish,G,16)
    for z,r,h in [(.187,.043,.058),(.494,.045,.089),(.7,.036,.057),(1.031,.046,.052)]:
        cyl(x,y,z,r,h,ink,B,14)
        screw((x,y-r,z+h*.47),(0,-1,0),.012)
    for j in range(3):
        a=tau*j/3+.51
        axis=V((cos(a),sin(a),0))
        A=V((x,y,.543))+axis*.031
        Btm=V((x,y,.024))+axis*.344
        rod(A,Btm,.019,graphite,M,10)
        rod(A.lerp(Btm,.896),Btm,.025,black,B,10)
        rod(V((x,y,.211))+axis*.019,A.lerp(Btm,.56),.009,burnish,G,8)
        rod(A.lerp(Btm,.515),A.lerp(Btm,.601),.023,gun,M,10)
    box((x,y,1.46),(.439,.369,.769),'1A1B20',B,.054)
    box((x,y-.165,1.462),(.447,.108,.764),'252930',B,.036)
    box((x,y-.207,1.464),(.404,.034,.711),ink,B,.011)
    # Relieve visible a través de la malla mediante sombreado PBR y arranque de la bocina.
    for z,r in [(1.359,.173),(1.675,.084)]:
        ball((x,y-.226,z),(r,.039,r),graphite,B,24,8)
        ring((x,y-.245,z),(r,0,0),(0,0,r),.008,gun,M,28,6)
    def grill_pos(u,v):
        z=(v-.5)*.695
        xx=(u-.5)*.390
        return x+xx,y-.249-.026*(1-4*(u-.5)**2),1.463+z
    def speaker(u,v):
        xx,_,zz=grill_pos(u,v)
        a=sqrt((xx-x)**2+(zz-1.359)**2)/.17
        b=max(abs(xx-x)/.141,abs(zz-1.674)/.091)
        def tilt(t):return .45*exp(-((t-.94)*10)**2)+.28*exp(-((t-.32)*12)**2)+.12*exp(-((t-.65)*4)**2)
        return mix('242930','929BA6',.11+tilt(a)+tilt(b))
    surface(grill_pos,24,36,speaker,PERF,False,False,(14,25))
    for s in (-1,1):
        xx=x+.194*s
        box((xx,y-.229,1.464),(.012,.053,.714),iron,M,.004)
        for z in (1.148,1.398,1.678,1.784):
            screw((xx,y-.253,z),(0,-1,0),.005)
        box((x+.219*s,y,1.535),(.014,.185,.094),graphite,B,.005)
        box((x+.224*s,y,1.531),(.012,.153,.054),black,B,.005)
        rod((x+.231*s,y-.061,1.54),(x+.231*s,y+.061,1.54),.009,gun,M,9)
        z=1.463+s*.346
        curve([(x-.191,y-.241,z),(x-.134,y-.26,z),(x,y-.269,z),(x+.134,y-.26,z),(x+.191,y-.241,z)],.011,gun,M,6,2)
    box((x,y-.276,1.164),(.091,.011,.045),oxide,CAST,.005)
    lettering('B-12',(x,y-.284,1.164),.079,.029,cream,True)
    box((x,y+.187,1.37),(.159,.021,.368),graphite,M,.01)
    for j in range(3):
        rod((x-.04+j*.04,y+.198,1.392),(x-.04+j*.04,y+.219,1.392),.014,steel,G,10)
    for j in range(5):
        box((x,y+.198,1.441+j*.017),(.116,.009,.009),black,B,.003)
    curve([(x,y+.198,1.242),(x,y+.238,1.211),(x+.016,y+.174,1.047),(x,y+.041,.974),(x-.019,y+.023,.525),(x+.027,y+.049,.315),(x+.066,y+.083,.047),(x-.04*d,y+.247,.018),(x-.304*d,y+.396,.018),(x-.555*d,y+.481,.018)],.008,'17161A',B,6,4)
    orient(0,(x,y,0),(0,0,-d*.48))
    finish()

# Oclusión ambiental de radio corto precalculada. Se guarda por vértice para
# conservar las sombras de contacto sin pasadas de posprocesado en el navegador.
def occlusion():
    from mathutils.bvhtree import BVHTree
    vertices=[];tri=[]
    for ob in scene.objects:
        m=ob.data;idx=len(vertices)
        vertices.extend(v.co+ob.location for v in m.vertices)
        tri.extend(tuple(k+idx for k in tr.vertices) for tr in m.loop_triangles)
    tree=BVHTree.FromPolygons(vertices,tri,all_triangles=True)
    cap=.23
    rays=18
    dirs=[]
    for k in range(rays):
        x=(k+.5)/rays;a=k*2.39996323
        dirs.append(V((sqrt(x)*cos(a),sqrt(x)*sin(a),sqrt(1-x))))
    for ob in scene.objects:
        mesh=ob.data
        f=np.ones(len(mesh.vertices))
        for k,v in enumerate(mesh.vertices):
            n=v.normal
            if n.length<.8:continue
            q=n.to_track_quat('Z','Y')
            origin=v.co+ob.location+n*.0017
            score=0
            for local in dirs:
                dist=tree.ray_cast(origin,q@local,cap)[3]
                if dist!=None:score+=1-dist/cap
            f[k]-=score*.74/rays
        edge=np.empty(len(mesh.edges)*2,np.int32)
        mesh.edges.foreach_get('vertices',edge)
        x=edge.reshape((-1,2));y=x[:,::-1].reshape(-1)
        norm=np.bincount(edge,minlength=len(f))
        for step in range(2):
            f=(2*f+np.bincount(edge,weights=f[y],minlength=len(f)))/(2+norm)
        color=mesh.color_attributes['COLOR_0'].data
        raw=np.empty(len(color)*4,np.float32);color.foreach_get('color',raw)
        raw.reshape((-1,4))[:,:3]*=f[:,None]
        color.foreach_set('color',raw)
        mesh.update()
occlusion()
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type=='VIEW_3D':
            view=area.spaces.active
            view.shading.type='MATERIAL'
            view.overlay.show_overlays=False
            view.region_3d.view_distance=7.1
            view.region_3d.view_location=(0,0,.96)
            view.region_3d.view_rotation=V((3.4,5.2,-2.54)).to_track_quat('-Z','Y')
out=root/'tmp'/'modelo'
out.mkdir(parents=True,exist_ok=True)
bpy.ops.wm.save_as_mainfile(filepath=str(root/'studio'/'blender'/'bravio.blend'),compress=True)
bpy.ops.export_scene.gltf(filepath=str(out/'bravio.glb'),export_format='GLB',export_vertex_color='MATERIAL',export_yup=True,
                         export_image_format='JPEG',export_jpeg_quality=92,export_image_quality=92)
