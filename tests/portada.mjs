// node tests/portada.mjs http://127.0.0.1:4173/
import assert from 'node:assert/strict'
import { chromium } from 'playwright'

const url = process.argv[2] || 'http://127.0.0.1:4173/'
const sizes = [
  [320, 568],
  [768, 1024],
  [900, 1080],
  [390, 844],
  [412, 823],
  [430, 932],
  [568, 320],
  [667, 375],
  [844, 390],
  [1024, 768],
  [1366, 768],
  [1440, 900],
  [1920, 1080],
]

// Las dos fuentes tienen márgenes transparentes distintos. Medimos el alfa en
// píxeles CSS visibles. El primer plano deja el patín bajo el borde inferior.
function measure(source, poster) {
  const errors = []
  const rect = source.getBoundingClientRect()
  const probe = document.createElement('canvas')
  probe.width = Math.round(rect.width)
  probe.height = Math.round(rect.height)
  const ctx = probe.getContext('2d', { willReadFrequently: true })
  ctx.drawImage(source, 0, 0, probe.width, probe.height)
  const { data } = ctx.getImageData(0, 0, probe.width, probe.height)
  const visible = (node) =>
    node.checkVisibility({ opacityProperty: true, visibilityProperty: true })
  if (!visible(source)) errors.push('capa oculta')
  const portrait = matchMedia('(max-width: 900px) and (orientation: portrait)').matches
  const labels = [
    ['#cabecera .emblem'],
    ['#cabecera .tools'],
    ['.service', 11.5],
    ['.opening'],
    ['.horn-type'],
    ['.punchline'],
    ['.location', 13],
  ].map(([selector, min]) => {
    const node = document.querySelector(selector)
    const box = node.getBoundingClientRect()
    if (!visible(node) || !box.width || !box.height) errors.push(selector + ' oculto')
    const font = parseFloat(getComputedStyle(node).fontSize)
    if (min && font < min) errors.push(selector + ' mide ' + font.toFixed(2) + ' px')
    let bounds = box
    if (node instanceof HTMLImageElement) {
      if (!node.naturalWidth) errors.push(selector + ' no cargó')
    } else if (!selector.startsWith('#')) {
      const range = document.createRange()
      range.selectNodeContents(node)
      bounds = range.getBoundingClientRect()
    }
    if (
      bounds.left < -0.5 ||
      bounds.right > innerWidth + 0.5 ||
      bounds.top < -0.5 ||
      bounds.bottom > innerHeight + 0.5
    )
      errors.push(selector + ' cortado')
    return { selector, bounds, hits: 0 }
  })
  for (const header of labels.slice(0, 2)) {
    const a = header.bounds
    for (const { selector, bounds: b } of labels.slice(2)) {
      if (a.right > b.left && a.left < b.right && a.top < b.bottom && a.bottom > b.top)
        errors.push(header.selector + ' invade ' + selector)
    }
  }

  const mask = poster ? null : new Uint8Array(innerWidth * innerHeight)
  let left = Infinity,
    top = Infinity,
    right = -Infinity,
    bottom = -Infinity,
    count = 0,
    overlap = 0
  for (let y = 0; y < probe.height; y++) {
    for (let x = 0; x < probe.width; x++) {
      // La sombra y las motas tienen transparencia. Se conserva sólo el producto.
      if (data[(y * probe.width + x) * 4 + 3] < 248) continue
      const px = rect.left + x + 0.5
      const py = rect.top + y + 0.5
      if (px < 0 || px >= innerWidth || py < 0 || py >= innerHeight) continue
      count++
      left = Math.min(left, px)
      right = Math.max(right, px)
      top = Math.min(top, py)
      bottom = Math.max(bottom, py)
      if (px >= 0 && px < innerWidth && py >= 0 && py < innerHeight) {
        const index = Math.floor(py) * innerWidth + Math.floor(px)
        if (poster) overlap += poster.mask[index]
        else mask[index] = 1
      }
      for (const label of labels) {
        const b = label.bounds
        if (px >= b.left && px <= b.right && py >= b.top && py <= b.bottom) label.hits++
      }
    }
  }
  if (!count) throw new Error('No se detectó el toro')
  for (const { selector, hits } of labels) {
    if (hits) errors.push(selector + ' invade la silueta en ' + hits + ' px²')
  }
  const w = right - left + 1
  const h = bottom - top + 1
  const x = (left + right) / 2
  const y = (top + bottom) / 2
  if (left < 2 || top < 2 || right > innerWidth - 2) errors.push('silueta recortada')
  // El límite vertical manda en tableta y en monitores panorámicos.
  const minWidth = portrait
    ? Math.min(innerWidth * 0.6, innerHeight * 0.34)
    : Math.min(innerWidth * 0.32, innerHeight * 0.54)
  if (w < minWidth || h < w * 0.63 || h > w * 1.6 || count < w * h * 0.22)
    errors.push('silueta pequeña o incompleta')
  if (
    Math.abs(x / innerWidth - (portrait ? 0.5 : 0.72)) > 0.05 ||
    Math.abs(y / innerHeight - (portrait ? 0.745 : 0.6)) > 0.087
  )
    errors.push('silueta fuera de encuadre')
  // Intersección sobre unión. Permite el balanceo del ralentí, pero detecta
  // cambios de pose que conservarían el tamaño de la caja envolvente.
  const match = poster ? overlap / (poster.count + count - overlap) : 1
  return { x, y, w, h, count, errors, mask, match }
}

const browser = await chromium.launch({
  channel: process.env.BROWSER_CHANNEL || 'chrome',
  args: ['--enable-unsafe-swiftshader'],
})
const failures = []
try {
  for (const [width, height] of sizes) {
    const size = width + '×' + height
    const page = await browser.newPage({ viewport: { width, height } })
    // El cartel permanece en pantalla hasta que la interacción solicita el GLB.
    let started = false
    const prev = failures.length
    const gate = Promise.withResolvers()
    try {
      await page.route('**/3d/bravio.glb*', async (route) => {
        started = true
        await gate.promise
        await route.continue()
      })
      await page.addInitScript(() => {
        const get = HTMLCanvasElement.prototype.getContext
        HTMLCanvasElement.prototype.getContext = function (kind, options) {
          if (kind === 'webgl2') options = { ...options, preserveDrawingBuffer: true }
          return get.call(this, kind, options)
        }
      })
      await page.goto(url, { waitUntil: 'domcontentloaded' })
      await page.waitForFunction(
        () =>
          !document.documentElement.classList.contains('loading') &&
          document.querySelector('.load-value')?.textContent === '100%',
      )
      await page.evaluate(() => document.fonts.ready)
      const poster = page.locator('.hero-print')
      await poster.evaluate((img) => img.decode())
      const reference = await poster.evaluateHandle(measure)
      const print = await reference.evaluate(({ mask, ...summary }) => summary)
      assert.equal(started, false, 'Descarga 3D sin interacción')
      await page.mouse.move(width * 0.55, height * 0.61)
      gate.resolve()
      const canvas = page.locator('.is-live .model canvas')
      await canvas.waitFor({ timeout: 15000 })
      await page.waitForFunction(
        () =>
          getComputedStyle(document.querySelector('.hero-print')).opacity === '0' &&
          getComputedStyle(document.querySelector('.model canvas')).opacity === '1',
      )
      const live = await canvas.evaluate(measure, reference)
      await reference.dispose()
      const diffs = ['x', 'y', 'w', 'h'].map((key) => Math.abs(print[key] - live[key]))
      const show = ({ x, y, w, h }) => [x, y, w, h].map(Math.round).join(' ')
      console.log(
        size,
        'centro y tamaño (px) · póster',
        show(print),
        '· WebGL',
        show(live),
        '· coincidencia',
        (100 * live.match).toFixed(1) + '%',
      )
      for (const [name, result] of Object.entries({ Póster: print, WebGL: live })) {
        for (const error of result.errors) failures.push(size + ' ' + name + ' · ' + error)
      }
      const [dx, dy, dw, dh] = diffs
      if (live.match < 0.9)
        failures.push(size + ' menos de un 90% de coincidencia entre las siluetas')
      if (
        dx > 2 + print.w * 0.025 ||
        dy > 2 + print.h * 0.025 ||
        dw > 2 + print.w * 0.045 ||
        dh > 2 + print.h * 0.045
      )
        failures.push(size + ' salto de posición o escala · ' + show(print) + ' → ' + show(live))
    } catch (error) {
      failures.push(size + ' ' + error.message)
    } finally {
      gate.resolve()
      if (failures.length !== prev) console.warn(failures.slice(prev).join('\n'))
      await page.close()
    }
  }
  assert.equal(failures.length, 0, failures.join('\n'))
} finally {
  await browser.close()
}
