// Comprueba en Node las mallas finales que usa la web, incluida la deformación de la piel.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Euler, MathUtils, Matrix4, Quaternion, Vector3 } from 'three'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { bindRide } from '../../src/model.js'

// GLTFLoader necesita estas API del navegador para las texturas incrustadas.
// La prueba usa los materiales para identificar costuras, pero no pinta píxeles.
globalThis.self = globalThis
globalThis.createImageBitmap = async () => ({ width: 1, height: 1, close() {} })

const mm = (meters) => +(meters * 1000).toFixed(6)

function surface(root) {
  const parts = [],
    vertices = [],
    seams = []
  const shared = new Map()
  root.traverse((part) => {
    if (!part.isMesh) return
    const points = []
    const { position } = part.geometry.attributes
    for (let i = 0; i < position.count; i++) {
      const point = new Vector3().fromBufferAttribute(position, i)
      const key = point.toArray().join('/')
      const other = shared.get(key)
      if (!other) shared.set(key, { material: part.material, point })
      else if (other.material !== part.material) seams.push([point, other.point])
      points.push(point)
      vertices.push(point)
    }
    parts.push({ part, points })
  })
  assert(seams.length > 0, root.name + ' sin costuras compartidas entre materiales')
  const inverse = new Matrix4(),
    local = new Matrix4()
  let gap = 0
  function sample() {
    root.updateMatrixWorld(true)
    inverse.copy(root.matrixWorld).invert()
    for (const { part, points } of parts) {
      local.multiplyMatrices(inverse, part.matrixWorld)
      for (let i = 0; i < points.length; i++) {
        const v = part.getVertexPosition(i, points[i]).applyMatrix4(local)
        if (!Number.isFinite(v.x + v.y + v.z))
          assert.fail(root.name + ' contiene un vértice inválido')
      }
    }
    for (const [a, b] of seams) gap = Math.max(gap, a.distanceTo(b))
  }
  function report() {
    assert(gap < 0.00001, root.name + ' tiene una abertura de ' + mm(gap) + ' mm')
    return { pares: seams.length, aperturaMm: mm(gap) }
  }
  return { vertices, sample, report, inverse }
}

function checkStanding({ scene, animations, userData }, name) {
  const root = scene.getObjectByName(name)
  assert(root.getObjectByProperty('isSkinnedMesh', true), name + ' sin piel')
  const { vertices, sample, report } = surface(root)
  const rig = bindRide(scene, animations[0], userData)
  const angles = new Euler()
  const { start, end, motor } = userData
  const frames = 2 * (motor.length - 1)
  const seek = (i) => {
    rig.sample(start + (i / frames) * (end - start), angles)
    sample()
  }
  seek(0)
  // Medir la zona de apoyo. El borde del pantalón también pasa por el tobillo.
  const shoes = vertices.filter((v) => v.y < 0.012).map((v) => [v, v.clone()])
  assert(shoes.length > 10)
  const joints = root.getObjectsByProperty('isBone', true)
  const previous = joints.map((j) => j.quaternion.clone())
  const hands = ['L', 'R'].map((side) => root.getObjectByName(name + '_' + side + '_Hand'))
  const paths = [[], []]
  let minY = Infinity,
    maxY = -Infinity,
    slide = 0,
    turn = 0,
    jumps = 0,
    airborne = false
  for (let i = 0; i <= frames; i++) {
    seek(i)
    for (const [j, bone] of joints.entries()) {
      turn = Math.max(
        turn,
        MathUtils.radToDeg(previous[j].angleTo(bone.quaternion.clone().normalize())),
      )
      previous[j].copy(bone.quaternion).normalize()
    }
    hands.forEach((bone, k) => paths[k].push(bone.getWorldPosition(new Vector3())))
    let floor = Infinity
    for (const [v, rest] of shoes) {
      floor = Math.min(floor, v.y)
      slide = Math.max(slide, Math.hypot(v.x - rest.x, v.z - rest.z))
    }
    minY = Math.min(minY, floor)
    maxY = Math.max(maxY, floor)
    if (!airborne && floor > 0.01) jumps++
    airborne = floor > 0.01
  }
  const spans = paths.map((path) => mm(range(path)))
  console.log(name, {
    ...report(),
    suelaMm: mm(slide),
    bajoMm: mm(minY),
    altoMm: mm(maxY),
    saltos: jumps,
    manosMm: spans,
    grados: turn.toFixed(2),
  })
  assert(turn < 11, name + ' giro brusco en medio cuadro')
  assert(slide < 0.001, name + ' desliza las suelas')
  assert(Math.abs(minY) < 0.001, name + ' pierde el contacto con el suelo')
  assert.equal(jumps, name === 'Publico' ? 2 : 0)
  assert(name === 'Publico' ? maxY > 0.09 : maxY < 0.001)
  assert(Math.max(...spans) > (name === 'Operador' ? 20 : 150))
  rig.dispose()
}

// Máxima distancia entre dos posiciones que realmente alcanza la articulación.
function range(points) {
  let max = 0
  for (let i = 0; i < points.length; i++) {
    for (let j = 0; j < i; j++) max = Math.max(max, points[i].distanceToSquared(points[j]))
  }
  return Math.sqrt(max)
}

// La mano puede estar inmóvil y, aun así, sujetar el aire. Comprobar la
// separación de las cinco falanges contra la trenza del modelo de producción.
async function checkGrip({ scene: people, animations, userData }) {
  const buf = readFileSync(new URL('../../public/3d/bravio.glb', import.meta.url))
  const { scene } = await new GLTFLoader()
    .setMeshoptDecoder(MeshoptDecoder)
    .parseAsync(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength), '')
  scene.updateMatrixWorld(true)
  const rope = []
  scene.getObjectByName('Montura').traverse((part) => {
    if (
      !part.isMesh ||
      (part.material.name !== 'Cuerda_de_sisal' && part.material.name !== 'Cuerda de sisal')
    )
      return
    for (let i = 0; i < part.geometry.attributes.position.count; i++) {
      const v = part.getVertexPosition(i, new Vector3()).applyMatrix4(part.matrixWorld)
      if (v.y > 1.83 && Math.abs(v.z) < 0.07) rope.push(v)
    }
  })
  assert(rope.length > 100)
  const rider = people.getObjectByName('Jinete')
  const ride = bindRide(people, animations[0], userData)
  const digits = Array.from({ length: 5 }, () => [])
  rider.traverse((part) => {
    if (!part.isMesh) return
    const { skinIndex } = part.geometry.attributes
    for (let i = 0; i < skinIndex.count; i++) {
      const bone = part.skeleton.bones[skinIndex.getX(i)]
      const digit = bone.name.match(/^Bip01_L_Finger([0-4])/)
      if (digit) digits[Number(digit[1])].push([part, i])
    }
  })
  const { start, end } = userData
  // El modelo de la mano y el asa comparten el pivote. Se toma como marco
  // de referencia el asiento horizontal para aislar la distancia de contacto.
  for (const t of [0.07, 0.25, 0.4, 0.7, 1]) {
    ride.sample(start + t * (end - start), new Euler())
    people.updateMatrixWorld(true)
    const near = digits.map((points) => {
      assert(points.length > 4)
      let min = Infinity
      for (const [part, i] of points) {
        const v = part.getVertexPosition(i, new Vector3()).applyMatrix4(part.matrixWorld)
        for (const r of rope) min = Math.min(min, v.distanceToSquared(r))
      }
      return Math.sqrt(min)
    })
    if (t < 0.2) assert(Math.min(...near) > 0.04)
    else {
      assert(Math.max(...near) < 0.004, 'Un dedo perdió la cuerda')
      const x = (label) =>
        rider.getObjectByName('Bip01_L_Finger' + label).getWorldPosition(new Vector3()).x
      assert(x('01') > -0.2 && x('21') < -0.23, 'El pulgar y el dedo medio deben rodear la cuerda')
    }
    console.log('Distancia mínima entre vértices por dedo (mm)', t, near.map(mm))
  }
  ride.dispose()
}

function checkRide({ scene, animations, userData }) {
  const root = scene.getObjectByName('Jinete')
  assert(root.position.distanceTo(new Vector3(0, 1.02, 0)) < 1e-6, 'Pivote incorrecto')
  assert(root.getObjectByProperty('isSkinnedMesh', true), 'El jinete no tiene malla articulada')
  assert.equal(animations.length, 1, 'Se esperaba una sola animación del jinete')
  const [clip] = animations
  assert.equal(clip.name, 'Monta')
  assert(clip.duration > 0 && clip.validate(), 'Clip de la monta inválido')
  const { start, end, motor } = userData
  assert(end > start && motor.length >= 2, 'Faltan muestras del plato')
  const ride = bindRide(scene, clip, userData)
  const angles = new Euler()
  const { vertices, sample, report, inverse } = surface(root)
  const bones = root.getObjectsByProperty('isBone', true)
  const joint = (name) => {
    const bone = root.getObjectByName('Bip01_' + name)
    assert(bone?.isBone, 'Falta el hueso ' + name)
    return () => new Vector3().setFromMatrixPosition(bone.matrixWorld).applyMatrix4(inverse)
  }
  const left = joint('L_Hand'),
    finger = joint('L_Finger22')
  const right = joint('R_Hand'),
    shoulder = joint('R_UpperArm'),
    head = joint('Head')
  // Coordenadas respecto al pivote móvil de la montura en Three.js (Y hacia arriba).
  const wrist = new Vector3(-0.163, 0.922, 0.012)
  const rope = new Vector3(-0.216, 0.854, 0.016)
  const face = [],
    arm = []
  const poses = []
  let fingers,
    openHand,
    closure,
    drift = 0,
    error = 0
  // Cada intervalo del motor se mide en los extremos y en el punto medio.
  const steps = 2 * (motor.length - 1)
  function seek(frame) {
    const t = frame / steps
    ride.sample(start + t * (end - start), angles)
    assert.equal(angles.order, 'YZX')
    root.rotation.copy(angles)
    root.position.set(0, 0.2, 0).applyQuaternion(root.quaternion)
    root.position.y += 0.82
    sample()
    return bones.flatMap((bone) => bone.matrixWorld.elements)
  }
  // La distancia angular entre cuaterniones evita confundir cambios de signo
  // o cruces de 180° en Euler con un salto de la articulación.
  const previous = bones.map(() => new Quaternion())
  const turn = new Quaternion()
  let fastest = { degrees: 0 }
  for (let frame = 0; frame <= steps; frame++) {
    poses.push(seek(frame))
    if (frame % 2 === 0) {
      const key = frame / 2
      assert(motor[key].every((v, i) => Math.abs(angles.toArray()[i] - v) < 1e-8))
      for (const [i, bone] of bones.entries()) {
        turn.copy(bone.quaternion).normalize()
        if (key > 0) {
          const degrees = MathUtils.radToDeg(previous[i].angleTo(turn))
          if (degrees > fastest.degrees) fastest = { degrees, name: bone.name, key }
          assert(degrees < 20, `${bone.name} giró ${degrees.toFixed(2)}° entre ${key - 1} y ${key}`)
        }
        previous[i].copy(turn)
      }
    }
    if (frame === 0) {
      assert(left().y > wrist.y + 0.01, 'La mano no baja hasta la cuerda')
      openHand = finger().distanceTo(left())
    }
    if (frame / steps < 0.24) continue
    if (!fingers) {
      closure = openHand - finger().distanceTo(left())
      assert(closure > 0.02, 'El jinete no cierra la mano al agarrarse')
      fingers = vertices.filter((v) => v.distanceTo(rope) < 0.045).map((v) => [v, v.clone()])
      assert(fingers.length >= 50, 'La malla de la mano no envuelve la cuerda')
    }
    error = Math.max(error, left().distanceTo(wrist))
    for (const [v, rest] of fingers) drift = Math.max(drift, v.distanceTo(rest))
    face.push(head())
    arm.push(right().sub(shoulder()))
  }
  // Visitar primero el final y volver al inicio con saltos en ambas direcciones.
  for (const t of [1, 0, 0.87, 0.32, 0.56, 0.12, 0.99, 0.24, 0]) {
    const frame = Math.round(t * steps)
    assert(
      seek(frame).every((v, i) => v === poses[frame][i]),
      'El rebobinado alteró la pose ' + frame,
    )
  }
  ride.dispose()
  const headRange = range(face),
    armRange = range(arm)
  console.log(root.name, {
    ...report(),
    muestras: steps + 1,
    cierreMm: mm(closure),
    muñecaMm: mm(error),
    derivaDedosMm: mm(drift),
    cabezaMm: mm(headRange),
    brazoLibreMm: mm(armRange),
    giroMáximo: `${fastest.degrees.toFixed(2)}° en ${fastest.name} al cuadro ${fastest.key}`,
  })
  assert(error < 0.001, 'La muñeca se separa del punto de agarre')
  assert(drift < 0.002, 'Los dedos se deslizan en la cuerda')
  assert(headRange > 0.08, 'La cabeza apenas se mueve respecto al asiento')
  assert(armRange > 0.2, 'El brazo libre apenas se mueve respecto al hombro')
}

await import('./probarfamilia.mjs')
{
  const file = 'gente'
  const bytes = readFileSync(new URL('../../public/3d/' + file + '.glb', import.meta.url))
  const data = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength)
  const gltf = await new GLTFLoader().parseAsync(data, '')
  const { scene } = gltf
  await checkGrip(gltf)
  checkRide(gltf)
  for (const name of ['Operador', 'Publico', 'Aficionado', 'Animadora']) checkStanding(gltf, name)
  let triangles = 0
  scene.traverse((part) => {
    if (part.isMesh) triangles += part.geometry.index.count / 3
  })
  console.log(file, triangles, bytes.length)
}
