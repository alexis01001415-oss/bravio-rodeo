"""Patio vecinal de Bravío. Construir con build(scene) en una escena del equipo."""
from math import sin, cos, pi, tau, radians, sqrt
from random import Random
from collections import defaultdict
import bpy
from mathutils import Vector as V

# Se agrupan formas sencillas por material en vez de añadir miles de objetos.
class Barrio:
    def __init__(self, scene):
        self.R = Random(1127)
        self.group = bpy.data.collections.new("Patio vecinal · arquitectura y vegetación")
        scene.collection.children.link(self.group)
        self.parts = defaultdict(lambda: ([], []))
        self.transform()

    def transform(self, x=0, y=0, angle=0):
        self.origin = V((x, y, 0))
        self.dx = V((cos(angle),sin(angle),0))
        self.dy = V((-sin(angle),cos(angle),0))

    def poly(self, mat, vertices, faces):
        v, f = self.parts[mat]
        n = len(v)
        o, a, b = self.origin, self.dx, self.dy
        v.extend((o.x + a.x*x + b.x*y, o.y + a.y*x + b.y*y, z) for x,y,z in vertices)
        f.extend(tuple(i+n for i in side) for side in faces)

    def box(self, mat, x, y, z, w, d, h):
        verts = [(x+sx*w*.5,y+sy*d*.5,z+sz*h*.5) for sz in (-1,1) for sy in (-1,1) for sx in (-1,1)]
        self.poly(mat,verts,[(0,2,3,1),(4,5,7,6),(1,3,7,5),(0,4,6,2),(0,1,5,4),(2,6,7,3)])

    def tube(self, mat, a, b, r, top=None, n=7):
        a,b = V(a),V(b)
        rot=(b-a).to_track_quat('Z','Y').to_matrix()
        v=[at + rot@V((cos(i*tau/n)*rad,sin(i*tau/n)*rad,0)) for at,rad in [(a,r),(b,top if top is not None else r)] for i in range(n)]
        self.poly(mat,v,[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)]+[tuple(range(n-1,-1,-1)),tuple(range(n,n*2))])

    def finish(self):
        for key, (v,f) in self.parts.items():
            mesh=bpy.data.meshes.new(key)
            mesh.from_pydata(v,[],f)
            obj=bpy.data.objects.new(key,mesh)
            self.group.objects.link(obj)
            mesh.materials.append(material(key))

    def window(self,x,z,width,height,bars):
        b=self.box
        frame=self.R.choice(['aluminio','marron','marfil'])
        glass=self.R.choice(['reflejo','azul','vidrio'])
        b('marfil',x,-.018,z,width+.18,.065,height+.16)
        b('hierro',x,-.06,z,width+.032,.06,height+.032)
        b(glass,x,-.096,z,width,.02,height)
        if self.R.random()<.57:
            curtain=self.R.choice(['cortina','persiana'])
            for k in range(17):
                b(curtain,x+width*((k+.5)/17-.5),-.108,z+height*.109,width/18,.014,height*.766)
        for delta in (-.5,0,.5):
            b(frame,x+width*delta,-.113,z,.042,.059,height+.055)
        for delta in (-.5,.29,.5):
            b(frame,x,-.113,z+height*delta,width,.055,.036)
        if bars:
            for delta in (-.525,.005,.525):
                b('hierro',x,-.179,z+height*delta,width+.12,.032,.025)
            for i in range(10):
                b('hierro',x+(width+.10)*(i/9-.5),-.181,z,.015,.019,height+.102)
        b('marfil',x,-.12,z-height*.5-.074,width+.23,.255,.086)

    def home(self,col,pair):
        b,t,R=self.box,self.tube,self.R
        # Aplanado, zoclo, losas, vanos, protecciones y pequeñas ampliaciones.
        h=5.61+R.choice([0,.07,.15])
        w=4.73
        side=1 if pair%2 else -1
        b('ocre' if col=='crema' else 'crema',0,3,h*.5,w,6,h)
        b(col,side*.98,-.098,h*.5,w*.55,.24,h+.26)
        b('banqueta',0,-.121,.157,w,.245,.31)
        b('marfil',0,-.18,2.74,w+.026,.28,.105)
        b('marfil',side*.98,-.11,h+.146,w*.555,.255,.053)
        b('marfil',0,1.36,h+.03,w+.03,2.98,.062)
        b('concreto',0,-.66,.073,w-.008,1.34,.145)
        b('marfil',-side*1.55,-.33,2.38,1.52,.83,.15)
        b('hierro',-side*1.55,-.058,1.194,1.017,.12,2.13)
        door=R.choice(['verde','puerta','hierro','pino'])
        b(door,-side*1.55,-.13,1.198,.936,.043,2.034)
        for k in range(13):
            b('sombra',-side*1.55,-.153,.242+.15*k,.909,.011,.011)
        b('azul',-side*1.55,-.16,1.71,.74,.03,.55)
        for k in range(4):
            b('hierro',-side*1.55-.34+k*.216,-.18,1.71,.018,.032,.57)
        b('aluminio',-side*1.205,-.183,1.206,.063,.075,.167)
        b('marfil',-side*.69,-.128,1.71,.275,.26,.16)
        b('vidrio',-side*.69,-.269,1.71,.20,.035,.088)
        # Ventanas en paños escalonados.
        x=side*.98
        self.origin-=self.dy*.223
        self.window(x,1.391,1.94,1.19,True)
        self.window(x,4.136,1.69,1.27,R.random()<.5)
        self.origin+=self.dy*.223
        self.window(-side*1.34,4.24,1.13,1.07,False)
        # Instalaciones visibles al borde de la fachada y depósito en azotea.
        t('tuberia',(2.30,-.31,.1),(2.30,-.31,h+.22),.035)
        t('tuberia',(2.30,-.31,h+.22),(2.3,1.18,h+.22),.035)
        for j in range(5):b('gris',2.30,-.245,.62+j*1.08,.13,.2,.047)
        if R.random()<.82:
            cx=R.uniform(-1.18,1.18)
            b('marfil',cx,1.2,h+.184,1.31,1.21,.24)
            for a,z,r,r2 in [(.29,1.13,.51,.56),(1.13,1.39,.56,.31),(1.39,1.47,.34,.34)]:
                t('tinaco',(cx,1.2,h+a),(cx,1.2,h+z),r,r2,24)
            for k in range(4):
                z=h+.48+.18*k
                t('hierro',(cx,1.2,z),(cx,1.2,z+.03),.54+.012*k,n=24)
            t('tuberia',(cx-.58,1.1,h+.21),(cx-.58,1.1,h+1.39),.018)
            t('tuberia',(cx-.58,1.1,h+1.39),(cx,1.1,h+1.39),.018)
        if R.random()<.58:
            xx=R.uniform(-2,2)
            t('aluminio',(xx,2,h),(xx,2,h+1.94),.02)
            t('aluminio',(xx-.58,2,h+1.85),(xx+.58,2,h+1.85),.012)
            for k in range(6):
                t('aluminio',(xx-.43+k*.16,1.66,h+1.85),(xx-.43+k*.16,2.34,h+1.85),.009)
        self.maguey(-side*.28,-.73,.145,R.uniform(.4,.92))
        if R.random()<.75:self.maguey(side*1.78,-.73,.145,R.uniform(.47,1))

    def maguey(self,x,y,z,h):
        mat=self.R.choice(['maceta','ladrillo','arcilla'])
        self.tube(mat,(x,y,z),(x,y,z+.44*h),.135*h,.219*h,12)
        self.tube(mat,(x,y,z+.39*h),(x,y,z+.464*h),.236*h,n=12)
        o=V((x,y,z+.45*h))
        for i in range(23):
            ang=2.4*i
            b=V((cos(ang),sin(ang),0))
            p=V((-b.y,b.x,0))
            l=self.R.uniform(.44,.82)*h
            k=i/23
            c=o+b*(.18*l*(1-k))+V((0,0,l*.49))
            d=o+b*(.86*l*(1-k))+V((0,0,l*(.29+.83*k)))
            e=p*(.085*h)
            self.poly(self.R.choice(['hoja','lima','agave']),[o,c-e,c+e,d,c+.012*b],[(0,1,4),(0,4,2),(1,3,4),(4,3,2)])

    def tree(self,x,y,scale):
        R=self.R
        z=scale*1.80
        self.tube('corteza',(x,y,-.05),(x,y,z),scale*.125,scale*.089,9)
        def twig(p,ang,lev):
            dir=V((cos(ang),sin(ang),R.uniform(.24,1.69)))
            a=p+dir*(scale*R.uniform(.63,1.05)*lev*.36)
            self.tube('corteza',p,a,lev*.023*scale,(lev-.56)*.021*scale,5)
            if lev>1:
                for k in range(3):twig(a,ang+R.uniform(-1.6,1.6),lev-1)
            else:
                for j in range(110):
                    y1,z1=R.random()*tau,R.uniform(-1,1)
                    n=sqrt(1-z1*z1)
                    v=V((n*cos(y1),n*sin(y1),z1))
                    at=a+v*(scale*.55*R.random()**.33)
                    side=V((-v.y,v.x,R.uniform(-.5,.5)))*.057*scale
                    tip=at+V((v.x,v.y,R.uniform(-.5,.8)))*.19*scale
                    mid=(at+tip)*.5
                    self.poly(R.choice(['hoja','hoja','lima','sombra verde','agave']),[at,mid-side,tip,mid+side],[(0,1,2,3)])
        for i in range(7):twig(V((x,y,z)),tau*i/7,3)

    def feston(self,a,b):
        # Tramos cortos a los costados del patio. La pista queda despejada.
        n=int((V(b)-V(a)).length*2.41)
        prev=V(a)
        for i in range(n):
            u=(i+1)/n
            nxt=V(a).lerp(V(b),u)-V((0,0,.63*sin(pi*u)))
            self.tube('hierro',prev,nxt,.007,n=4)
            e=nxt.lerp(prev,.104)
            d=prev.lerp(nxt,.104)
            mid=(d+e)*.5+V((self.R.uniform(-.08,.08),self.R.uniform(-.1,.1),-.43))
            self.poly(choices[i%len(choices)],[e,d,mid],[(0,1,2)])
            prev=nxt

    def grass(self,x,y,w,h):
        self.box('pasto',x,y,-.039,w,h,.074)
        R=self.R
        for k in range(int(w*h*91)):
            p=V((R.uniform(-w,w)*.5+x,R.uniform(-h,h)*.5+y,-.007))
            angle=R.uniform(0,tau)
            d=V((cos(angle),sin(angle),0))
            t=V((-d.y,d.x,0))
            l=R.uniform(.038,.092)
            self.poly(R.choice(['pasto seco','verde prado','hierba']),[p-d*.009,p+d*.009,p+t*.034+V((0,0,l))],[(0,1,2)])

choices=['ocre','azulón','roja','rosa','limón','naranja','cielo']
colors={
    'ocre':'D89641','ocre claro':'E8B275','crema':'EDE0C9','roja':'D21D34','rosa':'CC336B',
    'ladrillo':'A55631','marfil':'F6F0DE','azulón':'1198BE','tierra':'D28565','limón':'CACE42',
    'azul cielo':'99B9BE','amarillo':'EAC966','cielo':'3FAFBD','naranja':'FC853C','mandarina':'DA7343',
    'concreto':'B8B1A7','hierro':'303033','puerta':'44515A','aluminio':'ADAFAF','marron':'3C2C27',
    'gris':'858A8D','tuberia':'C3BBAF','verde':'305C55','cortina':'A99E8D','persiana':'747D85',
    'reflejo':'1E3442','azul':'223844','vidrio':'141C23','pino':'84583F','tinaco':'212124','sombra':'25221D',
    'pasto':'728238','verde prado':'828B28','hierba':'4D691F','pasto seco':'B2A15E','corteza':'624936',
    'hoja':'527326','lima':'8BA84A','sombra verde':'37471B','agave':'387450','maceta':'BF5838','arcilla':'D97E4A',
    'banqueta':'938E83','piso 0':'BDAF9D','piso 1':'B3A693','piso 2':'C1B59F','piso 3':'BFB19B',
    'piedra':'6F6357','junta':'5B5953','duna':'C5B69F','verde seco':'899468',
}
def material(key):
    raw=bytes.fromhex(colors[key])
    col=tuple(((n/255+.055)/1.055)**2.4 for n in raw)
    mat=bpy.data.materials.new('Patio · '+key)
    graph=mat.node_tree
    p=graph.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value=(*col,1)
    p.inputs['Roughness'].default_value=.76
    if key in ['vidrio','reflejo','azul','aluminio','gris','tinaco','hierro']:
        p.inputs['Roughness'].default_value=.23 if key in ['vidrio','reflejo','azul'] else .49
        p.inputs['Metallic'].default_value=.28
    if key in ['hoja','lima','agave','verde prado','hierba','pasto seco']:
        p.inputs['Emission Color'].default_value=(*col,1)
        p.inputs['Emission Strength'].default_value=.09
        mat.cycles.emission_sampling='NONE'
    # Motas del aplanado, árido en pavimento y desgaste del césped. En coordenadas de mundo.
    floor=key.startswith('piso') or key in ['pasto','junta','concreto','banqueta','corteza']
    if floor or key in ['crema','ocre','amarillo','tierra','azul cielo','marfil','mandarina','verde seco']:
        crd=graph.nodes.new('ShaderNodeTexCoord')
        noise=graph.nodes.new('ShaderNodeTexNoise')
        noise.inputs['Scale'].default_value=2.6 if floor else 1.6
        noise.inputs['Detail'].default_value=6
        noise.inputs['Roughness'].default_value=.76
        graph.links.new(crd.outputs['Object'],noise.inputs[0])
        ramp=graph.nodes.new('ShaderNodeValToRGB')
        power=.75 if floor else .21
        if key=='pasto':power=1.54
        for e,fac in zip(ramp.color_ramp.elements,(-1,1)):
            e.position=.5+.31*fac
            e.color=(*[max(0,c*(1+fac*power))for c in col],1)
        graph.links.new(noise.outputs['Fac'],ramp.inputs[0])
        graph.links.new(ramp.outputs[0],p.inputs['Base Color'])
        fine=graph.nodes.new('ShaderNodeTexNoise')
        fine.inputs['Scale'].default_value=182 if floor else 87
        fine.inputs['Detail'].default_value=3
        graph.links.new(crd.outputs['Object'],fine.inputs[0])
        bump=graph.nodes.new('ShaderNodeBump')
        bump.inputs['Strength'].default_value=.47
        bump.inputs['Distance'].default_value=.009 if floor else .004
        graph.links.new(fine.outputs['Fac'],bump.inputs['Height'])
        graph.links.new(bump.outputs[0],p.inputs['Normal'])
    return mat

def build(scene):
    a=Barrio(scene)
    # Pequeña plaza pavimentada con franjas de césped y accesos a las viviendas.
    a.box('junta',0,0,-.134,80,80,.236)
    for i in range(-4,4):
        for j in range(-4,4):
            a.box('piso '+str(a.R.randrange(4)),(i+.5)*1.23,(j+.5)*1.23,-.033,1.225,1.225,.064)
    for side in (-1,1):
        a.grass(0,6.4*side,18.5,2.94)
        a.grass(side*7.13,0,4.4,9.84)
        a.box('marfil',4.95*side,0,-.005,.089,10,.046)
        a.box('marfil',0,4.95*side,-.005,9.9,.089,.046)
        for x in (-8.1,-2.54,3.05,7.57):
            a.maguey(x,side*7.11,0,a.R.uniform(1.05,1.65))
        for y in (-5,5):
            a.maguey(side*6.56,y,0,1.3)
        for y in (-7.1,7.1):
            a.tree(side*6.92,y,a.R.uniform(1.04,1.41))
        a.tree(side*8.04,1.32,a.R.uniform(.88,1.24))
        a.feston((-9,side*7.8,4.3),(9,side*7.8,4.67))
        a.feston((side*8,-9,4.24),(side*8,9,4.12))
    for angle,depth in [(0,9.16),(pi,9.16),(-pi/2,10.2),(pi/2,10.2)]:
        for i in range(-2,2):
            x=(i+.5)*4.73
            y=depth+a.R.uniform(0,.24)
            a.transform(x*cos(angle)-y*sin(angle),x*sin(angle)+y*cos(angle),angle)
            a.home(('ocre','azul cielo','mandarina','amarillo')[i+2],i)
    # La calle entre edificios da a una segunda fila de fachadas.
    for i in (-4,-3,2,3):
        a.transform((i+.5)*4.73,12.7)
        a.home('tierra' if i%2 else 'verde seco',i)
    a.finish()
    world=scene.world=bpy.data.worlds.new('Cielo de tarde')
    atm=world.node_tree.nodes.new('ShaderNodeTexSky')
    atm.sky_type='MULTIPLE_SCATTERING'
    atm.sun_elevation=radians(44)
    atm.sun_rotation=radians(215)
    atm.sun_disc=False
    atm.altitude=2100
    atm.aerosol_density=1.4
    world.node_tree.links.new(atm.outputs[0],world.node_tree.nodes['Background'].inputs[0])
    world.node_tree.nodes['Background'].inputs[1].default_value=.14
    light=bpy.data.lights.new('Sol de tarde','SUN')
    light.energy=4.1
    light.color=(1,.887,.70)
    light.angle=radians(1.7)
    sun=bpy.data.objects.new('Sol',light)
    sun.location=(-.69,-.83,1.23)
    sun.rotation_euler=(-sun.location).to_track_quat('-Z','Y').to_euler()
    scene.collection.objects.link(sun)
    return a.group