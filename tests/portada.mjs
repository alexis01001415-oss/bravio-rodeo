// node tests/portada.mjs http://127.0.0.1:4173/
import assert from 'node:assert/strict'
import { chromium } from 'playwright'

const url = process.argv[2] || 'http://127.0.0.1:4173/'
const sizes = [
  [320, 568],
  [390, 844],
  [412, 823],
  [844, 390],
  [768, 1024],
  [1024, 768],
  [1366, 768],
  [1440, 900],
]

// El póster y el lienzo tienen márgenes transparentes distintos. Medimos en píxeles CSS
// el borde opaco de la base, sin contar la sombra difusa ni depender del tamaño del archivo.
function measure(source) {
  if (!source.checkVisibility({ opacityProperty: true, visibilityProperty: true }))
    throw new Error('La portada está oculta en ' + source.tagName)
  const rect = source.getBoundingClientRect()
  const strip = document.createElement('canvas')
  // El navegador ajusta naturalWidth según la densidad declarada por srcset.
  // Dibuja la imagen completa a escala fija antes de leer su eje central.
  strip.width = 801
  strip.height = 1000
  const ctx = strip.getContext('2d')
  ctx.drawImage(source, 0, 0, strip.width, strip.height)
  const pixels = ctx.getImageData(400, 0, 1, strip.height).data
  let y = strip.height
  while (y && pixels[4 * y - 1] < 250) y--
  if (!y) throw new Error('No se detectó el toro en la columna central')
  const base = rect.top + (rect.height * y) / strip.height
  const text = document.querySelector('.punchline').getBoundingClientRect()
  return { base, gap: text.top - base }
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
    try {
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
      assert.equal(
        await page.locator('.stage.is-live').count(),
        0,
        'El 3D se inició sin interacción',
      )
      const print = await poster.evaluate(measure)
      await page.keyboard.press('Shift')
      const canvas = page.locator('.is-live .model canvas')
      await canvas.waitFor()
      await page.waitForFunction(
        () => getComputedStyle(document.querySelector('.hero-print')).opacity === '0',
      )
      const live = await canvas.evaluate(measure)
      console.log(size, 'espacio antes del texto en px', {
        cartel: print.gap.toFixed(1),
        modelo: live.gap.toFixed(1),
      })
      for (const [name, { base, gap }] of Object.entries({ Cartel: print, Modelo: live })) {
        if (base < height / 2 || gap < 4)
          failures.push(
            `${size} ${name} · base a ${base.toFixed(1)} px, espacio ${gap.toFixed(1)} px`,
          )
      }
      for (const selector of ['.punchline', '.service', '.location']) {
        const readable = await page.locator(selector).evaluate((node) => {
          const box = node.getBoundingClientRect()
          return (
            node.checkVisibility({ opacityProperty: true, visibilityProperty: true }) &&
            parseFloat(getComputedStyle(node).fontSize) >= 14 &&
            node.scrollWidth <= node.clientWidth + 1 &&
            box.left >= 0 &&
            box.right <= innerWidth &&
            box.top >= 0 &&
            box.bottom <= innerHeight
          )
        })
        if (!readable) failures.push(size + ' ' + selector + ' oculto, recortado o menor a 14 px')
      }
    } catch (error) {
      failures.push(size + ' ' + error.message)
    } finally {
      await page.close()
    }
  }
  assert.equal(failures.length, 0, failures.join('\n'))
} finally {
  await browser.close()
}
