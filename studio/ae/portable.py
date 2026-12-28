"""Normaliza exclusivamente las referencias JSON de archivos de medios y de salida de Adobe 27.
Mantiene la posición y el tamaño de cada bloque binario. Otros archivos de proyecto se rechazan.
"""
from pathlib import Path
import json, re

root = Path(__file__).resolve().parents[2]
tmp = root/'tmp'/'ae'
src = root/'studio'/'ae'/'Bravio-rodeo.aep'
raw = src.read_bytes()
def normalise(match):
    current = match.group()
    ref = json.loads(current)
    path = ref['fullpath']
    if path.endswith(r'\studio\ae\pase.mp4'):
        ref['fullpath'] = r'C:\Bravio\studio\ae\pase.mp4'
    elif path.endswith(r'\tmp\ae\finish'):
        ref['fullpath'] = r'C:\Bravio\tmp\ae\finish'
    else:
        raise ValueError("Referencia desconocida")
    ref['server_name']=''
    final = json.dumps(ref,separators=(',',':')).encode('ascii')
    if len(final)>len(current): raise ValueError("El bloque no se puede normalizar")
    return final[:-1]+b' '*(len(current)-len(final))+b'}'
updated,count = re.subn(rb'\{"ascendcount_base":[^{}]*?\}',normalise,raw)
assert len(updated)==len(raw) and count==2
assert b'Users' not in updated.replace(b'\0',b'')
tmp.mkdir(exist_ok=True,parents=True)
if raw!=updated:
    (tmp/'master-local.aep').write_bytes(raw)
    src.write_bytes(updated)
print("Referencias de archivo normalizadas")
