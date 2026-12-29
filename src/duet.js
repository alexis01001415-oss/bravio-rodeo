import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

export function bindFamily(duo, clips) {
  const clip = THREE.AnimationClip.findByName(clips, 'Fiesta')
  const mixer = new THREE.AnimationMixer(duo)
  const action = mixer.clipAction(clip).play()
  action.paused = true
  return {
    pose(t) {
      // Un solo tiempo absoluto para los dos esqueletos, también al rebobinar.
      // El choque de palmas de los cuadros 56–57 coincide con el confeti.
      action.time = THREE.MathUtils.clamp(t, 0, 1) * clip.duration
      mixer.update(0)
    },
    dispose() {
      mixer.stopAllAction()
      mixer.uncacheRoot(duo)
    },
  }
}

export async function createFamily(holder, signal) {
  const { scene: duo, animations } = await new GLTFLoader().loadAsync('./3d/familia.glb?v=9')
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
  const celebration = bindFamily(duo, animations)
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
  for (const actor of duo.children) {
    const plane = new THREE.Mesh(
      new THREE.PlaneGeometry(1.16, 0.91),
      new THREE.MeshBasicMaterial({ transparent: true, map, depthWrite: false, toneMapped: false }),
    )
    plane.position.copy(actor.position)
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
    celebration.pose(progress)
    // Nos agachamos a la altura del niño y cambiamos de lado antes de las
    // palmas. La lente usa el círculo impreso como borde del primer plano.
    const close = smooth(0.17, 0.43) - smooth(0.5, 0.71)
    const iris = smooth(0.1, 0.21) - smooth(0.68, 0.76)
    const impact = smooth(0.69, 0.785) - smooth(0.785, 0.88)
    const yaw =
      -0.46 + 0.63 * smooth(0, 0.395) - 0.17 * smooth(0.415, 0.785) - 0.21 * smooth(0.8, 1)
    const distance = 4.02 - 0.88 * close + 0.17 * impact
    const focus = 0.86 + 0.32 * close
    camera.position.set(
      Math.sin(yaw) * distance,
      1.28 - 0.31 * smooth(0.045, 0.39) + 0.24 * smooth(0.51, 0.805),
      Math.cos(yaw) * distance,
    )
    camera.lookAt(-0.06 + 0.06 * smooth(0.1, 0.45) - 0.018 * close, focus, 0)
    holder.style.setProperty('--iris', (142 - 52 * iris).toFixed(2) + '%')
    rim.intensity = 3.7 + 1.55 * impact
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
      celebration.dispose()
      const skeletons = new Set()
      scene.traverse((o) => {
        if (o.isSkinnedMesh) skeletons.add(o.skeleton)
        if (o.isMesh) {
          o.geometry.dispose()
          o.material.map?.dispose()
          o.material.dispose()
        }
      })
      skeletons.forEach((skeleton) => skeleton.dispose())
      renderer.dispose()
      canvas.remove()
    },
    { once: true },
  )
  return update
}
