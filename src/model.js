import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'

import { pose } from './camera-rail.mjs'
import { blue, draftingFloor } from './drawing'

const ease = (x, a, b) => THREE.MathUtils.smoothstep(x, a, b)

// El GLB tiene varias primitivas por persona. La misma influencia debe llegar a
// todas las superficies de un actor antes de renderizar una sola imagen.
export function bindActor(root, shadows = false) {
  const targets = []
  root.traverse((o) => {
    if (!o.isMesh) return
    o.castShadow = o.receiveShadow = shadows
    if (o.morphTargetInfluences)
      targets.push([o.morphTargetInfluences, o.morphTargetDictionary?.Gesto ?? 0])
  })
  return {
    root,
    home: root.position.clone(),
    pose(v) {
      for (const [weights, index] of targets) weights[index] = v
    },
  }
}

// La animación se evalúa en el tiempo absoluto de la cámara, incluso si se
// invierte la rueda. El plato y el cuerpo usan exactamente las mismas muestras.
export function bindRide(people, clip, { start, end, motor }) {
  const mixer = new THREE.AnimationMixer(people)
  const action = mixer.clipAction(clip).play()
  action.paused = true
  action.setLoop(THREE.LoopOnce, 1)
  action.clampWhenFinished = true
  return {
    sample(p, angles) {
      const t = THREE.MathUtils.clamp((p - start) / (end - start), 0, 1)
      action.time = t * clip.duration
      mixer.update(0)
      const sample = t * (motor.length - 1)
      const i = Math.min(Math.floor(sample), motor.length - 2)
      const axis = (k) => THREE.MathUtils.lerp(motor[i][k], motor[i + 1][k], sample - i)
      angles.set(axis(0), axis(1), axis(2), 'YZX')
    },
    dispose() {
      mixer.stopAllAction()
      mixer.uncacheRoot(people)
    },
  }
}

export async function createModel(holder, signal, firstFrame) {
  const canvas = document.createElement('canvas')
  const context = canvas.getContext('webgl2', {
    alpha: true,
    antialias: true,
    powerPreference: 'high-performance',
  })
  if (!context) throw new Error('WebGL 2 no disponible')
  const getPeople = () => new GLTFLoader().loadAsync('./3d/gente.glb?v=7')
  // En el enlace de la monta deben entrar juntos el equipo y el jinete.
  const [{ scene: kit }, prefetched] = await Promise.all([
    new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync('./3d/bravio.glb?v=6'),
    location.hash === '#jinete' ? getPeople().catch(() => null) : null,
  ])
  if (signal.aborted) return
  const renderer = new THREE.WebGLRenderer({
    canvas,
    context,
    alpha: true,
    antialias: true,
    powerPreference: 'high-performance',
  })
  renderer.setPixelRatio(Math.min(devicePixelRatio, innerWidth < 800 ? 1.6 : 1.35))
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
  const resolution = innerWidth < 800 ? 1024 : 1536
  key.shadow.mapSize.set(resolution, resolution)
  key.shadow.bias = -0.00025
  key.shadow.normalBias = 0.008
  key.shadow.radius = 6
  const rim = new THREE.DirectionalLight(0xff9a57, 4.7)
  rim.position.set(2, 3, -6)
  const cool = new THREE.DirectionalLight(0xbddfff, 1.35)
  cool.position.set(-2, 2, -4)
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(36, 36),
    new THREE.ShadowMaterial({ color: 0x431d08, opacity: 0.35 }),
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
  falloff.addColorStop(0, '#321804b8')
  falloff.addColorStop(0.42, '#51240845')
  falloff.addColorStop(0.72, '#6c311513')
  falloff.addColorStop(1, '#6c311500')
  ctx.fillStyle = falloff
  ctx.fillRect(-1, -1, 2, 2)
  ctx.restore()
  for (const radius of [22, 7, 2]) {
    ctx.filter = 'blur(' + radius + 'px)'
    ctx.fillStyle = '#1c0c047a'
    for (const x of [-0.414, 0.414])
      for (const z of [-0.414, 0.414]) {
        ctx.fillRect(x - 0.093, z - 0.093, 0.186, 0.186)
      }
    if (radius >= 7) ctx.fillRect(-0.36, -0.36, 0.72, 0.72)
  }
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(4, 3),
    new THREE.MeshBasicMaterial({
      map: new THREE.CanvasTexture(ink),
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
  // La escena de público se descarga al acercarse a la consola.
  let cast,
    peopleRequested = false
  async function loadPeople() {
    if (peopleRequested) return
    peopleRequested = true
    try {
      const { scene: people, animations, userData } = prefetched ?? (await getPeople())
      if (signal.aborted) return
      cast = {
        people,
        ride: bindRide(people, THREE.AnimationClip.findByName(animations, 'Monta'), userData),
        actors: people.children.map((actor) => bindActor(actor, true)),
      }
      scene.add(people)
      shadowStep = -1
      holder.dataset.people = 'ready'
      request()
    } catch (e) {
      console.warn('El equipo se muestra sin los personajes', e)
    }
  }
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
  function draw(now) {
    raf = 0
    if (!visible || w < 2 || h < 2) return
    const k = 1 - Math.exp(-Math.min(150, now - lastTime) * 0.023)
    lastTime = now
    p = desired
    turn =
      Math.abs(requestedTurn - turn) < 0.0008 ? requestedTurn : turn + (requestedTurn - turn) * k
    const [a, b, sx, sy, y, x, z, fov, roll] = pose(p, frame)
    const aspect = w / h,
      wide = innerWidth > 900 || innerWidth > innerHeight
    const show = 1 - ease(p, 0, 0.38)
    const all = ease(p, 0.56, 1)
    const overhead = ease(p, 2.31, 2.88) - ease(p, 3.16, 3.72)
    const details = ease(p, 4.81, 5.37) - ease(p, 6.35, 6.815)
    const reveal = ease(p, 7.7, 8.22)
    // El desplazamiento de ratón solo afecta a la portada. Un giro manual
    // deja paso al siguiente plano para no perder la consola fuera de campo.
    drift += (aim - drift) * k * 0.46
    nod += (pitch - nod) * k * 0.46
    const yaw = a + turn + show * drift * 0.125
    const angle = b + show * nod * 0.043
    focus.set(x, y, z)
    const margin = wide
      ? 1 +
        0.197 * (all - ease(p, 1.28, 1.89) + reveal) +
        overhead * (0.07 + 0.18 * ease(aspect, 1.46, 1.91))
      : 1.015
    cam.fov = fov
    const distance =
      (Math.max((sx - (wide ? 0 : 0.62 * show)) / aspect, sy * (wide ? 1 : 1 + 0.2 * show)) *
        0.5 *
        margin) /
      Math.tan(degrees * fov * 0.5)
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
    const centerX = wide ? 0.155 * (all - spread * overhead) - 0.305 * details : 0
    const centerY = wide ? 0.035 * all + 0.01 * show : -0.055 * show - 0.086 * all
    cam.setViewOffset(w, h, -w * centerX, -h * centerY, w, h)

    // La ventana de luz recorre el lomo antes del despiece, y sigue el
    // eje al pasar de la tinta fría a la lona roja.
    const studio = ease(p, 0.022, 0.22) - ease(p, 7.78, 8.24)
    const sweep = ease(p, 0.12, 0.37) - ease(p, 0.44, 0.67)
    const drawing = ease(p, 0.335, 0.78) - ease(p, 2.32, 3.51)
    intensity.value = 0.9 * drawing + 0.17 * (ease(p, 1.69, 2.25) - ease(p, 3.02, 3.48))
    ground.visible = intensity.value > 0.001
    key.position.set(-4 + 4.65 * sweep + details * 3.3, 7 - 3.45 * sweep, 3 - 6 * sweep)
    key.intensity = 2.42 + 0.68 * studio
    rim.position.set(2 + 3.5 * sweep, 3 + 0.9 * studio, -6 + 2 * sweep)
    rim.intensity = 4.7 + 2.5 * sweep + studio * 0.48
    cool.intensity = 1.35 + drawing * 1.3
    scene.environmentIntensity = 0.55 - studio * 0.075 - sweep * 0.11
    const strip = ease(p, 1.27, 1.76)
    const bed = ease(p, 2.26, 2.85),
      body = ease(p, 3.18, 3.89),
      seat = ease(p, 4.08, 4.54)
    const external = ease(p, 4.76, 5.25)
    const unfold = ease(p, 0.575, 0.995)
    if (p > 3.7 && !peopleRequested) loadPeople()
    // Una vez impresa la foto, solo se mueve la cámara.
    const action = Math.min(p, 8.45)
    if (cast && p >= 6.42) cast.ride.sample(action, angles)
    else angles.set(show * 0.038, 0, -show * 0.085, 'YZX')
    joint.setFromEuler(angles)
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
    if (cast) {
      const { people, actors } = cast
      people.visible = p > 6.42
      if (people.visible) {
        const t = Math.max(0, action - 6.28)
        for (const actor of actors) {
          const { root, home } = actor
          root.visible = p > (root.name === 'Animadora' || root.name === 'Operador' ? 6.76 : 6.42)
          root.position.copy(home)
          if (root.name === 'Jinete') {
            root.position.copy(deck)
            root.quaternion.copy(joint)
          } else if (root.name === 'Operador') {
            actor.pose(0.48 + 0.48 * Math.sin(t * 6.7))
          } else {
            const beat =
              root.name === 'Publico'
                ? t * 12.4
                : root.name === 'Aficionado'
                  ? t * 7.7 + 2
                  : t * 10.8 - 1
            actor.pose(0.5 - 0.48 * Math.cos(beat))
            const impulse = (beat / (Math.PI * 2) + 3) % 1
            const jump = Math.max(0, 1 - ((impulse - 0.48) / 0.245) ** 2)
            root.position.y +=
              jump * (root.name === 'Publico' ? 0.12 : root.name === 'Animadora' ? 0.078 : 0)
          }
        }
      }
    }
    // La sombra solo debe recalcularse cuando cambie la geometría.
    renderer.shadowMap.autoUpdate = false
    // En el giro del plano y en los detalles de mandos y sonido solo cambia
    // la óptica. Ahorramos un segundo dibujo de todas las piezas.
    const shadowPose = p > 0.995 && p < 1.27 ? 1 : p >= 5.37 && p < 6.35 ? 5.37 : action
    renderer.shadowMap.needsUpdate = !started || shadowStep !== shadowPose
    shadowStep = shadowPose
    floor.material.opacity =
      0.135 * (1 - ease(p, 0.15, 0.58)) + (0.48 - 0.27 * ease(p, 7.85, 8.33)) * ease(p, 1.6, 2.2)

    renderer.render(scene, cam)
    if (!started) {
      started = true
      firstFrame()
    }
    if (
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
      cast?.ride.dispose()
      const skeletons = new Set()
      scene.traverse((node) => {
        if (node.isSkinnedMesh) skeletons.add(node.skeleton)
        if (!node.isMesh) return
        node.geometry.dispose()
        for (const value of Object.values(node.material)) if (value?.isTexture) value.dispose()
        node.material.dispose()
      })
      skeletons.forEach((skeleton) => skeleton.dispose())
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
