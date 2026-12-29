import * as THREE from 'three'
import { SVGLoader } from 'three/addons/loaders/SVGLoader.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// El esmalte recibe una sombra suave bajo el relieve. El resto de la pieza
// comparte una textura fina de metal cepillado, calculada una sola vez.
function brushedMetal(svg, enamel) {
  const sheet = document.createElement('canvas')
  sheet.width = sheet.height = 768
  const ctx = sheet.getContext('2d')
  const pixels = ctx.createImageData(768, 768)
  let seed = 2371
  const random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
  for (let i = 0, line = 0; i < pixels.data.length; i += 4) {
    if (i % (768 * 4) === 0) line = random() * 13
    pixels.data[i] = pixels.data[i + 1] = pixels.data[i + 2] = 221 + line + random() * 20
    pixels.data[i + 3] = 255
  }
  ctx.translate(384, 384)
  ctx.scale(1.5, 1.5)
  ctx.putImageData(pixels, 0, 0)
  const fade = ctx.createRadialGradient(-25, -22, 14, 0, 0, enamel ? 98 : 217)
  fade.addColorStop(0, 'transparent')
  fade.addColorStop(enamel ? 0.74 : 0.4, 'rgba(37,12,5,.14)')
  fade.addColorStop(1, enamel ? 'rgba(3,20,20,.7)' : 'rgba(37,12,5,.05)')
  ctx.fillStyle = fade
  ctx.fillRect(-256, -256, 512, 512)
  if (enamel) {
    ctx.fillStyle = '#241508'
    ctx.shadowColor = '#291608'
    ctx.shadowBlur = 4
    ctx.shadowOffsetY = 3
    ctx.translate(-77.14, -45)
    ctx.scale(1.33, 1.33)
    ctx.fill(new Path2D(svg.getElementById('bull').getAttribute('d')), 'evenodd')
  } else {
    const edge = ctx.createRadialGradient(0, 0, 116, 0, 0, 141)
    edge.addColorStop(0, 'transparent')
    edge.addColorStop(0.2, 'rgba(37,12,5,.54)')
    edge.addColorStop(1, 'transparent')
    ctx.fillStyle = edge
    ctx.fillRect(-141, -141, 282, 282)
  }
  const texture = new THREE.CanvasTexture(sheet)
  texture.colorSpace = THREE.SRGBColorSpace
  return texture
}

// El impreso y la placa usan los mismos troqueles, incluido el cráneo de mark.svg.
// Al extruir, la cara que mira hacia la cámara queda en +Z y el eje Y se invierte.
function makeBadge(svg) {
  const loader = new SVGLoader()
  const die = (id, depth, bevel, scale = 1) => {
    const path = svg.getElementById(id).outerHTML
    const { paths } = loader.parse('<svg xmlns="http://www.w3.org/2000/svg">' + path + '</svg>')
    const shapes = paths.flatMap((p) => p.toShapes())
    return new THREE.ExtrudeGeometry(shapes, {
      depth,
      bevelEnabled: bevel > 0,
      bevelSize: bevel,
      bevelThickness: bevel,
      bevelSegments: 3,
      curveSegments: 6,
    }).scale(scale, scale, 1).rotateX(Math.PI).translate(0, 0, depth)
  }
  const alloy = (color, roughness, metalness = 0.88) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness })
  const brass = alloy(0xf3a63a, 0.28)
  const polish = alloy(0xffce69, 0.19)
  const shadow = alloy(0x853807, 0.48, 0.58)
  const amber = alloy(0xcf741c, 0.36)
  const enamel = alloy(0x075752, 0.47, 0.12)
  const inlay = alloy(0xffde81, 0.39, 0.69)
  const badge = new THREE.Group()
  const layers = new Map()
  const metal = brushedMetal(svg, false)
  brass.map = amber.map = inlay.map = metal
  enamel.map = brushedMetal(svg, true)
  const add = (mat, geo, z = 0) => {
    if (!layers.has(mat)) layers.set(mat, [])
    const surface = (geo.index ? geo.toNonIndexed() : geo).translate(0, 0, z)
    layers.get(mat).push(surface)
    // El cuerpo y los pomos ya atraviesan ambas caras de la placa.
    if (z > 0) layers.get(mat).push(surface.clone().rotateY(Math.PI))
  }
  const radial = (mat, geo, z, count = 6) => {
    for (let i = 0; i < count; i++) add(mat, geo.clone().rotateZ((i * 2 * Math.PI) / count), z)
  }
  const disc = (mat, radius, depth, z) =>
    add(mat, new THREE.CylinderGeometry(radius, radius, depth, 96).rotateX(Math.PI / 2), z)
  const rim = (mat, radius, thickness, z) =>
    add(mat, new THREE.TorusGeometry(radius, thickness, 10, 96), z)

  // Cuerpo de latón, seis pomos pulidos y filete hundido.
  add(brass, die('blank', 14, 4), -7)
  radial(polish, new THREE.SphereGeometry(20, 24, 16).translate(0, 213, 0), 0)
  add(shadow, die('blank', 1.7, 0.6, 0.967), 11)
  add(brass, die('blank', 2, 1.4, 0.927), 12.65)
  radial(amber, die('spire', 1.3, 0.9), 16)
  radial(polish, die('edge', 1.4, 0.5), 17)
  radial(enamel, die('lozenge', 1.15, 0.65), 18.75)

  // Canto estriado y dos alambres que enmarcan el esmalte.
  disc(shadow, 122, 6, 18)
  disc(brass, 118, 4, 22)
  rim(polish, 119, 3.7, 22)
  radial(amber, new THREE.BoxGeometry(5, 9, 1.8).translate(0, 109.5, 0), 24, 48)
  rim(polish, 101, 3.6, 25)
  disc(enamel, 99, 3, 25)
  rim(shadow, 96.8, 0.9, 26.35)
  add(inlay, die('brand', 1.8, 0.37), 26.5)
  const skull = die('bull', 4, 0.65, 1.33).translate(-77.14, 45, 0)
  add(amber, skull.clone().translate(0, -1.4, 0), 26.55)
  add(inlay, skull, 28.3)
  const spark = die('spark', 1.7, 0.4)
  for (const [x, y, size] of [
    [0, -75, 1.25],
    [-35, -66, 0.78],
    [35, -66, 0.78],
    [-61, -43, 0.55],
    [61, -43, 0.55],
  ]) {
    add(inlay, spark.clone().scale(size, size, 1).translate(x, y, 0), 26.5)
  }

  // Una llamada de dibujo por acabado. Al girar se lee también el reverso.
  for (const [material, parts] of layers) {
    const geometry = mergeGeometries(parts)
    const { position, normal, uv } = geometry.attributes
    const n = new THREE.Vector3()
    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i)
      const y = position.getY(i)
      const side = Math.sign(position.getZ(i))
      uv.setXY(i, 0.5 + (x * side) / 512, 0.5 + y / 512)
      // Curvatura propia de una chapa estampada, sin alterar la silueta.
      if (Math.abs(normal.getZ(i)) > 0.97) {
        n.fromBufferAttribute(normal, i)
        n.x += x / 540
        n.y += y / 600
        n.normalize()
        normal.setXYZ(i, n.x, n.y, n.z)
      }
    }
    badge.add(new THREE.Mesh(geometry, material))
  }
  return badge
}

export async function createStar(holder, signal) {
  if (signal.aborted) return
  const url = holder.querySelector('img')?.src || './art/estrella.svg'
  const response = await fetch(url, { signal })
  if (!response.ok) return
  const svg = new DOMParser().parseFromString(await response.text(), 'image/svg+xml')
  if (signal.aborted) return
  const canvas = document.createElement('canvas')
  canvas.setAttribute('aria-hidden', 'true')
  const context = canvas.getContext('webgl2', { alpha: true, antialias: true })
  if (!context) return
  const badge = makeBadge(svg)
  const renderer = new THREE.WebGLRenderer({ canvas, context, alpha: true, antialias: true })
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 0.97
  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(24, 1, 1, 2000)
  camera.position.z = 1210
  const room = new RoomEnvironment()
  const pmrem = new THREE.PMREMGenerator(renderer)
  const studio = pmrem.fromScene(room, 0.035)
  scene.environment = studio.texture
  room.dispose()
  pmrem.dispose()
  scene.environmentIntensity = 0.72
  scene.environmentRotation.y = -0.55
  scene.add(badge)
  for (const [color, intensity, x, y, z] of [
    [0xfff5dd, 2.2, -2, 4, 5],
    [0xffb355, 1.45, 4, -2, 2],
    [0xdbf5ff, 2.5, 3, 4, -4],
  ]) {
    const light = new THREE.DirectionalLight(color, intensity)
    light.position.set(x, y, z)
    scene.add(light)
  }

  // La vuelta, el golpe y la recuperación dependen sólo de la posición del scroll.
  let last = -1
  let disposed = false
  function draw(progress) {
    const p = THREE.MathUtils.clamp(progress, 0, 1)
    if (disposed || p === last) return
    last = p
    const turn = THREE.MathUtils.smootherstep(p, 0.02, 0.5)
    const spring = Math.sin(27 * p) * Math.exp(-7 * p)
    const windup = THREE.MathUtils.smoothstep(p, 0.64, 0.76) - THREE.MathUtils.smoothstep(p, 0.76, 0.8)
    const t = Math.max(0, p - 0.76)
    const bounce = Math.sin(t * 54) * Math.exp(-t * 17)
    const yaw = 2 * Math.PI * turn - 0.27 + 0.47 * p
    badge.rotation.set(
      0.12 * Math.cos(p * 8) + 0.18 * spring - 0.16 * bounce,
      yaw + 0.14 * spring - 0.29 * windup + 0.27 * bounce,
      -0.12 * Math.cos(p * 6) + 0.22 * spring + 0.12 * windup - 0.19 * bounce,
      'YXZ',
    )
    badge.position.y = 7 * spring + 8 * bounce - 7 * windup
    badge.scale.setScalar(0.968 + 0.086 * spring - 0.13 * windup + 0.12 * bounce)
    renderer.render(scene, camera)
  }
  function resize() {
    if (disposed) return
    const size = Math.min(1050, Math.ceil((holder.clientWidth || 450) * Math.min(2, devicePixelRatio)))
    if (canvas.width === size && canvas.height === size) return
    renderer.setSize(size, size, false)
    const previous = last
    last = -1
    draw(Math.max(0, previous))
  }
  const observer = new ResizeObserver(resize)
  const stop = () => {
    if (disposed) return
    disposed = true
    observer.disconnect()
    const maps = new Set(badge.children.map((mesh) => mesh.material.map))
    for (const map of maps) map?.dispose()
    for (const mesh of badge.children) {
      mesh.geometry.dispose()
      mesh.material.dispose()
    }
    studio.dispose()
    renderer.dispose()
    canvas.remove()
    holder.dataset.mode = 'print'
  }
  canvas.addEventListener('webglcontextlost', stop, { once: true, signal })
  signal.addEventListener('abort', stop, { once: true })
  resize()
  holder.append(canvas)
  holder.dataset.mode = '3d'
  observer.observe(holder)
  return draw
}
