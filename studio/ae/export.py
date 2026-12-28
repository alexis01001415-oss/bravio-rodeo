"""Lee las curvas de transformación de los comentarios de las capas de After Effects.
Se limita a esta familia de composiciones 2D de trazados estáticos y animación temporal."""
import json, re
from pathlib import Path

base = Path(__file__).resolve().parent
out = base.parents[1] / 'public' / 'lottie'
out.mkdir(exist_ok=True,parents=True)
paths = json.loads((base/'trazos.json').read_text(encoding='utf8'))
layers = re.findall(b'BRAVIO_MOTION_BEGIN(.*?)BRAVIO_MOTION_END',(base/'Bravio-lottie.aep').read_bytes())
if len(layers)!=18: raise ValueError('Vuelve a ejecutar lottie.jsx con AE 27 para generar los comentarios de las capas.')

def constant(k): return dict(a=0,k=k)
def track(data):
    if not isinstance(data[0],list): return constant(data[0] if len(data)==1 else data)
    keys=[]
    for i,(t,v,inf,outf) in enumerate(data):
        system=dict(t=t,s=[round(n,4) for n in v])
        if i+1<len(data):
            system['o']=dict(x=outf/100,y=0)
            system['i']=dict(x=1-data[i+1][2]/100,y=1)
        keys.append(system)
    return dict(a=1,k=keys)

def paint(hex):
    return constant([round(int(hex[i:i+2],16)/255,5) for i in (1,3,5)]+[1])

def shape(path):
    items=[dict(ty='sh',ks=constant({k:path[k] for k in ('i','o','v','c')}))]
    if path['edge']: items.append(dict(ty='st',c=paint(path['edge']),o=constant(100),w=constant(path['w']),lc=2,lj=2))
    if path['ink']: items.append(dict(ty='fl',c=paint(path['ink']),o=constant(100),r=1))
    items.append(dict(ty='tr',p=constant([0,0]),a=constant([0,0]),s=constant([100,100]),r=constant(0),o=constant(100),sk=constant(0),sa=constant(0)))
    return dict(ty='gr',it=items)

for name in ['sombrero','bota','herradura']:
    anim=dict(v='5.13.0',fr=30,ip=0,op=90,w=320,h=320,nm=name,ddd=0,assets=[],layers=[])
    for raw in layers:
        comp,label,figure,idx,a,p,r,s,o=json.loads(raw)
        if comp!=name: continue
        tr=dict(a=track(a),p=track(p),r=track(r),s=track(s),o=track(o))
        curves=[shape(d) for d in reversed(paths[figure])]
        anim['layers'].append(dict(ddd=0,ind=idx,ty=4,nm=label,sr=1,ks=tr,ao=0,shapes=curves,ip=0,op=90,st=0,bm=0))
    anim['layers'].sort(key=lambda l:l['ind'])
    (out/(name+'.json')).write_text(json.dumps(anim,separators=(',',':')),encoding='utf8')
