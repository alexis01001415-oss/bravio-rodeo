import sharp from 'sharp'
// Ejecuta contra la exportación local de Next o pasa la URL de GitHub Pages como argumento.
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
function monitor(page) {
  page.setDefaultTimeout(20000)
  page.on('request', (request) => {
    if (/(?:gente|familia)\.(?:glb|webp)|mano\.glb/i.test(request.url()))
      errors.push(request.url())
  })
  page.on('pageerror', (err) => {
    console.error(err.message)
    errors.push(err.message)
  })
  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      console.error(msg.text().slice(0, 200))
      errors.push(msg.text())
    }
  })
  page.on('response', (r) => {
    if (r.status() >= 400) {
      console.error(r.status(), r.url())
      errors.push(r.url())
    }
  })
}
try {
  for (const [width, height] of [
    [1440, 900],
    [390, 844],
  ]) {
    const page = await browser.newPage({ viewport: { width, height }, acceptDownloads: true })
    monitor(page)
    const wait = (ms) => page.waitForTimeout(ms)
    const capture = async (name) => {
      assert(
        await page.evaluate(() => document.documentElement.scrollWidth === innerWidth),
        'Desbordamiento en ' + name,
      )
      await page.screenshot({ path: dir + '/' + name + '-' + width + '.jpg', quality: 87 })
    }
    const click = (selector) => page.locator(selector).click()
    const state = (fn) => page.waitForFunction(fn)
    const menu = async (link) => {
      await click('.menu-toggle')
      await click('#menu ' + link)
    }
    const jump = async (id, fraction = 0) => {
      await page.evaluate(
        ([id, p]) => {
          const el = document.querySelector(id)
          scrollTo(
            0,
            Math.round(
              el.getBoundingClientRect().top + scrollY + (el.offsetHeight - innerHeight) * p,
            ),
          )
        },
        [id, fraction],
      )
    }
    await page.goto(url, { waitUntil: 'domcontentloaded' })
    await page.waitForSelector('.bq-options', { state: 'attached' })
    await page.evaluate(() => document.fonts.ready)
    await state(() => document.documentElement.classList.contains('drawing'))
    await wait(775)
    assert.equal(await page.locator('.load-rail').count(), 0)
    await capture('entrada')
    await state(() => !document.documentElement.classList.contains('loading'))
    const poster = page.locator('.hero-print')
    await poster.evaluate((e) => e.decode())
    const print = await poster.boundingBox()
    await capture('cartel')
    assert.equal(
      await page.locator('#accion .cinema.prepared, #accion video[src]').count(),
      0,
      'El teléfono debe esperar hasta que se acerque a la vista',
    )
    // El cartel aparece antes de pedir el GLB. El primer movimiento inicia WebGL.
    await page.mouse.move(width * 0.54, height * 0.51)
    await page.waitForSelector('.is-live canvas')
    await wait(320)
    await capture('hero')
    await state(() => document.querySelector('.is-live .model canvas'))
    assert.equal(await page.locator('.duet,.high-five,#jinete').count(), 0)
    // El eje, a diferencia de la cabeza, no se balancea en reposo. Sus coordenadas
    // son relativas al cartel completo, que sobresale por los bordes del visor.
    const region = {
      left: Math.round(print.x + print.width * 0.54),
      top: Math.round(print.y + print.height * 0.652),
      width: Math.round(print.width * 0.05),
      height: Math.round(print.height * 0.019),
    }
    const crop = (key) =>
      sharp(dir + '/' + key + '-' + width + '.jpg')
        .extract(region)
        .resize(88, 60, { fit: 'fill' })
        .blur(1.25)
        .raw()
        .toBuffer()
    const [initial, active] = await Promise.all([crop('cartel'), crop('hero')])
    const difference =
      initial.reduce((sum, x, i) => sum + Math.abs(x - active[i]), 0) / initial.length
    console.log(width, 'variación media tras la presentación', difference.toFixed(2))
    assert(difference < 14, 'El encuadre saltó al mostrar el modelo')
    assert.equal(
      await page
        .locator(
          '.cover button,.cover a,.assembly button,#accion button,video[controls],.motion-toggle',
        )
        .count(),
      0,
    )
    assert.equal(await page.locator('audio,.music').count(), 0)
    assert(await page.locator('video').evaluate((el) => el.muted))
    assert.equal(await page.locator('.load-value').textContent(), '100%')
    await page.hover('.emblem')
    await state(
      () => parseFloat(getComputedStyle(document.querySelector('.flares')).opacity) > 0.75,
    )
    await capture('llamarada')
    await click('.menu-toggle')
    await state(() => document.querySelectorAll('#menu .lottie svg').length === 2)
    await wait(750)
    await capture('menu')
    await click('#menu .nav-kids')
    assert(await page.locator('#menu').isHidden())
    await wait(580)
    await capture('familias')
    assert.equal(await page.locator('#peques .moment').count(), 5)
    await page.waitForSelector('.safety-film canvas[data-frame]')
    for (const [frame, index] of [
      [3, 0],
      [13, 1],
      [24, 2],
      [35, 3],
      [46, 4],
      [13, 1],
      [49, 4],
    ]) {
      await jump('#peques', frame / 49)
      await page.waitForFunction(
        ([i, n]) =>
          +getComputedStyle(document.querySelectorAll('#peques .moment')[i]).opacity > 0.98 &&
          Number(document.querySelector('.safety-film canvas').dataset.frame) === n,
        [index, frame],
      )
      await capture('familia' + index + '-' + frame)
    }
    await click('.family-book .family-cta')
    await state(() => document.querySelector('#cotizar input[value=Infantil]').checked)
    await menu('.nav-bull')
    await page.waitForSelector('.model canvas')
    await wait(950)
    await capture('plano')
    console.log(width, 'portada, menú, llamas, familias y plano')
    for (const [i, text, name] of [
      [2, 'nervio', 'motor'],
      [3, 'parte del plan', 'cama'],
      [4, 'con estilo', 'toro'],
      [4.7, 'con ganas', 'montura'],
      [5.55, 'el ritmo', 'consola'],
      [6.24, 'todo volumen', 'audio'],
      [7.13, 'bravura', 'agarre'],
      [8.42, 'bravura', 'balanceo'],
      [10.42, 'el relajo', 'armado'],
    ]) {
      await jump('.experience', (i + 1) / 11.45)
      await page.waitForFunction(
        (t) =>
          [...document.querySelectorAll('.annotation')].some(
            (el) => el.textContent.includes(t) && Number(getComputedStyle(el).opacity) > 0.8,
          ),
        text,
      )
      await wait(850)
      await capture(name)
    }
    const canvas = page.locator('.model canvas')
    const before = await canvas.screenshot()
    const x = width * 0.63,
      y = height * 0.42
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.mouse.move(x - 101, y, { steps: 6 })
    await page.mouse.up()
    await wait(750)
    assert(!before.equals(await canvas.screenshot()), 'El arrastre debe girar el toro')
    await page.locator('.model').press('ArrowRight')
    await jump('#eventos', 0.53)
    await wait(440)
    assert(
      await page.evaluate(
        () => document.querySelector('.track').getBoundingClientRect().left < -100,
      ),
    )
    await state(() => document.querySelectorAll('.event-art svg').length >= 2)
    await capture('galeria')
    await jump('#eventos', 0.6)
    await page.waitForFunction(() => {
      const rect = document.querySelectorAll('.track .scene .photo')[2].getBoundingClientRect()
      return (
        rect.top > document.querySelector('#cabecera').getBoundingClientRect().bottom &&
        rect.bottom < innerHeight &&
        (innerWidth > 900 || Math.abs(rect.left + rect.width / 2 - innerWidth / 2) < 5)
      )
    })
    // Espera a que la tarjeta central entre en el área visible y termine el
    // desplazamiento horizontal. Sólo deben cambiar los trazos dentro del SVG.
    const art = page.locator('.team .inked .event-art svg')
    await art.waitFor({ state: 'visible' })
    const initialY = await page.evaluate(() => scrollY)
    const ink = () =>
      art.evaluate((el) =>
        Array.from(el.querySelectorAll('g[transform]'), (g) => g.getAttribute('transform')).join(),
      )
    const firstInk = await ink()
    await wait(290)
    assert(firstInk !== (await ink()), 'La ilustración se detuvo al soltar el scroll')
    // Comprobar también después de la primera vuelta de 118 fotogramas a 30 fps.
    await wait(4100)
    const secondInk = await ink()
    await wait(290)
    assert(secondInk !== (await ink()), 'La ilustración terminó sin volver a empezar')
    assert.equal(await page.evaluate(() => scrollY), initialY)
    await capture('cartel-evento')
    for (const position of [0.17, 0.37, 0.58, 0.8, 0.98]) {
      await jump('#eventos', position)
      await wait(410)
    }
    await state(() => document.querySelector('.friends .inked'))
    await jump('#eventos', 0)
    await state(() => document.querySelector('.family .inked'))
    await state(() => document.querySelectorAll('.scene .inked .event-art svg').length === 5)
    await menu('.nav-film')
    await state(() => document.querySelector('video').readyState >= 2)
    assert.equal(await page.locator('#accion .cinema.prepared').count(), 1)
    assert.equal(await page.locator('video').evaluate((v) => v.videoWidth), 1920)
    for (const n of [
      0, 0.064, 0.121, 0.152, 0.229, 0.29, 0.36, 0.48, 0.62, 0.794, 0.96, 0.64, 0.23,
    ]) {
      await jump('#accion', n)
      await wait(335)
      await page.waitForFunction((p) => {
        const v = document.querySelector('video')
        return (
          v.paused &&
          !v.seeking &&
          Math.abs(v.currentTime / v.duration - Math.max(0, (p - 0.463) / 0.521)) < 0.025
        )
      }, n)
      if (n === 0.121)
        assert(await page.locator('.scanner').evaluate((el) => +el.style.opacity > 0.9))
      if (n === 0.152)
        assert(
          await page.locator('.scanner svg:nth-child(2)').evaluate((el) => +el.style.opacity > 0.9),
        )
      if (n === 0.229)
        assert(
          await page.locator('.camera-app').evaluate(
            (el) => new DOMMatrixReadOnly(getComputedStyle(el).transform).a < 0.9,
          ),
          'Falta la animación al abrir la cámara',
        )
      if (n === 0.229 || n === 0.23)
        assert(await page.locator('.phone-home').evaluate((el) => +el.style.opacity > 0.95))
      if (n === 0.29) assert(await page.locator('.mobile-ui').isHidden())
      if (n === 0.48)
        assert(await page.locator('.recording').evaluate((el) => +el.style.opacity > 0.9))
      await capture('video' + n)
    }
    assert.equal(await page.locator('#accion .finger, #accion canvas').count(), 0)
    console.log(width, 'montaje, giro, galería y vídeo en ambos sentidos')
    await jump('#pista', 0.48)
    await wait(1050)
    await capture('lottie')
    await page.locator('.illustrations article:last-child').scrollIntoViewIfNeeded()
    await state(() => document.querySelectorAll('.illustrations .lottie svg').length === 3)
    assert.equal(await page.locator('#espacio, .load-rail, #peques button').count(), 0)
    await click('#cabecera .compact')
    await wait(1200)
    await capture('cotizar')
    for (const selector of [
      '[name=evento][value=Infantil]',
      '[name=horas][value="5"]',
      '[name=luces]',
      '[name=concurso]',
    ])
      await click(selector)
    assert.match(await page.locator('#cotizar output').textContent(), /8,000/)
    await click('.bq-view')
    await page.waitForSelector('[data-download][href]')
    const pending = page.waitForEvent('download')
    await click('[data-download]')
    const pdf = await pending
    const file = dir + '/' + width + '.pdf'
    await pdf.saveAs(file)
    assert.equal((await readFile(file)).subarray(0, 4).toString(), '%PDF')
    await click('.bq-bar button')
    await click('.bq-contact')
    await wait(480)
    assert.match(await page.locator('.plan').textContent(), /8,000/)
    await capture('contacto')
    for (const [name, text] of Object.entries({
      nombre: 'Prueba',
      correo: 'prueba@example.com',
      fecha: '2099-08-28',
      zona: 'Coyoacán',
      mensaje: 'Evento de día',
    }))
      await page.fill('#consulta [name=' + name + ']', text)
    await click('#consulta button')
    const draft = await page.locator('#borrador textarea').inputValue()
    for (const term of [
      'Prueba',
      'Coyoacán',
      '8,000',
      'infantil',
      '5 horas',
      'luces de pista',
      'animador para concurso',
      'Evento de día',
    ])
      assert(draft.includes(term), term)
    assert.equal(
      new URL(await page.locator('#borrador .mail').getAttribute('href')).searchParams.get('body'),
      draft,
    )
    await click('#borrador .dialog-close')
    await menu('.nav-faq')
    await wait(900)
    await click('.answers details:first-child summary')
    await page.waitForSelector('.answers details:first-child[open]')
    await jump('#eventos', 0.88)
    await wait(350)
    await page.evaluate(() => (location.hash = 'menores'))
    await page.waitForSelector('#menores[open]')
    await wait(750)
    await capture('preguntas')
    await jump('#cierre', 0.62)
    await wait(440)
    await capture('cierre')
    assert.equal(
      await page.locator('.form-wrap').evaluate((e) => getComputedStyle(e).position),
      'sticky',
    )
    await jump('#pie', 1)
    await wait(520)
    await capture('pie')
    await click('.redes button[aria-label=TikTok]')
    await state(() => document.querySelector('dialog.feed video')?.readyState >= 2)
    await page.keyboard.press('Escape')
    await page.waitForSelector('dialog.feed', { state: 'hidden' })
    await click('#pie a[href="#lugar"]')
    await page.waitForSelector('#lugar[open]')
    await wait(750)
    assert(
      await page.evaluate(() => {
        const title = document.querySelector('#lugar summary').getBoundingClientRect()
        return (
          title.top > document.querySelector('#cabecera').getBoundingClientRect().bottom &&
          title.bottom < innerHeight
        )
      }),
      'La cabecera tapa la pregunta sobre el espacio',
    )
    await jump('#pie', 1)
    await click('.final-mark')
    await state(() => scrollY < 3)
    await page.close()
    console.log(width, 'Lottie, PDF, contacto, preguntas y pie')
  }
  const page = await browser.newPage({
    reducedMotion: 'reduce',
    viewport: { width: 375, height: 812 },
  })
  monitor(page)
  await page.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (kind, ...args) {
      return kind === 'webgl2' ? null : get.call(this, kind, ...args)
    }
  })
  await page.goto(url)
  await page.waitForSelector('.flat .kit-view')
  assert(
    await page
      .locator('.hero-print')
      .evaluate(
        (el) =>
          el.getBoundingClientRect().top < innerHeight / 2 &&
          el.checkVisibility({ opacityProperty: true }),
      ),
  )
  await page.screenshot({ path: dir + '/cartel-reducido.jpg' })
  const darkness = await sharp(dir + '/cartel-reducido.jpg')
    .extract({ left: 85, top: 438, width: 205, height: 121 })
    .greyscale()
    .raw()
    .toBuffer()
  assert(
    darkness.some((v) => v < 75) && darkness.some((v) => v > 180),
    'Falta el toro en movimiento reducido',
  )
  await page.goto(url + '#toro')
  await page.waitForSelector('.flat .kit-view')
  assert(await page.locator('.drag-note').isHidden())
  assert.equal(await page.locator('.assembly-notes h3').count(), 7)
  await page.screenshot({ path: dir + '/reducido.jpg' })
  await page.goto(new URL('preguntas.html#menores', url).href)
  await page.waitForSelector('#menores[open]')
  assert(new URL(page.url()).pathname.endsWith('/'))
  console.log('OK movimiento reducido, sin WebGL y enlace antiguo')
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
