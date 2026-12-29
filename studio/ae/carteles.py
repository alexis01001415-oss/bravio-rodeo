"""Convierte los cinco carteles originales en capas vectoriales y curvas Lottie."""
from pathlib import Path
from xml.etree import ElementTree as ET
from base64 import b64encode
from json import dumps

public=Path(__file__).resolve().parents[2]/'public'
ns='http://www.w3.org/2000/svg'
ET.register_namespace('',ns)
def fixed(v):
    return {'a':0,'k':v}
def animate(values,vector):
    keys=[]
    for index,val in enumerate(values):
        k={'t':round(90*index/(len(values)-1)), 's':vector(val)}
        if index<len(values)-1:
            k.update({'i':{'x':[.37],'y':[1]},'o':{'x':[.36],'y':[0]},'e':vector(values[index+1])})
        keys.append(k)
    if keys[-1]['s'] != keys[0]['s']:
        # Cerrar el arco sin un salto en la posición ni en la velocidad.
        keys[-1].update(e=keys[0]['s'], o={'x':[.38],'y':[0]}, i={'x':[.62],'y':[1]})
        keys.append({'t':118,'s':keys[0]['s']})
    return {'a':1,'k':keys}

# Ángulo, tamaño y trayectoria vertical de cada ilustración.
moves={
 'familia':([-23,10,-4,0,12,-3],[77,108,96,100,105,93],[36,-18,3,0,-12,8]),
 'boda':([-5,2,-2,0,1,-2,5],[70,101,96,112,98,109,94],[18,2,0,0,-2,0,4]),
 'equipo':([-10,6,-3,1,0,0],[78,99,105,100,102,96],[72,-23,5,-6,0,-12,0]),
 'peques':([25,-17,13,-12,9,-5,2],[78,106,100,108,102,96],[36,-14,10,-21,5,-13,2]),
 'cumple':([-10,8,-3,6,-3,0],[83,105,99,101,105,97],[42,-17,1,-12,5,-16,8])
}
for name,poses in moves.items():
    file='fiesta-'+name
    children=list(ET.parse(public/'art'/(file+'.svg')).getroot())
    assets=[];layers=[]
    def layer(label,nodes,angles=(0,0),sizes=(100,100),heights=(0,0)):
        i=len(layers)
        group=ET.Element('svg',{'viewBox':'0 0 480 480','width':'480','height':'480'})
        group.extend([children[0],*nodes])
        src=b64encode(ET.tostring(group,encoding='utf-8')).decode('ascii')
        assets.append(dict(id=label,w=480,h=480,u='',p='data:image/svg+xml;base64,'+src,e=1))
        ks=dict(o=fixed(100),a=fixed([240,240,0]),
           p=animate(heights,lambda h:[240,240+h,0]),
           s=animate(sizes,lambda s:[s,s,100]),r=animate(angles,lambda a:[a]))
        layers.append(dict(ty=2,ddd=0,ind=i+1,nm=label,refId=label,ks=ks,ip=0,op=118,st=0,sr=1,ao=0,bm=0))
    star=next(i for i,c in enumerate(children) if c.tag.endswith('}use'))
    main=16 if name=='familia' else len(children)-2
    rays=2 if name=='boda' else 4
    layer('tinta',children[-1:])
    if name=='familia':
        layer('sombrero2',children[17:19],*poses)
        layer('sombrero1',children[16:17],[12,-5,0,-6,11],[87,99,110,97,96],[0,18,-12,4,11])
    else:
        layer('emblema',children[main:-1],*poses)
    layer('lucerosA',children[star:main:2],[-5,5,-5],[56,107,84,102,92,104])
    layer('lucerosB',children[star+1:main:2],[10,-3,3,9],[80,88,102,94,100,92])
    layer('rayos',children[rays:star],[-38,48],[148,148])
    layer('papel',children[1:rays])
    data=dict(v='5.12.2',fr=30,ip=0,op=118,w=480,h=480,nm=file,ddd=0,assets=assets,layers=layers)
    (public/'lottie'/(file+'.json')).write_text(dumps(data,separators=(',',':')),encoding='utf8')
