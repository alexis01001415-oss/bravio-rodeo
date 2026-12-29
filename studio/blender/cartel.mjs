// node studio/blender/cartel.mjs. Se utiliza el mismo modelo y el mismo
// iluminado que en el sitio, con la cámara centrada y sin el polvo en suspensión.
import { chromium } from 'playwright'
import { readFile } from 'node:fs/promises'
import sharp from 'sharp'

const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
try {
  const page = await browser.newPage({ viewport: { width: 1800, height: 2000 } })
  page.on('console', (msg) => {
    if (msg.type() === 'log') console.log(msg.text())
  })
  page.on('pageerror', (err) => console.error(err))
  const imports = {
    three: '/node_modules/three/build/three.module.js',
    'three/addons/': '/node_modules/three/examples/jsm/',
  }
  const html = `<!DOCTYPE html><style>body{margin:0}</style>
    <script type="importmap">${JSON.stringify({ imports })}</script>
    <div class="valley"></div><main style="width:100vw;height:100vh"></main>
    <script type="module">
    import {createModel} from './src/model.js'
    const holder = document.querySelector('main'), controller = new AbortController()
    await createModel(holder, controller.signal, () => {
      window.proof = holder.firstElementChild.toDataURL()
      controller.abort()
    })
    </script>`
  await page.route('http://cartel.test/**', async (route) => {
    let name = new URL(route.request().url()).pathname.slice(1)
    if (!name) return route.fulfill({ body: html, contentType: 'text/html' })
    if (name === '3d/bravio.glb') return route.fulfill({ path: 'public/3d/bravio.glb' })
    if (!name.startsWith('node_modules/three/') && !name.startsWith('src/')) return route.abort()
    if (name === 'src/pupilas.json')
      return route.fulfill({ path: name, contentType: 'application/json' })
    if (!name.endsWith('.js') && !name.endsWith('.mjs')) name += '.js'
    let body = await readFile(name, 'utf8')
    if (name === 'src/model.js')
      body = body
        .replace('drive(action, clock, angles)', 'drive(0, 0, angles)')
        .replace('scene.add(dust.points)', '')
        .replace(
          'renderer.render(scene, cam)',
          "renderer.render(scene, cam); parts[2].part.traverse(node=>{if(node.isSprite){const v=node.getWorldPosition(new THREE.Vector3()).project(cam);console.log('pupila', (1+v.x)*50,(1-v.y)*50)}})",
        )
        .replace(
          'cam.setViewOffset(w, h, -w * centerX, -h * centerY, w, h)',
          `
        cam.zoom = .5
        cam.setViewOffset(w,h,0,0,w,h)`,
        )
    return route.fulfill({ body, contentType: 'text/javascript' })
  })
  await page.goto('http://cartel.test/')
  await page.waitForFunction(() => window.proof)
  const bytes = Buffer.from((await page.evaluate(() => window.proof)).split(',')[1], 'base64')
  for (const [name, w] of [
    ['portada', 1800],
    ['portada-m', 900],
  ]) {
    await sharp(bytes)
      .resize(w)
      .webp({ quality: w > 1000 ? 84 : 78, alphaQuality: 89, effort: 6 })
      .toFile('public/3d/' + name + '.webp')
  }
} finally {
  await browser.close()
}
