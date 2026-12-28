// Atlas de dorso y uñas para el modelo. Se expande el borde de piel para que las
// mipmaps del GLB conserven su cromaticidad al girar el pulgar.
import sharp from 'sharp'
import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'

const path = 'tmp/dedo/'
const jpg = await readFile(path + 'male.jpg')
if (
  createHash('sha256').update(jpg).digest('hex') !==
  '4484dc6b1eb3843ced7828d03e1419aafe7b23aa3db59020268ec1944fc67cd2'
)
  throw Error('Revisa el original en README.md')
const {
  data,
  info: { width, height, channels },
} = await sharp(jpg)
  .extract({ top: 0, left: 0, width: 2490, height: 3296 })
  .resize({ width: 1080 })
  .removeAlpha()
  .raw()
  .toBuffer({ resolveWithObject: true })
const queue = []
const valid = new Uint8Array(width * height)
for (let i = 0; i < valid.length; i++) {
  const j = 3 * i
  if (data[j] - data[j + 1] > 36 && data[j] - data[j + 2] > 35 && data[j + 1] < 134) {
    valid[i] = 1
    queue.push(i)
  }
}
for (let i = 0; i < queue.length; i++) {
  const index = queue[i]
  for (let n of [index - 1, index + 1, index + width, index - width]) {
    if (n < 0 || n >= valid.length || valid[n]) continue
    valid[n] = 1
    for (let c = 0; c < 3; c++) data[3 * n + c] = data[3 * index + c]
    queue.push(n)
  }
}
await sharp(data, { raw: { width, height, channels } })
  .jpeg({ quality: 92 })
  .toFile(path + 'piel.jpg')
