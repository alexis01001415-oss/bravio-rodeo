// Convierte el render de Cycles y desvanece las sombras de la orilla
// antes de colocar la ilustración sobre un fondo claro u oscuro.
import sharp from 'sharp'
import { fileURLToPath } from 'node:url'

const path = file => fileURLToPath(new URL('../../public/3d/' + file, import.meta.url))
const render = sharp(path('bravio.png'))
const { width, height } = await render.metadata()
const alpha = Buffer.alloc(width * height * 4, 255)
for (let y = 0; y < height; y++) {
  for (let x = 0; x < width; x++) {
    const distance = Math.min(x, y, width - 1 - x, height - 1 - y)
    const t = Math.min(1, distance / 68)
    alpha[(width * y + x) * 4 + 3] = Math.round(255 * t * t * (3 - 2 * t))
  }
}
await render
  .composite([{ input: alpha, raw: { width, height, channels: 4 }, blend: 'dest-in' }])
  .webp({ quality: 92, alphaQuality: 100, effort: 5 })
  .toFile(path('bravio.webp'))
