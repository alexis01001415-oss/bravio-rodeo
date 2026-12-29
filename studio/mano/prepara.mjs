// Extrae las islas de la mano y la muñeca del mapa de color de MakeHuman.
// El margen y las coordenadas se comparten con atlas() en pose.py.
import { readFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import sharp from 'sharp'

const dir = 'tmp/mano10/'
const skin = await readFile(dir + 'skins/young_asian_male/young_lightskinned_male_diffuse3.png')
if (
  createHash('sha256').update(skin).digest('hex') !==
  'f50016a5507fc687dc8df06599c8ea48de950cd185de33a71cafc1319ddab4d5'
) {
  throw Error('La textura de MakeHuman no coincide con el original de studio/mano/README.md')
}
const wrist = await sharp(skin)
  .extract({ left: 0, top: 264, width: 96, height: 192 })
  .png()
  .toBuffer()
const atlas = await sharp(skin)
  .extract({ left: 728, top: 1628, width: 416, height: 416 })
  .extend({ right: 96, background: '#C38F79' })
  .composite([{ input: wrist, left: 416, top: 0 }])
  .png()
  .toBuffer()
const faces = JSON.parse(await readFile(dir + 'islas.json', 'utf8'))
const d = faces
  .map((points) => 'M' + points.map(([x, y]) => x.toFixed(2) + ',' + y.toFixed(2)).join('L') + 'Z')
  .join('')
const mask = await sharp(
  Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="416"><path d="${d}" fill="white" stroke="white" stroke-width="10" stroke-linejoin="round"/></svg>`,
  ),
)
  .ensureAlpha()
  .extractChannel('alpha')
  .raw()
  .toBuffer()
const fmt = { width: 1024, height: 832, channels: 3 }
const rgb = await sharp(atlas)
  .removeAlpha()
  .resize(fmt.width)
  .sharpen({ sigma: 2.25, m1: 1.35, m2: 1.7 })
  .raw()
  .toBuffer()
const tint = [188, 134, 106]
let seed = 7
function random() {
  seed = (Math.imul(seed, 1664525) + 1013904223) | 0
  return (seed >>> 0) / 4294967296
}
for (let y = 0; y < fmt.height; y++)
  for (let x = 0; x < fmt.width; x++) {
    const k = (y * fmt.width + x) * 3
    const valid = mask[(y >> 1) * 512 + (x >> 1)]
    // Mezcla cálida en la cutícula y luz fría en la uña.
    let nail = 0,
      tip = 0
    for (const [cx, cy, a, b, angle] of [
      [296.8, 384.5, 5.2, 7.5, 0.43],
      [371, 303.5, 6.4, 7.2, 0.78],
    ]) {
      const dx = x * 0.5 - cx,
        dy = y * 0.5 - cy
      const u = (dx * Math.cos(angle) - dy * Math.sin(angle)) / a
      const v = (dx * Math.sin(angle) + dy * Math.cos(angle)) / b
      const r = Math.abs(u) ** 2.4 + Math.abs(v) ** 2.4
      nail += Math.max(0, Math.min(1, (1 - r) * 4))
      tip += Math.max(0, Math.min(1, (1 - r) * 4)) * Math.exp(-((v - 0.77) ** 2) * 76)
    }
    const grain = 10 * (random() + random() + random() - 1.5) * (1 - 0.84 * nail)
    for (let ch = 0; ch < 3; ch++) {
      const value = rgb[k + ch] + grain
      rgb[k + ch] = valid
        ? Math.max(
            0,
            Math.min(
              255,
              Math.round(
                value * (1 - 0.8 * nail) +
                  0.8 * nail * [228, 180, 168][ch] +
                  tip * [15, 28, 31][ch],
              ),
            ),
          )
        : tint[ch]
    }
  }
await sharp(rgb, { raw: fmt })
  .jpeg({ quality: 93, chromaSubsampling: '4:4:4' })
  .toFile(dir + 'piel.jpg')
