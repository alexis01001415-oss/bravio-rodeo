"""Conversión del pase de cámara y compresión del máster con fotogramas clave frecuentes."""
from pathlib import Path
import subprocess, sys
from imageio_ffmpeg import get_ffmpeg_exe

root = Path(__file__).resolve().parents[2]
tmp = root / 'tmp' / 'ae'
video = root / 'public' / 'media'
video.mkdir(exist_ok=True, parents=True)
def transcode(*args):
    subprocess.run([get_ffmpeg_exe(), '-nostdin', '-hide_banner', '-loglevel','error','-y', *args],check=True)
if sys.argv[1]=='source':
    transcode('-framerate','24','-start_number','1','-i',tmp/'frames'/'rodeo-%04d.png',
              '-an','-c:v','libx264','-pix_fmt','yuv420p','-g','12','-crf','13',
              Path(__file__).with_name('pase.mp4'))
else:
    frames = sorted((tmp/'finish').glob('master-*.tif'))
    assert len(frames)==144, f'Faltan fotogramas del máster ({len(frames)}/144)'
    transcode('-framerate','24','-start_number',str(int(frames[0].stem[-4:])),
              '-i',tmp/'finish'/'master-%04d.tif','-an','-c:v','libx264','-g','5',
              '-bf','0','-preset','slow','-crf','25','-pix_fmt','yuv420p','-movflags','+faststart',video/'rodeo.mp4')
    transcode('-i',video/'rodeo.mp4','-frames:v','1','-vf','scale=1440:810:flags=lanczos',
              '-q:v','4',video/'rodeo.jpg')