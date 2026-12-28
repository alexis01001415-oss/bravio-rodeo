import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'

const clamp = THREE.MathUtils.clamp
const smooth = (n) => THREE.MathUtils.smoothstep(n, 0, 1)
function curve(keys, t) {
  const i = Math.floor(t)
  return THREE.MathUtils.lerp(keys[i], keys[Math.min(i + 1, keys.length - 1)], smooth(t - i))
}
function grounding() {
  const map = document.createElement('canvas')
  map.width = map.height = 256
  const ctx = map.getContext('2d')
  const shade = ctx.createRadialGradient(128, 128, 2, 128, 128, 128)
  shade.addColorStop(0, '#020811')
  shade.addColorStop(0.71, '#020811db')
  shade.addColorStop(0.82, '#0208118a')
  shade.addColorStop(1, '#02081100')
  ctx.fillStyle = shade
  ctx.fillRect(0, 0, 256, 256)
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(6.25, 6.25),
    new THREE.MeshBasicMaterial({
      map: new THREE.CanvasTexture(map),
      transparent: true,
      depthWrite: false,
    }),
  )
  mesh.rotation.x = -Math.PI / 2
  return mesh
}

export async function createModel(holder, reduce) {
  const { scene: kit } = await new GLTFLoader().loadAsync('./3d/bravio.glb')
  const renderer = new THREE.WebGLRenderer({
    alpha: true,
    antialias: true,
    powerPreference: 'high-performance',
  })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.7))
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.07
  const scene = new THREE.Scene()
  const cam = new THREE.OrthographicCamera(-3, 3, 2, -2, 0.1, 70)
  const environment = new RoomEnvironment()
  const pmrem = new THREE.PMREMGenerator(renderer)
  scene.environment = pmrem.fromScene(environment, 0.05).texture
  environment.dispose()
  pmrem.dispose()
  scene.environmentIntensity = 0.83
  const key = new THREE.DirectionalLight(0xfff0df, 2.25)
  key.position.set(-4, 6, 4)
  const fill = new THREE.DirectionalLight(0xffd2a6, 3)
  fill.position.set(3, 3, -6)
  const shade = grounding()
  scene.add(key, fill, new THREE.HemisphereLight(0xfff6ec, 0x7e8fb2, 0.65), kit, shade)

  // La copia de líneas queda fija mientras cada pieza sólida viaja a su posición.
  const order = ['Motor', 'Inflable', 'Toro', 'Montura', 'Control', 'BocinaL', 'BocinaR']
  const pieces = order.map((name) => {
    const group = kit.getObjectByName(name)
    const wire = new THREE.Group()
    wire.position.copy(group.position)
    const lineMat = new THREE.MeshBasicMaterial({
      color: 0x95daff,
      wireframe: true,
      transparent: true,
      depthWrite: false,
      toneMapped: false,
    })
    const faceMat = new THREE.MeshBasicMaterial({
      color: 0x256099,
      polygonOffset: true,
      polygonOffsetFactor: 2,
      polygonOffsetUnits: 1,
      transparent: true,
      opacity: 0.24,
      toneMapped: false,
    })
    group.traverse((part) => {
      if (!part.isMesh) return
      const shell = new THREE.Mesh(part.geometry, faceMat)
      shell.add(new THREE.Mesh(part.geometry, lineMat))
      shell.renderOrder = 1
      shell.children[0].renderOrder = 2
      wire.add(shell)
    })
    kit.add(wire)
    return { group, wire, lineMat, faceMat, base: group.position.clone() }
  })
  const canvas = renderer.domElement
  holder.querySelector('.model-status').remove()
  holder.prepend(canvas)
  let visible = false,
    raf = 0,
    desired = 0,
    p = 0,
    zoom = 1,
    turn = 0,
    tilt = 0,
    pointer = null,
    width = 1,
    height = 1
  const draw = () => {
    raf = 0
    if (!visible || width < 2 || height < 2) return
    p = reduce || Math.abs(desired - p) < 0.002 ? desired : p + (desired - p) * 0.18
    // Cada lista contiene seis encuadres, desde el plano azul hasta el montaje final.
    // La interpolación suaviza las transiciones, incluso al retroceder.
    const a = curve([-0.57, -0.94, -0.38, -0.83, -0.42, -0.55], p) + turn
    const b = clamp(curve([0.4, 0.26, 0.72, 0.17, 0.26, 0.38], p) + tilt, 0.025, 1.45)
    const y = curve([0.89, 0.66, 0.56, 1.29, 1.45, 0.89], p)
    const span = curve([6.35, 3.9, 6.05, 3.62, 3.25, 6.45], p)
    const vspan = curve([4.15, 2.55, 4.82, 2.42, 2.05, 4.15], p)
    const aspect = width / height
    const extent = Math.max(span, vspan * aspect) / zoom
    canvas.classList.toggle('close-up', extent < 5.85 || zoom > 1 || tilt > 0.12)
    cam.left = -extent / 2
    cam.right = extent / 2
    cam.top = extent / 2 / aspect
    cam.bottom = -cam.top
    cam.position.set(
      Math.sin(a) * Math.cos(b) * 13,
      y + Math.sin(b) * 13,
      Math.cos(a) * Math.cos(b) * 13,
    )
    cam.lookAt(0, y, 0)
    cam.updateProjectionMatrix()
    pieces.forEach(({ group, wire, lineMat, faceMat, base }, i) => {
      // La consola y las dos bocinas se colocan juntas en el último paso.
      const t = smooth((p - Math.min(i, 4) - 0.05) / 0.9)
      group.visible = t > 0.002
      group.position.copy(base)
      group.scale.setScalar(1)
      if (i === 1) group.scale.set(0.52 + 0.48 * t, t, 0.52 + 0.48 * t)
      else if (i > 3) {
        group.position.y += (1 - t) * 1.7
        group.scale.setScalar(t)
      } else {
        group.position.y += (1 - t) * (i === 0 ? -0.68 : 1.9)
        if (i === 0) group.scale.setScalar(t)
        else group.rotation.z = (1 - t) * -0.28 + smooth(p - 4) * 0.15
      }
      wire.visible = t < 0.99
      const ink = (1 - t) * (1 - 0.68 * smooth(p))
      lineMat.opacity = (i === 1 ? 0.19 : 0.27) * ink
      faceMat.opacity = 0.69 * ink
    })
    shade.material.opacity = 0.74 * smooth(p - 1)
    renderer.render(scene, cam)
    if (desired !== p) request()
  }
  function request() {
    if (visible && !raf) raf = requestAnimationFrame(draw)
  }
  new ResizeObserver(() => {
    width = holder.clientWidth
    height = holder.clientHeight
    if (width && height) renderer.setSize(width, height, false)
    request()
  }).observe(holder)
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    request()
  }).observe(holder)
  canvas.addEventListener('pointerdown', (e) => {
    pointer = [e.clientX, e.clientY]
    canvas.setPointerCapture(e.pointerId)
  })
  canvas.addEventListener('pointermove', (e) => {
    if (!pointer || !canvas.hasPointerCapture(e.pointerId)) return
    turn -= (e.clientX - pointer[0]) * 0.009
    tilt = clamp(tilt + (e.clientY - pointer[1]) * 0.006, -0.32, 0.82)
    pointer = [e.clientX, e.clientY]
    request()
  })
  canvas.addEventListener('lostpointercapture', () => (pointer = null))
  holder.addEventListener('keydown', (e) => {
    if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return
    e.preventDefault()
    turn += e.key === 'ArrowLeft' ? 0.18 : -0.18
    request()
  })
  const [reset, plus, minus] = holder.querySelectorAll('.model-tools button')
  function zoomBy(value) {
    zoom = clamp(zoom * value, 0.55, 2.65)
    request()
  }
  reset.onclick = () => {
    zoom = 1
    tilt = turn = 0
    request()
  }
  plus.onclick = () => zoomBy(1.22)
  minus.onclick = () => zoomBy(1 / 1.22)
  return (progress) => {
    desired = progress
    request()
  }
}
