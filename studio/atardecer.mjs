// Tres planos transparentes. Las alturas corresponden a la perspectiva del
// primer encuadre. Sólo se ejecuta al crear las texturas, nunca en el navegador.
import sharp from 'sharp'
const W = 2304,
  H = 1296
let seed = 227
const rand = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
const table = Float32Array.from({ length: 1024 ** 2 }, () => rand() * 2 - 1)
const mix = (a, b, f) => a + (b - a) * f
const unit = (f) => Math.min(1, Math.max(0, f))
const fade = (t) => t * t * (3 - 2 * t)
const smooth = (a, b, x) => fade(unit((x - a) / (b - a)))
function noise(x, y) {
  const i = Math.floor(x),
    j = Math.floor(y)
  const u = fade(x - i),
    v = fade(y - j)
  const a = (i + 1024 * j) & 1048575
  return mix(
    mix(table[a], table[(a + 1) & 1048575], u),
    mix(table[(a + 1024) & 1048575], table[(a + 1025) & 1048575], u),
    v,
  )
}
function fbm(x, y, n = 6, r = 0.53) {
  let sum = 0,
    amp = 1
  for (let i = 0; i < n; i++) {
    sum += noise(x, y) * amp
    x = x * 2.107 + 9.1
    y = y * 2.03 - 2.75
    amp *= r
  }
  return sum
}
const rgb = (a, b, f) => a.map((x, i) => mix(x, b[i], unit(f)))
const save = async (name, from, to, pixel) => {
  const w = W,
    h = to - from,
    data = new Uint8ClampedArray(w * h * 4)
  for (let y = from; y < to; y++)
    for (let x = 0; x < w; x++) {
      const color = pixel(x, y, x / w, y / H)
      if (!color) continue
      const i = ((y - from) * w + x) * 4,
        grain = (rand() + rand() - 1) * 8
      for (let k = 0; k < 3; k++) data[i + k] = color[k] + grain
      data[i + 3] = color[3] ?? 255
    }
  await sharp(Buffer.from(data.buffer), { raw: { width: w, height: h, channels: 4 } })
    .resize(1680)
    .webp({ quality: 75, effort: 6, alphaQuality: 86 })
    .toFile('public/art/' + name + '.webp')
}
await save('cielo', 0, 972, (x, y, u, v) => {
  const l = Math.exp(-6 * (u - 0.678) ** 2)
  const height = v + 0.055 * l
  const b = fbm(u * 5, v * 9, 6) * 0.36
  const mist = fbm(u * 7, v * 37 + b, 7, 0.6)
  const cloud = fbm(u * 4 + 2, v * 18 + b * 1.25, 7, 0.56)
  const sky = rgb([36, 14, 27], [223, 64, 26], smooth(-0.13, 0.54, height + b * 0.055))
  const fire = rgb(sky, [255, 144, 50], smooth(0.3, 0.74, height + 0.045 * mist))
  const glow = rgb(fire, [255, 224, 119], l * smooth(0.32, 0.73, height) * 0.9)
  const d = smooth(0.1, 1.2, cloud * 0.67 + mist * 0.56 + b * 0.15)
  const color = rgb(glow, [58, 13, 28], d * (0.52 - 0.46 * v) * smooth(0.67, 0.26, v))
  const lining = smooth(0.1, 0.9, mist) * smooth(0.22, 0.48, v) * 0.44
  return rgb(color, [255, 177, 65], lining)
})
// Taludes, roca estratificada y contraluces de los cerros.
const mesas = [
  [
    [0, 0.52],
    [0.14, 0.55],
    [0.26, 0.495],
    [0.37, 0.57],
    [0.45, 0.525],
    [0.546, 0.58],
    [0.61, 0.55],
    [0.64, 0.574],
    [0.73, 0.53],
    [0.76, 0.565],
    [0.83, 0.486],
    [0.91, 0.5],
    [1, 0.47],
  ],
  [
    [0, 0.42],
    [0.19, 0.57],
    [0.36, 0.544],
    [0.43, 0.58],
    [0.464, 0.505],
    [0.47, 0.393],
    [0.48, 0.385],
    [0.484, 0.363],
    [0.505, 0.363],
    [0.51, 0.382],
    [0.52, 0.38],
    [0.527, 0.5],
    [0.557, 0.56],
    [0.61, 0.595],
    [0.682, 0.56],
    [0.763, 0.584],
    [0.796, 0.54],
    [0.805, 0.45],
    [0.829, 0.45],
    [0.831, 0.51],
    [0.89, 0.54],
    [1, 0.394],
  ],
  [
    [0, 0.37],
    [0.159, 0.467],
    [0.27, 0.5],
    [0.375, 0.584],
    [0.46, 0.562],
    [0.52, 0.62],
    [0.66, 0.64],
    [0.756, 0.61],
    [0.803, 0.62],
    [0.86, 0.563],
    [0.885, 0.482],
    [0.89, 0.356],
    [0.898, 0.34],
    [0.9, 0.31],
    [0.926, 0.31],
    [0.93, 0.395],
    [0.94, 0.4],
    [0.944, 0.275],
    [0.96, 0.26],
    [0.965, 0.216],
    [1, 0.21],
  ],
  [
    [0, 0.5],
    [0.24, 0.6],
    [0.34, 0.56],
    [0.46, 0.65],
    [0.5, 0.641],
    [0.59, 0.656],
    [0.8, 0.667],
    [0.94, 0.595],
    [1, 0.5],
  ],
]
const ridge = mesas.map((path, i) =>
  Float32Array.from({ length: W }, (_, x) => {
    const u = x / W
    const end = path.findIndex(([n]) => n > u)
    const [a, b] = path[end - 1],
      [c, d] = path[end]
    return (
      H *
      (mix(b, d, (u - a) / (c - a)) +
        fbm(u * 54, i * 22 + 1, 6, 0.7) * (0.0046 + (i === 0 ? 0.007 : 0)) +
        fbm(312 * u, i, 4) * 0.0017)
    )
  }),
)
const base = [
  [209, 85, 36],
  [141, 42, 22],
  [70, 20, 21],
  [44, 17, 20],
]
await save('sierra', 243, 972, (x, y, u, v) => {
  const f = fbm(u * 46, v * 22, 4)
  for (let i = 3; i >= 0; i--) {
    const z = y - ridge[i][x]
    if (z < 0) continue
    const b = fbm(x * 0.08 + v * 5 + f * 0.5, v * 17, 5, 0.67)
    const strata = fbm(u * 16, v * 130 + f, 4)
    const rock = b * 0.86 + strata * 0.47 + f * 0.65
    const haze = smooth(0, 0.15, z / H) * 0.72 + smooth(0.525, 0.68, v) * 0.97
    const rim = 1 - smooth(0, 3 + Math.abs(b) * 2, z)
    const t = rgb(base[i], [255, 99, 28], 0.035 * rock + 0.23 * rim)
    return rgb(
      t,
      [255, 123, 42],
      (0.25 + 0.52 * Math.exp(-19 * (u - 0.66) ** 2)) * haze * (1.04 - i * 0.21),
    )
  }
})
await save('arena', 810, 1296, (x, y, u, v) => {
  const t = (v - 0.667) * 3
  const rim = fbm(u * 24, 13, 5) * 0.013
  if (t < rim) return
  const a = 0.115 + t
  const r = (u - 0.66) / a,
    z = 1 / a
  const surface = fbm(r * 4, z * 3, 6, 0.67)
  const rock = fbm(r * 34, z * 27, 5, 0.62)
  const back = fbm(r * 34 + 0.12, z * 27, 5, 0.62)
  const grain = fbm(x * 0.23, y * 0.47, 4, 0.6)
  const light = Math.exp(-3.9 * (u - 0.67) ** 2) * Math.exp(-t * 2.3)
  const flash = Math.exp(-23 * (u - 0.675) ** 2) * Math.exp(-t * 3.1)
  const facets = (back - rock) * 0.59 + grain * 0.09 + surface * 0.081 + rock * 0.08
  const soil = rgb([41, 14, 16], [157, 57, 27], 0.26 + facets * 0.53)
  const sand = rgb(soil, [255, 130, 45], light * (0.71 + facets * 1.15) + flash * 0.31)
  return rgb(sand, [27, 10, 16], smooth(0.52, 1.15, t) * 0.88)
})

// El grano es una pequeña textura repetida. Evita recalcular turbulencia SVG
// al pintar paneles grandes o al redimensionar la ventana.
const paper = Buffer.from(Array.from({length:128*128},()=>Math.round(90+rand()*102)))
await sharp(paper,{raw:{width:128,height:128,channels:1}})
  .webp({quality:54,effort:6}).toFile('public/art/papel.webp')
