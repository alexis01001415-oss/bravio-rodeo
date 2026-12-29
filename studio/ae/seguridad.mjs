// Exporta únicamente el segundo recorrido de Blender (SECUENCIA=1).
import sharp from 'sharp';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const src = resolve(import.meta.dirname, '../../tmp/ae/seguridad');
const dest = resolve(import.meta.dirname, '../../public/seguridad');
const quality = Number(process.env.CALIDAD || 58);

async function encode(index) {
  const input = resolve(src, 'rodeo-' + String(index + 1).padStart(4, '0') + '.png');
  const output = resolve(dest, String(index).padStart(2, '0') + '.webp');
  const { data, info } = await sharp(input)
    .webp({ quality, effort: 5, smartSubsample: true })
    .toBuffer({ resolveWithObject: true });
  if (info.width !== 1080 || info.height !== 810) {
    throw new Error('Revisa el tamaño del fotograma ' + input);
  }
  return { data, output };
}

const frames = await Promise.all(Array.from({ length: 50 }, (_, i) => encode(i)));
const bytes = frames.reduce((sum, frame) => sum + frame.data.byteLength, 0);
console.log(frames.length, 'cuadros a calidad', quality, 'pesan', bytes, 'bytes');
await mkdir(dest, { recursive: true });
await Promise.all(frames.map(({ output, data }) => writeFile(output, data)));