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
    ('PVC · satinado',.03,.29,(vinyl,.84)),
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
# Conjunto motriz de doble eje con motor aletado, cojinetes y bieletas
begin('Motor')
box((0,0,.041),(1.12,.974,.08),'343338',M,.028)
for d in [-1,1]:
    for t in [-1,1]:
        bolt(.484*d,.408*t,.081,.031)
        box((d*.383,t*.236,.152),(.204,.1,.157),iron,M)
for z,r,h,c,m in [(.078,.438,.264,iron,M),(.344,.413,.038,steel,G),(.38,.376,.028,ink,M),(.413,.349,.036,iron,M),(.45,.237,.048,black,M),(.497,.201,.026,steel,G),(.52,.211,.077,'323135',M),(.598,.132,.291,steel,G),(.852,.163,.038,iron,M),(.887,.183,.034,steel,G)]:
    cyl(0,0,z,r,h,c,m,40,.005)
for r,z,q in [(.386,.38,10),(.308,.449,12),(.18,.597,8)]:
    for i in range(q): bolt(r*cos(tau*i/q),r*sin(tau*i/q),z)
for i in range(5):
    z=.598+i*.047
    lathe(0,0,[(z,.135),(z+.008,.143),(z+.014,.158),(z+.022,.162),(z+.031,.157),(z+.041,.139),(z+.047,.136)],lambda u,v:mix('0B0B0D','262526',sin(v*pi)),B,28)
for d in [-1,1]:
    # Vástagos articulados
    p=V((.19*d,-.209,.494));q=V((.328*d,-.12,.93))
    for a,b,r,c,m in [(0,.51,.037,iron,M),(.08,.154,.046,steel,G),(.391,.45,.042,steel,G),(.51,.93,.022,steel,G),(.877,1,.036,iron,M)]:
        rod(p.lerp(q,a),p.lerp(q,b),r,c,m,12)
    for a in [p,q]:
        rod(a-V((0,.038,0)),a+V((0,.038,0)),.048,iron,M)
        rod(a-V((0,.05,0)),a-V((0,.038,0)),.029,steel,G,6)
    box((d*.19,-.209,.465),(.118,.116,.062),iron,M)
    for j in range(2):
        curve([(.065*d,-.183,.47),(.183*d,-.262,.528+j*.02),(.29*d,-.25,.642),(.296*d,-.184,.758+j*.034),(.16*d,-.107,.845)],.011+j*.003,ink,B,7,4)
    for i in range(3):
        cyl(.065*d,-.183,.45+.017*i,.019+i*.002,.018,brass2,G,8)
# Motor reductor
for a,b,r,c,m in [(-.173,-.138,.087,iron,M),(-.136,.098,.087,'292A2D',M),(.097,.139,.096,steel,G),(.138,.216,.098,iron,M)]:
    rod((.251,a,.63),(.251,b,.63),r,c,m,22)
for i in range(13):
    y=-.131+i*.017
    rod((.251,y,.63),(.251,y+.008,.63),.094,'494B4B',M,18)
box((.248,-.033,.51),(.16,.162,.128),iron,M)
box((-.2,.102,.55),(.113,.16,.198),iron,M)
box((-.234,.014,.554),(.031,.017,.081),'D5AF33',B)
ball((-.226,.016,.625),(.012,.012,.012),'4BD56B',E,10,6)
box((0,0,.927),(.78,.394,.061),ink,M,.02)
for x in [-.34,.34]:
    for y in [-.132,.132]:
        rod((x,y,.882),(x,y,.9),.021,steel,G,6)
finish()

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
    normal=tangent.cross(across).normalized()
    if normal.y*d<0:normal=-normal
    def eye(x,y,z):return tuple(p+tangent*x+normal*y+across*z)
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
# Base de esquinas redondeadas con costura en el canto
box((0,0,.144),(5.124,5.124,.284),'B20B1B',P,.241)
def speedway(u,v):
    i=round(u*80);quad=i//20;theta=(quad+i%20/19)*pi*.5
    dx,dy=[(1,1),(-1,1),(-1,-1),(1,-1)][quad]
    r=.249+.074*sin(v*pi)
    return (2.281*dx+r*cos(theta),2.281*dy+r*sin(theta),.016+.266*v)
surface(speedway,80,8,lambda u,v:mix('890415','CF071C',sin(pi*v)**.44),P,True,False,(22,.66))
for v,colr in [(.134,'490F17'),(.615,'EC1B24'),(.876,'750B16')]:
    path=[]
    for q in range(4):
        for j in range(15):
            path.append(speedway((q*20+round(j/14*19))/80,v))
    curve(path+[path[0]],.006,colr,P,5,1,axis=(0,0,1))
# Tubos largos. Las líneas plateadas marcan las soldaduras longitudinales.
for i in range(12):
    x=(i-5.5)*.418
    def channel(u,v):
        t=tau*u
        a=abs((v-.5)*2)
        y=4.93*(v-.5)
        crown=.142+.002*cos(i)
        puck=.0024*sin((y*.5+x)*26+sin(19*y))+.002*sin(x*12+3*y+u*24)
        press=1-.556*a**27
        return (x+(.243+.002*sin(y*4))*sin(t)*(1-.113*a**28),y,.204+(.033+crown*press)*cos(t)+puck)
    surface(channel,24,23,lambda u,v:mix('8B0312','C8061A',soft(.37+.68*cos(tau*u))),P,True,True,(1.42,7))
    if i:
        def weld(u,v):
            a=abs((v-.5)*2)
            y=4.88*(v-.5)
            return x-.209+.034*sin(tau*u),y,.303+(.032*cos(tau*u)-.044*(a**24))+.0024*sin(y*8+x)
        surface(weld,7,16,lambda u,v:mix('626269','B7B9BB',soft(.7+.5*cos(tau*u))),P,True,True,(.31,5))
# Tapete de transición alrededor del eje
def mat(u,v):
    x=(u-.5)*1.55;y=(v-.5)*1.36
    r=sqrt(x*x+y*y)
    wave=.012*cos(tau*x/.418+pi)*min(1,r)
    return x,y,.391+.003*sin(42*x+2*y)+wave
surface(mat,24,12,lambda u,v:mix('4E050E','A91120',soft((sqrt((u-.5)**2+(v-.5)**2)-.13)*4)),P,False,False,(3,3))
for d in (0,1):
    for q in (0,1):
        curve([mat(d,j/20) if q==0 else mat(j/20,d) for j in range(21)],.0085,'790612',P,6,1)
# Postes acolchados con soldaduras, juntas de unión y doble valla
def post(x,y,h,r=.155):
    def wall(u,v):
        z,rad=spline([(.212,.64),(.275,.95),(.34,.999),(.389,.928),(.467,.958),(.535,1.),(.724,1.01),(h-.182,.995),(h-.094,.979),(h-.043,.866),(h-.017,.617),(h-.004,.337),(h,.044)],v)
        s=rad*r+.0018*sin(u*tau*9+z*3)+.001*sin(11*z)
        return x+cos(u*tau)*s,y+sin(u*tau)*s,z
    surface(wall,16,14,lambda u,v:mix('545960','90939B',.83-.26*cos(v*pi*2)),P,True,True,(1.2,2.1))
    for z,rad,c in [(.357,r*.973,'6A696B'),(h-.093,r*.979,'888C8D')]:
        ring((x,y,z),(rad,0,0),(0,rad,0),.005,c,P,16,5)
    for ang in [.72,3.86]:
        curve([wall(ang/tau,i/12) for i in range(2,13)],.003,'717477',P,4,1)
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
        rad=r*(1-.18*a**13)+.0017*sin(t*9+v*21)
        return x+dx*v+dy/length*sin(t)*rad,y+dy*v-dx/length*sin(t)*rad,z+cos(t)*rad+.015*sin(v*pi)
    surface(tube,14,9,lambda u,v:mix('7C0312','BD0418',soft(.21+.96*sin(v*pi)**.59)),P,True,True,(1.3,2))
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
# Escalón neumático de acceso
for i in range(4):
    y=-2.542-.103*i
    h=.191-.022*i
    curve([(-.621,y,h/2,.048),(-.55,y,h/2,.49*h,.074),(.55,y,h/2,.49*h,.074),(.621,y,h/2,.043)],None,red if i<3 else grey,P,14,3)
finish()

# Pupitre, paro de emergencia, control manual y monitor
begin('Control')
cx,cy=2.973,-1.023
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
box((cx,cy-.246,.524),(.481,.016,.681),iron,M,.015)
for d in (-1,1):
    for z in (.222,.83):
        rod((cx+.21*d,cy-.253,z),(cx+.21*d,cy-.259,z),.009,steel,G,6)
    box((cx+d*.31,cy,.741),(.043,.172,.028),steel,G,.009)
for j in range(8):box((cx,cy-.257,.26+.024*j),(.234,.008,.012),ink,B,.003)
for j in range(3):
    cyl(cx-.184+j*.078,cy-.151,1.048,.032,.035,black,B,14)
    cyl(cx-.184+j*.078,cy-.151,1.084,.029,.006,steel,G,14)
    box((cx-.184+j*.078,cy-.136,1.091),(.003,.015,.003),ink,B,.001)
for j in range(5):
    box((cx+.096+j*.04,cy-.059,1.05),(.023,.011,.004),red if j>2 else cream,P,.001)
# Cableado hasta el lateral de la colchoneta
for i in range(2):
    curve([(cx-.29,cy-.044*i,.196),(cx-.311,cy-.057*i,.175),(2.662,cy-.134,.027),(2.644,cy-.347,.008),(2.689,cy-.612,.012),(2.611,cy-.726+.084*i,.104),(2.574,cy-.751+.084*i,.131)],.009,black,B,7,4)
    rod((2.555,cy-.751+.084*i,.131),(2.612,cy-.751+.084*i,.131),.022,'2C2A2A',B,12)
finish()
# Sonido de dos vías
for d in [-1,1]:
    begin('BocinaL' if d<0 else 'BocinaR')
    x,y=d*2.969,1.716
    cyl(x,y,.016,.236,.041,iron,M,25)
    cyl(x,y,.042,.033,1.021,ink,M,16)
    cyl(x,y,.57,.042,.087,steel,M,16)
    box((x,y,1.404),(.481,.394,.794),black,B,.049)
    box((x,y-.192,1.412),(.434,.033,.734),iron,M,.014)
    for z,r in [(1.303,.178),(1.632,.091)]:
        ball((x,y-.226,z),(r,.041,r),'161419',B,24,8)
        ring((x,y-.23,z),(r,0,0),(0,0,r),.008,'95151B',P,30,6)
        ring((x,y-.245,z),(r*.85,0,0),(0,0,r*.85),.013,iron,B,24,6)
        ball((x,y-.26,z),(.37*r,.042,.37*r),iron,M,18,8)
    box((x,y-.224,1.079),(.134,.022,.027),brass,G,.004)
    for m in (-1,1):
        for z in (1.078,1.383,1.663,1.747):
            rod((x+.192*m,y-.207,z),(x+.192*m,y-.216,z),.008,'726F6C',G,6)
        box((x+.241*m,y,1.455),(.021,.171,.076),black,B)
        box((x+.253*m,y,1.455),(.013,.114,.029),iron,M,.007)
    for z,r in [(1.303,.178),(1.632,.091)]:
        for i in (0,1,2):
            rr=r*(.52+.095*i)
            ring((x,y-.26+.005*i,z),(rr,0,0),(0,0,rr),.003,'383638',B,21,4)
    cyl(x,y,.058,.056,.047,iron,M,16)
    cyl(x,y,.93,.049,.088,iron,M,16)
    curve([(x,y+.208,1.175),(x+.006,y+.236,.958),(x,y+.05,.824),(x-.05,y+.037,.525),(x+.028,y+.058,.301),(x+.061,y+.08,.065),(x-.04*d,y+.247,.018),(x-.304*d,y+.396,.018),(x-.555*d,y+.481,.018)],.009,'17161A',B,6,5)
    rot=Euler((0,0,-d*.543)).to_matrix()
    verts[:]=[tuple(rot@(V(point)-V((x,y,0)))+V((x,y,0))) for point in verts]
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
