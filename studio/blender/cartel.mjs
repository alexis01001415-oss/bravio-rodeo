import { chromium } from 'playwright'

import sharp from 'sharp'
let b = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
try {
  let p = await b.newPage({ viewport: { width: 1700, height: 1530 } })
  await p.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (kind, ...args) {
      return kind === 'webgl2'
        ? get.call(this, kind, { ...args[0], preserveDrawingBuffer: true })
        : get.call(this, kind, ...args)
    }
  })
  p.on('pageerror', (e) => console.error(e.stack?.slice(0, 600)))
  p.on('console', (m) => console.log(m.type(), m.text().slice(0, 200)))
  await p.goto('http://127.0.0.1:4173/')
  await p.waitForTimeout(1200)
  await p.keyboard.press('Shift')
  await p.waitForFunction(
    () => document.querySelector('.is-live') && document.querySelector('.model canvas'),
  )
  await p.waitForTimeout(300)
  const src = await p.evaluate(() => document.querySelector('.model canvas').toDataURL('image/png'))
  const render = Buffer.from(src.split(',')[1], 'base64')
  await sharp(render)
    .webp({ quality: 87, alphaQuality: 90, effort: 6 })
    .toFile('public/3d/portada.webp')
  await sharp(render)
    .resize(960)
    .webp({ quality: 80, alphaQuality: 84, effort: 6 })
    .toFile('public/3d/portada-m.webp')
  await sharp('public/3d/bravio.webp')
    .resize(110)
    .webp({ quality: 72 })
    .toFile('public/3d/mini.webp')
} finally {
  await b.close()
}
