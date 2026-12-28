// Small repeating print textures, generated once so scrolling needs no GPU filters.
import sharp from 'sharp'
let seed = 37889
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
const w = 384
let paper = Buffer.alloc(w * w),
  type = Buffer.alloc(w * w * 4, 255)
for (let i = 0; i < w * w; i++) {
  paper[i] = Math.floor(rand() * 170 + rand() * 85)
  const r = rand()
  type[4 * i + 3] = r < 0.034 ? 40 + rand() * 160 : 255
}
for (let n = 0; n < 850; n++) {
  const i = Math.floor(rand() * w * w),
    sz = 0.2 + Math.pow(rand(), 5) * 2.25,
    o = rand()
  for (let j = -3; j <= 3; j++)
    for (let k = -3; k <= 3; k++) {
      const dest = (i + j + k * w + w * w) % (w * w)
      if (Math.hypot(j, k) < sz * rand() * 1.65) type[4 * dest + 3] = o * 155
    }
}
await sharp(paper, { raw: { width: w, height: w, channels: 1 } })
  .toColourspace('b-w')
  .png()
  .toFile('public/art/fibra.png')
await sharp(type, { raw: { width: w, height: w, channels: 4 } })
  .png({ palette: true })
  .toFile('public/art/tinta.png')
let torn = 'M0 0H1600V14'
for (let i = 1600; i > 0; i -= 2)
  torn +=
    'L' +
    i +
    ' ' +
    Math.round(10 + Math.sin(i * 0.023) * 1.7 + Math.sin(i * 0.052) * 1.3 + rand() * 5 + rand() * 3)
const { writeFile } = await import('node:fs/promises')
await writeFile(
  'public/art/rasgado.svg',
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 24" preserveAspectRatio="none"><path d="' +
    torn +
    'Z" fill="#faedd4"/></svg>',
)
