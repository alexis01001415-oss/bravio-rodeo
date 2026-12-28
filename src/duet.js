import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { bindActor } from './model'

export async function createFamily(holder, signal) {
  const { scene: duo } = await new GLTFLoader().loadAsync('./3d/familia.glb?v=6')
  if (signal.aborted) return
  const canvas = document.createElement('canvas')
  const context = canvas.getContext('webgl2', { antialias: true, alpha: true })
  if (!context) return
  const renderer = new THREE.WebGLRenderer({ canvas, context, antialias: true, alpha: true })
  renderer.setPixelRatio(Math.min(1.75, devicePixelRatio))
  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.15
  const scene = new THREE.Scene(),
    camera = new THREE.PerspectiveCamera(29, 1, 0.05, 20)
  const actors = duo.children.map((item) => bindActor(item))
  const key = new THREE.DirectionalLight(0xffead7, 2.52)
  key.position.set(3, 6, 4)
  const rim = new THREE.DirectionalLight(0xffdb8c, 3.7)
  rim.position.set(-2, 3, -4)
  const front = new THREE.DirectionalLight(0xfff7ef, 1.08)
  front.position.set(-4, 1, 3)
  scene.add(duo, key, rim, front, new THREE.HemisphereLight(0xddeaff, 0xffcca0, 1.67))
  const paint = document.createElement('canvas')
  paint.width = paint.height = 128
  const ctx = paint.getContext('2d'),
    g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
  g.addColorStop(0, '#300c05bf')
  g.addColorStop(0.6, '#401b0840')
  g.addColorStop(1, '#38140300')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 128, 128)
  const map = new THREE.CanvasTexture(paint)
  for (const a of actors) {
    const plane = new THREE.Mesh(
      new THREE.PlaneGeometry(1.16, 0.91),
      new THREE.MeshBasicMaterial({ transparent: true, map, depthWrite: false, toneMapped: false }),
    )
    plane.position.copy(a.home)
    plane.position.y = -0.004
    plane.rotation.x = -Math.PI / 2
    scene.add(plane)
  }
  holder.append(canvas)
  let progress = 0,
    frame = 0,
    visible = false
  const smooth = (a, b) => THREE.MathUtils.smoothstep(progress, a, b)
  function render() {
    frame = 0
    if (!visible || signal.aborted) return
    const t = progress
    const phase =
      0.11 +
      0.24 * smooth(0.02, 0.27) -
      0.19 * smooth(0.3, 0.49) +
      0.84 * smooth(0.53, 0.788) -
      0.14 * smooth(0.89, 0.99)
    actors.forEach((a) => a.pose(phase))
    const yaw = -0.46 + 0.77 * smooth(0, 0.53) - 0.31 * smooth(0.54, 0.8)
    const distance =
      3.98 - 0.24 * smooth(0.08, 0.43) + 0.34 * smooth(0.5, 0.8) - 0.17 * smooth(0.8, 1)
    camera.position.set(
      Math.sin(yaw) * distance,
      1.28 - 0.32 * smooth(0.08, 0.5) + 0.2 * smooth(0.5, 0.8),
      Math.cos(yaw) * distance,
    )
    camera.lookAt(-0.06 + 0.06 * smooth(0.15, 0.6), 0.86, 0)
    renderer.render(scene, camera)
    holder.dataset.mode = '3d'
  }
  const update = (p) => {
    progress = p
    if (visible && !frame) frame = requestAnimationFrame(render)
  }
  const resize = new ResizeObserver(() => {
    const width = holder.clientWidth,
      height = holder.clientHeight
    if (!width || !height) return
    camera.aspect = width / height
    camera.updateProjectionMatrix()
    renderer.setSize(width, height, false)
    update(progress)
  })
  resize.observe(holder)
  const watch = new IntersectionObserver(
    ([entry]) => {
      visible = entry.isIntersecting
      update(progress)
    },
    { rootMargin: '280px' },
  )
  watch.observe(holder)
  signal.addEventListener(
    'abort',
    () => {
      resize.disconnect()
      watch.disconnect()
      cancelAnimationFrame(frame)
      scene.traverse((o) => {
        if (o.isMesh) {
          o.geometry.dispose()
          o.material.map?.dispose()
          o.material.dispose()
        }
      })
      renderer.dispose()
      canvas.remove()
    },
    { once: true },
  )
  return update
}
