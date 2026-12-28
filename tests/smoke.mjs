// Prueba la vista previa de Vite o pasa la URL de GitHub Pages como argumento.
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { mkdir, readFile } from 'node:fs/promises'
const url = process.argv[2] || 'http://127.0.0.1:4173/'
const dir = 'tmp/qa'
await mkdir(dir, { recursive: true })
const browser = await chromium.launch({
  channel: process.env.BROWSER_CHANNEL || 'chrome',
  args: ['--enable-unsafe-swiftshader'],
})
const errors = []
try {
  for (const [width, height] of [
    [1440, 900],
    [390, 844],
  ]) {
    const page = await browser.newPage({ viewport: { width, height }, acceptDownloads: true })
    const capture = async (name) =>
      page.screenshot({ path: dir + '/' + name + '-' + width + '.jpg', quality: 88 })
    const click = (selector) => page.locator(selector).click({ timeout: 12000 })
    const state = (fn) => page.waitForFunction(fn, undefined, { timeout: 14000 })
    page.on('pageerror', (err) => {
      console.error(err.message)
      errors.push(err.message)
    })
    page.on('response', (r) => {
      if (r.status() >= 400) {
        console.error(r.status(), r.url())
        errors.push(r.url())
      }
    })
    await page.goto(url, { waitUntil: 'domcontentloaded' })
    await page.waitForSelector('.challenge')
    await page.waitForTimeout(1450)
    await capture('hero')
    assert(await page.evaluate(() => document.documentElement.scrollWidth === innerWidth))
    await click('.music')
    await state(() => document.querySelector('.music').getAttribute('aria-pressed') === 'true')
    await click('.music')
    await click('.challenge')
    await click('.game-start')
    await page.waitForTimeout(560)
    await click('.game-start')
    assert((await page.locator('.counter').textContent()) !== '0.00')
    await capture('reto')
    await click('.game-close')
    if (width < 740) await click('.menu-toggle')
    await click('#menu a[href="#toro"]')
    await page.waitForSelector('.model canvas')
    await page.waitForTimeout(900)
    await capture('plano')
    await click('.steps button:nth-child(5)')
    await state(() => document.querySelector('.step-meta').textContent.startsWith('05'))
    await page.waitForTimeout(1400)
    await capture('montura')
    await click('.model-tools button:nth-of-type(2)')
    await page.locator('.model').press('ArrowRight')
    await click('.model-tools button:first-of-type')
    await click('.assembly-nav>button:last-child')
    await state(() => document.querySelector('.step-meta').textContent.startsWith('06'))
    await page.waitForTimeout(1300)
    await capture('3d')
    await page.evaluate(() => scrollTo(0, 0))
    await click('.watch')
    await state(() => {
      const v = document.querySelector('video')
      return !v.paused && v.currentTime > 0.25
    })
    await click('.play-video')
    await page.waitForTimeout(200)
    await capture('video')
    for (const n of [0.6, 0.28]) {
      await page.evaluate((p) => {
        const el = document.querySelector('#accion')
        scrollTo(0, el.offsetTop + (el.offsetHeight - innerHeight) * p)
      }, n)
      await page.waitForFunction(
        (p) => {
          const v = document.querySelector('video')
          return v.paused && !v.seeking && Math.abs(v.currentTime / v.duration - p) < 0.03
        },
        n,
        { timeout: 12000 },
      )
      await capture('scroll' + n)
    }
    await click('.movie-nav a')
    await state(() => document.querySelectorAll('.lottie svg').length === 3)
    await page.waitForTimeout(750)
    await capture('lottie')
    await click('.motion-toggle')
    assert.equal(await page.locator('.motion-toggle').getAttribute('aria-pressed'), 'true')
    await click('.motion-toggle')
    await click('[name=evento][value=Infantil]')
    await click('[name=horas][value="5"]')
    await click('[name=luces]')
    await click('[name=concurso]')
    assert.match(await page.locator('.bq-total output').textContent(), /8,000/)
    await click('.bq-view')
    await page.waitForSelector('[data-download][href]')
    const pending = page.waitForEvent('download')
    await click('[data-download]')
    const pdf = await pending
    await pdf.saveAs(dir + '/' + width + '.pdf')
    assert.equal((await readFile(dir + '/' + width + '.pdf')).subarray(0, 4).toString(), '%PDF')
    await click('.bq-bar button')
    await click('.events .inline-link')
    await page.waitForSelector('#menores[open]')
    await click('.answers .ticket')
    await page.waitForSelector('#cotizar form')
    await page.waitForTimeout(500)
    await capture('cotizar')
    assert(
      await page.evaluate(
        () => Math.abs(document.querySelector('#cotizar').getBoundingClientRect().top) < 5,
      ),
    )
    await page.close()
    console.log('OK', width)
  }
  const page = await browser.newPage({
    reducedMotion: 'reduce',
    viewport: { width: 375, height: 812 },
  })
  await page.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (kind, ...args) {
      return kind === 'webgl2' ? null : get.call(this, kind, ...args)
    }
  })
  await page.goto(url + '#toro')
  await page.waitForSelector('.no-webgl img')
  await page.locator('.steps button:last-child').click()
  assert.match(await page.locator('.step-meta').textContent(), /^06/)
  await page.screenshot({ path: dir + '/reducido.jpg' })
  console.log('OK movimiento reducido y sin WebGL')
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
