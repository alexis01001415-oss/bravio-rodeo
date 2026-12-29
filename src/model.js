import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'

const ease = (x, a, b) => THREE.MathUtils.smoothstep(x, a, b)
// Valores de desplazamiento, azimut, inclinación, ancho y alto del plano, centro Y y centro X.
const keys = [
  [0, -0.73, 0.174, 3.04, 3.99, 1.11, -0.17],
  [0.27, -1.46, 0.08, 2.46, 2.5, 1.18, -0.32],
  [0.5, -3.12, 0.19, 3.75, 2.8, 1.22, -0.1],
  [0.74, -4.97, 0.64, 6.02, 4.4, 1.05, 0],
  [1, -0.395, 0.41, 8.36, 5.95, 1.13, 0],
  [1.28, -0.33, 0.46, 8.2, 5.9, 1.13, 0],
  [1.96, -0.775, 0.32, 2.48, 1.87, 0.48, 0],
  [2.2, -0.89, 0.29, 2.48, 1.87, 0.48, 0],
  [2.89, -0.04, 1.04, 7.8, 6.6, 0.58, 0],
  [3.16, 0.04, 0.95, 7.8, 6.66, 0.74, 0],
  [3.97, -1.11, 0.22, 3.65, 2.52, 1.34, -0.25],
  [4.2, -1.18, 0.205, 3.53, 2.46, 1.38, -0.29],
  [4.66, -0.46, 0.51, 2.44, 1.95, 1.6, -0.12],
  [4.84, -0.4, 0.5, 2.44, 1.95, 1.6, -0.12],
  [5.42, -0.46, 0.62, 1.47, 1.24, 1.06, 2.973],
  [5.67, -0.29, 0.67, 1.46, 1.22, 1.06, 2.973],
  [6.13, 0.27, 0.21, 1.49, 2.4, 1.13, 2.969],
  [6.39, 0.45, 0.15, 1.46, 2.37, 1.15, 2.969],
  // Al cerrar los dedos vemos la cuerda de perfil. Después abrimos el
  // encuadre para incluir el arco del brazo y el contrapeso de las botas.
  [6.78, -0.54, 0.178, 2.64, 2.86, 1.86, -0.22],
  [7.064, -1.655, 0.16, 3.39, 3.62, 1.8, -0.08],
  [7.39, -1.49, 0.106, 3.18, 3.45, 1.89, -0.03],
  [7.7, -1.03, 0.171, 3.55, 3.82, 1.76, -0.08],
  [8.23, -0.25, 0.48, 9.27, 6.52, 1.17, 0],
  [8.45, -0.39, 0.405, 9.38, 6.6, 1.2, 0],
]
function pose(progress) {
  const i = Math.max(
    0,
    keys.findLastIndex(([end]) => end <= progress),
  )
  const start = keys[i],
    end = keys[i + 1]
  if (!end) return start
  if (progress < 1) {
    // La primera vuelta mantiene la velocidad de giro entre encuadres.
    const t = (progress - start[0]) / (end[0] - start[0])
    const prev = keys[Math.max(0, i - 1)]
    const next = keys[i + 2]
    return start.map((v, k) => {
      const wrap = (row) => row[k] - (k === 1 && row[0] >= 1 ? Math.PI * 2 : 0)
      const b = wrap(end)
      const m0 = i === 0 ? 0 : (b - wrap(prev)) * 0.5
      const m1 = end[0] === 1 ? 0 : (wrap(next) - v) * 0.5
      return v + (b - v) * t * t * (3 - 2 * t) + m0 * t * (1 - t) * (1 - t) - m1 * t * t * (1 - t)
    })
  }
  return start.map((value, k) =>
    THREE.MathUtils.lerp(value, end[k], ease(progress, start[0], end[0])),
  )
}
// El mismo material pasa de líneas de dibujo a PBR con un corte que sigue la altura real de cada pieza.
function blue(material, level) {
  const mat = material.clone()
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.reveal = level
    shader.vertexShader =
      'varying vec3 vDraft;\n' +
      shader.vertexShader.replace(
        '#include <project_vertex>',
        `
      vDraft=(modelMatrix*vec4(transformed,1.)).xyz;
      #include <project_vertex>`,
      )
    shader.fragmentShader =
      'uniform float reveal; varying vec3 vDraft;\n' +
      shader.fragmentShader.replace(
        '#include <dithering_fragment>',
        `
      #include <dithering_fragment>
      float margin=vDraft.y + .075*vDraft.x - reveal;
      if(margin>-.028){
        vec3 n=normalize(vNormal);
        float viewAngle=abs(dot(n,normalize(vViewPosition)));
        float edge=length(fwidth(n));
        float fresnel=pow(1.-viewAngle,2.6);
        vec3 pitch=vDraft*vec3(6.,10.,6.);
        vec3 hatch=abs(fract(pitch-.5)-.5)/max(vec3(.0001),fwidth(pitch));
        float draft=1.-min(1.,min(hatch.x,min(hatch.y,hatch.z)));
        float brightness=.028+.86*fresnel+min(.58,edge*1.55)+.13*draft + .12*max(0.,dot(n,vec3(.5,.65,.21)));
        vec3 blueprint=mix(vec3(.009,.045,.096),vec3(.62,.87,1.),clamp(brightness,0.,1.));
        gl_FragColor.rgb=mix(gl_FragColor.rgb,blueprint,smoothstep(-.02,.018,margin)) + (1.-smoothstep(.01,.028,abs(margin)))*vec3(.45,.83,.99);
      }`,
      )
  }
  return mat
}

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
  // Cada nodo mantiene el pivote del archivo de Blender.
  const parts = ['Motor', 'Inflable', 'Toro', 'Montura', 'Control', 'BocinaL', 'BocinaR'].map(
    (name) => {
      const part = kit.getObjectByName(name),
        level = { value: -0.75 }
      part.traverse((item) => {
        if (!item.isMesh) return
        item.castShadow = item.receiveShadow = true
        item.material = blue(item.material, level)
      })
      return { part, level, start: part.position.clone() }
    },
  )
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
    const [_, a, b, sx, sy, y, x] = pose(p)
    const aspect = w / h,
      wide = innerWidth > 900 || innerWidth > innerHeight
    const show = 1 - ease(p, 0, 0.38)
    drift += (aim - drift) * k * 0.46
    nod += (pitch - nod) * k * 0.46
    const yaw = a + turn + show * drift * 0.125
    const angle = b + show * nod * 0.043
    const consoleView = ease(p, 4.84, 5.42) - ease(p, 5.67, 6.13)
    const speakerView = ease(p, 5.67, 6.13) - ease(p, 6.39, 7.05)
    const target = new THREE.Vector3(x, y, 1.023 * consoleView - 1.716 * speakerView)
    const margin = wide
      ? 1.0 +
        0.197 *
          (ease(p, 0.56, 1) -
            ease(p, 1.28, 1.89) +
            ease(p, 2.36, 2.82) -
            ease(p, 3.18, 3.85) +
            ease(p, 7.72, 8.22))
      : 1.015
    const distance =
      (Math.max((sx - (wide ? 0 : 0.62 * show)) / aspect, sy * (wide ? 1 : 1 + 0.2 * show)) *
        0.5 *
        margin) /
      Math.tan(THREE.MathUtils.degToRad(cam.fov * 0.5))
    cam.aspect = aspect
    cam.position
      .set(
        Math.sin(yaw) * Math.cos(angle) * distance,
        Math.sin(angle) * distance,
        Math.cos(yaw) * Math.cos(angle) * distance,
      )
      .add(target)
    cam.lookAt(target)
    const all = ease(p, 0.59, 1)
    const centerY = wide ? 0.035 * all + 0.01 * show : -0.055 * show - 0.086 * all
    cam.setViewOffset(w, h, -w * all * (wide ? 0.155 : 0), -h * centerY, w, h)
    const strip = ease(p, 1.27, 1.76)
    const bed = ease(p, 2.26, 2.85),
      body = ease(p, 3.18, 3.89),
      seat = ease(p, 4.08, 4.54)
    const external = ease(p, 4.76, 5.25)
    const unfold = ease(p, 0.535, 0.955)
    if (p > 3.7 && !peopleRequested) loadPeople()
    if (cast && p >= 6.42) cast.ride.sample(p, angles)
    else angles.set(show * 0.038, 0, -show * 0.085, 'YZX')
    joint.setFromEuler(angles)
    if (rotor) rotor.rotation.y = angles.y
    if (head) head.quaternion.copy(joint)
    deck.set(0, 0.2, 0).applyQuaternion(joint).add(pivot)
    shadow.material.opacity = 1 - ease(p, 0.26, 0.62)
    shadow.visible = shadow.material.opacity > 0
    parts.forEach(({ part, level, start }, i) => {
      part.position.copy(start)
      part.scale.setScalar(1)
      let t = [1, bed, body, seat, external, external, external][i]
      part.visible = strip < 0.997 || t > 0.002
      // El despiece deja a la vista el motor, el montaje invierte ese movimiento.
      if (i === 1) {
        part.visible = part.visible && unfold > 0.001
        part.scale.y = Math.max(0.001, unfold * (1 - strip * (1 - t)))
        part.position.y = -0.32 * strip * (1 - t) - (1 - unfold) * 0.48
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
        i === 1 || i > 3 ? -0.8 : 2.68 - ease(p, 0.16, 0.74) * 3.26,
        [1.55, 3.8, 2.18, 2.37, 2.12, 2.46, 2.46][i],
        ease(p, at, at + (i === 1 ? 0.56 : 0.35)),
      )
    })
    if (cast) {
      const { people, actors } = cast
      people.visible = p > 6.42
      if (people.visible) {
        const t = Math.max(0, p - 6.28)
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
    renderer.shadowMap.needsUpdate = !started || shadowStep !== p
    shadowStep = p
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
    requestedTurn -= (e.clientX - previous) * 0.009
    previous = e.clientX
    request()
  })
  listen(canvas, 'lostpointercapture', () => (previous = null))
  listen(holder, 'keydown', (e) => {
    if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return
    e.preventDefault()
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
    desired = n
    request()
  }
}
