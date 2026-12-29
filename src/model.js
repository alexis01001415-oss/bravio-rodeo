import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'

import { dustCloud } from './air.js'
import { gaze } from './gaze.js'
import { pose } from './camera-rail.mjs'
import { blue, draftingFloor } from './drawing.js'

const ease = (x, a, b) => THREE.MathUtils.smoothstep(x, a, b)

// Movimiento relativo al eje mecanizado. La vibración al ralentí se disipa
// antes del plano. En acción se evalúa en función del recorrido, reversible.
export function drive(p, seconds, angles) {
  const idle = 1 - ease(p, 0, 0.19)
  const load = ease(p, 6.6, 6.99) * (1 - ease(p, 7.84, 8.32))
  const t = (p - 6.64) * Math.PI
  const rotation = 0.84 * Math.sin(1.86 * t) - 0.22 * Math.sin(3.3 * t)
  const lean = 0.215 * Math.sin(4.6 * t + 0.75)
  const buck = 0.254 * Math.sin(5.15 * t) + 0.072 * Math.sin(10.3 * t + 0.5)
  return angles.set(
    idle * (0.038 + 0.036 * Math.sin(seconds * 1.93)) + lean * load,
    idle * 0.067 * Math.sin(seconds * 0.85) + rotation * load,
    idle * (-0.085 + 0.04 * Math.sin(seconds * 1.71)) - buck * load,
    'YZX',
  )
}

export async function createModel(holder, signal, firstFrame, onLoss) {
  const canvas = document.createElement('canvas')
  const context = canvas.getContext('webgl2', {
    alpha: true,
    antialias: true,
    powerPreference: 'high-performance',
  })
  if (!context) throw new Error('WebGL 2 no disponible')
  const { scene: kit } = await new GLTFLoader()
    .setMeshoptDecoder(MeshoptDecoder)
    .loadAsync('./3d/bravio.glb?v=11')
  if (signal.aborted) return
  const renderer = new THREE.WebGLRenderer({
    canvas,
    context,
    alpha: true,
    antialias: true,
    powerPreference: 'high-performance',
  })
  const small = matchMedia('(max-width: 820px)').matches || (navigator.deviceMemory || 8) <= 4
  let dpr = Math.min(devicePixelRatio, small ? 1.4 : 1.3)
  let cost = 16,
    samples = 0
  renderer.setPixelRatio(dpr)
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 0.98
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFShadowMap
  const scene = new THREE.Scene()
  const cam = new THREE.PerspectiveCamera(26, 1, 0.08, 60)
  const environment = new RoomEnvironment()
  const pmrem = new THREE.PMREMGenerator(renderer)
  const envMap = pmrem.fromScene(environment, 0.06)
  scene.environment = envMap.texture
  environment.dispose()
  pmrem.dispose()
  scene.environmentIntensity = 0.55
  const key = new THREE.DirectionalLight(0xffebcd, 2.42)
  key.position.set(-4, 7, 3)
  key.castShadow = true
  const limit = 4.7
  Object.assign(key.shadow.camera, {
    left: -limit,
    right: limit,
    top: limit,
    bottom: -limit,
    near: 0.5,
    far: 22,
  })
  key.shadow.camera.updateProjectionMatrix()
  const resolution = small ? 768 : 1280
  key.shadow.mapSize.set(resolution, resolution)
  key.shadow.bias = -0.00025
  key.shadow.normalBias = 0.008
  key.shadow.radius = 6
  const rim = new THREE.DirectionalLight(0xff9a57, 4.7)
  rim.position.set(2, 3, -6)
  const sunLight = new THREE.Color(0xffca9e)
  const cool = new THREE.DirectionalLight(0xbddfff, 1.35)
  cool.position.set(-2, 2, -4)
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(36, 36),
    new THREE.ShadowMaterial({ color: 0x190a08, opacity: 0.35 }),
  )
  floor.rotation.x = -Math.PI / 2
  floor.position.y = -0.013
  floor.receiveShadow = true
  scene.add(kit, key, rim, cool, floor, new THREE.HemisphereLight(0xffefe3, 0x696c7a, 0.49))
  const { ground, intensity } = draftingFloor()
  scene.add(ground)
  const focus = new THREE.Vector3()
  const frame = []
  const degrees = Math.PI / 180
  // Cada nodo mantiene el pivote del archivo de Blender.
  const parts = ['Motor', 'Inflable', 'Toro', 'Montura', 'Control', 'BocinaL', 'BocinaR'].map(
    (name) => {
      const part = kit.getObjectByName(name),
        level = { value: -0.75 },
        radius = { value: 7 }
      part.traverse((item) => {
        if (!item.isMesh) return
        item.castShadow = item.receiveShadow = true
        item.material = blue(item.material, level, radius)
      })
      return { part, level, radius, start: part.position.clone() }
    },
  )
  const flares = gaze(parts[2].part)
  const cushions = []
  parts[1].part.traverse((node) => {
    if (node.isMesh) cushions.push(node)
  })
  const rotor = kit.getObjectByName('Rotor')
  const head = kit.getObjectByName('Cabezal')
  const pivot = new THREE.Vector3(0, 0.82, 0)
  const deck = new THREE.Vector3()
  const joint = new THREE.Quaternion()
  const angles = new THREE.Euler(0, 0, 0, 'YZX')
  // Oclusión bajo la placa y penumbra difusa bajo el cuerpo, ambas en el suelo.
  const ink = document.createElement('canvas')
  ink.width = 512
  ink.height = 384
  const ctx = ink.getContext('2d')
  ctx.scale(128, 128)
  ctx.translate(2, 1.5)
  ctx.save()
  ctx.scale(1.92, 1.25)
  const falloff = ctx.createRadialGradient(0, 0, 0, 0, 0, 1)
  falloff.addColorStop(0, '#10050bcf')
  falloff.addColorStop(0.42, '#13040974')
  falloff.addColorStop(0.72, '#23090921')
  falloff.addColorStop(1, '#6c311500')
  ctx.fillStyle = falloff
  ctx.fillRect(-1, -1, 2, 2)
  ctx.restore()
  for (const radius of [22, 7, 2]) {
    ctx.filter = 'blur(' + radius + 'px)'
    ctx.fillStyle = '#0d0405c9'
    for (const side of [-1, 1]) {
      ctx.fillRect(-0.54, side * 0.48 - 0.025, 1.08, 0.05)
      ctx.fillRect(side * 0.52 - 0.025, -0.5, 0.05, 1)
    }
    ctx.fillRect(-0.35, -0.238, 0.7, 0.476)
  }
  const contactMap = new THREE.CanvasTexture(ink)
  contactMap.colorSpace = THREE.SRGBColorSpace
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(4, 3),
    new THREE.MeshBasicMaterial({
      map: contactMap,
      transparent: true,
      depthWrite: false,
      toneMapped: false,
    }),
  )
  shadow.rotation.x = -Math.PI / 2
  shadow.position.set(0, -0.006, 0)
  scene.add(shadow)
  let drift = 0,
    nod = 0,
    aim = 0,
    pitch = 0,
    started = false
  canvas.setAttribute('aria-hidden', 'true')
  holder.prepend(canvas)
  const dust = dustCloud()
  scene.add(dust.points)
  const valley = document.querySelector('.valley')
  let clock = 0
  let shadowStep = -1,
    visible = false,
    raf = 0,
    w = 1,
    h = 1,
    p = 0,
    desired = 0,
    turn = 0,
    previous = null,
    requestedTurn = 0,
    holdAt = 0,
    lastTime = 0
  function request() {
    if (visible && !document.hidden && !raf) raf = requestAnimationFrame(draw)
  }
  const menu = new MutationObserver(request)
  menu.observe(document.body, { attributes: true, attributeFilter: ['class'] })
  signal.addEventListener('abort', () => menu.disconnect(), { once: true })
  let lost = false
  canvas.addEventListener(
    'webglcontextlost',
    () => {
      lost = true
      onLoss?.()
    },
    { signal },
  )
  canvas.addEventListener(
    'webglcontextrestored',
    () => {
      started = lost = false
      request()
    },
    { signal },
  )
  const grip = new THREE.Vector3()
  function draw(now) {
    raf = 0
    if (!visible || lost || document.hidden || w < 2 || h < 2) return
    // En reposo sólo se animan el ralentí y las motas, a 30 fps.
    if (started && p === desired && p === 0 && previous === null && now - lastTime < 30) {
      request()
      return
    }
    const k = 1 - Math.exp(-Math.min(150, now - lastTime) * 0.023)
    const elapsed = now - lastTime
    if (started && p !== desired && elapsed < 115) {
      cost += (elapsed - cost) * 0.16
      if (++samples > 18 && cost > 34 && dpr > 0.84) {
        dpr = Math.max(0.84, dpr * 0.81)
        renderer.setPixelRatio(dpr)
        samples = 0
      }
    }
    if (started && desired < 0.19) clock += Math.min(64, elapsed) / 1000
    lastTime = now
    p = desired
    turn =
      Math.abs(requestedTurn - turn) < 0.0008 ? requestedTurn : turn + (requestedTurn - turn) * k
    const [a, b, sx, sy, y, x, z, fov, roll] = pose(p, frame)
    const aspect = w / h,
      wide = innerWidth > 900 || innerWidth > innerHeight
    const show = 1 - ease(p, 0, 0.38)
    const close = 1 - ease(p, 0.058, 0.27)
    const all = ease(p, 0.56, 1)
    const overhead = ease(p, 2.31, 2.88) - ease(p, 3.16, 3.72)
    const details = ease(p, 4.81, 5.37) - ease(p, 6.35, 6.815)
    const reveal = ease(p, 7.7, 8.22)
    // El desplazamiento de ratón solo afecta a la portada. Un giro manual
    // deja paso al siguiente plano para no perder la consola fuera de campo.
    drift += (aim - drift) * k * 0.46
    nod += (pitch - nod) * k * 0.46
    const yaw = a + turn + show * drift * 0.053
    const angle = b + show * nod * 0.043
    const action = Math.min(p, 8.45)
    drive(action, clock, angles)
    flares.update(p, clock, Boolean(previous !== null))
    joint.setFromEuler(angles)
    focus.set(x, y, z)
    // El macro acompaña el punto superior de la cuerda en el primer giro.
    const follow = ease(p, 6.63, 6.783) * (1 - ease(p, 6.886, 7.08))
    if (follow > 0) {
      grip.set(-0.216, 1.054, 0.016).applyQuaternion(joint)
      grip.x += 0.216
      grip.y -= 1.054
      grip.z -= 0.016
      focus.addScaledVector(grip, follow)
    }
    const margin = wide
      ? 1 +
        0.197 * (all - ease(p, 1.28, 1.89) + reveal) +
        overhead * (0.07 + 0.18 * ease(aspect, 1.46, 1.91))
      : 1.015
    cam.fov = fov
    const viewWidth = wide ? sx : sx - 0.923 * close - 0.245 * follow
    const framing =
      (Math.max(viewWidth / aspect, sy * (wide ? 1 : 1 + 1.21 * close)) * 0.5 * margin) /
      Math.tan(degrees * fov * 0.5)
    // La óptica inicial coincide con la impresión, también en vertical.
    const distance = THREE.MathUtils.lerp(framing, 0.85 / Math.tan(17 * degrees), close)
    cam.zoom = distance / framing
    // En vertical el encuadre del equipo completo puede alejarse más de 60 m.
    cam.far = Math.max(60, distance + 18)
    cam.aspect = aspect
    cam.position
      .set(
        Math.sin(yaw) * Math.cos(angle) * distance,
        Math.sin(angle) * distance,
        Math.cos(yaw) * Math.cos(angle) * distance,
      )
      .add(focus)
    cam.lookAt(focus)
    cam.rotateZ(roll * degrees * (wide ? 1 : 0.55))
    const spread = innerWidth > 900 && aspect >= 1.54 ? 1 : 0
    const centerX = wide
      ? 0.201 * (1 - ease(p, 0.012, 0.286)) + 0.155 * (all - spread * overhead) - 0.305 * details
      : -0.047 * close
    const centerY = wide
      ? 0.035 * all + 0.025 * close
      : 0.197 * (1 - ease(p, 0.015, 0.284)) - 0.086 * all
    cam.setViewOffset(w, h, -w * centerX, -h * centerY, w, h)

    // La ventana de luz recorre el lomo antes del despiece, y sigue el
    // eje al pasar de la tinta fría a la lona roja.
    const studio = ease(p, 0.022, 0.22) - ease(p, 7.78, 8.24)
    const sweep = ease(p, 0.12, 0.37) - ease(p, 0.44, 0.67)
    const drawing = ease(p, 0.335, 0.78) - ease(p, 2.32, 3.51)
    intensity.value = 0.9 * drawing + 0.17 * (ease(p, 1.69, 2.25) - ease(p, 3.02, 3.48))
    ground.visible = intensity.value > 0.001
    key.position.set(-4 + 4.65 * sweep + details * 3.3, 7 - 3.45 * sweep, 3 - 6 * sweep)
    key.intensity = 2.42 + 0.68 * studio - 0.12 * show
    key.color.setHex(0xffebcd).lerp(sunLight, show * 0.61)
    if (show > 0 && (Math.abs(drift - aim) + Math.abs(pitch - nod) > 0.001 || !started)) {
      valley.style.setProperty('--pan', (drift * 1.35).toFixed(3))
      valley.style.setProperty('--tilt', nod.toFixed(3))
    }
    const stageLight = ease(p, 6.5, 7.08) * (1 - ease(p, 7.71, 8.12))
    dust.update(
      (p < 0.38 ? clock : 0) + action * 7,
      0.96 * show + 0.58 * stageLight + 0.25 * drawing,
      drawing,
      h * renderer.getPixelRatio(),
    )
    rim.position.set(2 + 3.5 * sweep, 3 + 0.9 * studio, -6 + 2 * sweep)
    rim.intensity =
      4.7 + 2.5 * sweep + studio * 0.48 + show * 7.8 + stageLight * (2 + 2 * Math.sin(14 * p))
    cool.intensity = 1.35 + drawing * 1.3
    scene.environmentIntensity = 0.55 - 0.24 * show - studio * 0.075 - sweep * 0.11
    const strip = ease(p, 1.27, 1.76)
    const bed = ease(p, 2.26, 2.85),
      body = ease(p, 3.18, 3.89),
      seat = ease(p, 4.08, 4.54)
    const external = ease(p, 4.76, 5.25)
    const unfold = ease(p, 0.575, 0.995)
    if (rotor) rotor.rotation.y = angles.y
    if (head) head.quaternion.copy(joint)
    deck.set(0, 0.2, 0).applyQuaternion(joint).add(pivot)
    shadow.material.opacity =
      1 - ease(p, 0.26, 0.65) + 0.71 * (ease(p, 1.38, 1.79) - ease(p, 2.27, 2.63))
    shadow.visible = shadow.material.opacity > 0
    parts.forEach(({ part, level, radius, start }, i) => {
      part.position.copy(start)
      part.scale.setScalar(1)
      const t = [1, bed, body, seat, external, external, external][i]
      part.visible = strip < 0.997 || t > 0.002
      // El despiece deja a la vista el motor, el montaje invierte ese movimiento.
      if (i === 1) {
        // La huella se dibuja desde el eje hacia afuera. El vinilo gana
        // presión al extenderse, sin atravesar el suelo ni revelar el reverso.
        const inflated = unfold * (1 - strip * (1 - t))
        radius.value = 6.1 * inflated
        part.visible = inflated > 0.001
        part.scale.y = 0.16 + 0.84 * ease(inflated, 0.22, 0.97)
        for (const mesh of cushions) mesh.castShadow = inflated > 0.94
      } else if (i === 2 || i === 3) {
        part.position.copy(deck)
        part.position.y += strip * (1 - t) * (i === 3 ? 2.35 : 1.72)
        part.quaternion.copy(joint)
      } else if (i > 3) {
        part.visible = part.visible && unfold > 0.001
        part.position.x += (i === 5 ? -1 : 1) * (strip * (1 - t) + 1 - unfold) * 3.5
      }
      const at = [1.64, 2.63, 3.55, 4.31, 5, 5.06, 5.12][i]
      level.value = THREE.MathUtils.lerp(
        i === 1 || i > 3 ? -2.35 : 2.64 - ease(p, 0.32, 0.792) * 3.33,
        [1.55, 3.8, 2.18, 2.37, 2.12, 2.46, 2.46][i],
        ease(p, at, at + (i === 1 ? 0.48 : 0.35)),
      )
    })
    // La sombra solo debe recalcularse cuando cambie la geometría.
    renderer.shadowMap.autoUpdate = false
    // En el giro del plano y en los detalles de mandos y sonido solo cambia
    // la óptica. Ahorramos un segundo dibujo de todas las piezas.
    const shadowPose = p > 0.995 && p < 1.27 ? 1 : p >= 5.37 && p < 6.35 ? 5.37 : action
    renderer.shadowMap.needsUpdate = !started || shadowStep !== shadowPose || p < 0.19
    shadowStep = shadowPose
    floor.material.opacity =
      0.47 * (1 - ease(p, 0.15, 0.58)) + (0.48 - 0.27 * ease(p, 7.85, 8.33)) * ease(p, 1.6, 2.2)

    renderer.render(scene, cam)
    if (!started) {
      started = true
      firstFrame()
    }
    if (
      (p < 0.19 && !document.body.classList.contains('menu-open')) ||
      p !== desired ||
      turn !== requestedTurn ||
      (show > 0 && Math.abs(drift - aim) + Math.abs(pitch - nod) > 0.002)
    )
      request()
  }
  const sizing = new ResizeObserver(() => {
    w = holder.clientWidth
    h = holder.clientHeight
    if (w && h) renderer.setSize(w, h, false)
    request()
  })
  sizing.observe(holder)
  const watching = new IntersectionObserver(([e]) => {
    visible = e.isIntersecting
    request()
  })
  watching.observe(holder)
  document.addEventListener('visibilitychange', request, { signal })
  const listen = (node, event, fn) => node.addEventListener(event, fn, { signal })
  listen(holder, 'pointermove', (e) => {
    if (e.pointerType !== 'mouse' || e.buttons || p > 0.4) return
    aim = (e.clientX / innerWidth) * 2 - 1
    pitch = (e.clientY / innerHeight) * 2 - 1
    request()
  })
  listen(holder, 'pointerleave', () => {
    aim = pitch = 0
    request()
  })
  listen(canvas, 'pointerdown', (e) => {
    previous = e.clientX
    canvas.setPointerCapture(e.pointerId)
  })
  listen(canvas, 'pointermove', (e) => {
    if (previous === null || !canvas.hasPointerCapture(e.pointerId)) return
    holdAt = desired
    requestedTurn -= (e.clientX - previous) * 0.009
    previous = e.clientX
    request()
  })
  listen(canvas, 'lostpointercapture', () => (previous = null))
  listen(holder, 'keydown', (e) => {
    if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return
    e.preventDefault()
    holdAt = desired
    requestedTurn += e.key === 'ArrowLeft' ? 0.2 : -0.2
    request()
  })
  signal.addEventListener(
    'abort',
    () => {
      cancelAnimationFrame(raf)
      sizing.disconnect()
      watching.disconnect()
      flares.dispose()
      scene.traverse((node) => {
        if (!node.isMesh && !node.isPoints) return
        node.geometry.dispose()
        for (const value of Object.values(node.material)) if (value?.isTexture) value.dispose()
        node.material.dispose()
      })
      envMap.dispose()
      key.shadow.dispose()
      renderer.dispose()
      canvas.remove()
    },
    { once: true },
  )
  return (n) => {
    if (Math.abs(n - holdAt) > 0.06 && previous === null && requestedTurn !== 0) {
      turn = THREE.MathUtils.euclideanModulo(turn + Math.PI, Math.PI * 2) - Math.PI
      requestedTurn = 0
    }
    desired = n
    request()
  }
}
