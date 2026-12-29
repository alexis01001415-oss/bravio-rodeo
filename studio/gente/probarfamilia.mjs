// La prueba usa el clip final y el mismo reloj que el visor de Three.js.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Quaternion, Ray, Vector3 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { bindFamily } from '../../src/duet.js'

globalThis.self = globalThis
globalThis.createImageBitmap = async () => ({ width: 1, height: 1, close() {} })

const bytes = readFileSync(new URL('../../public/3d/familia.glb', import.meta.url))
const { scene, animations } = await new GLTFLoader().parseAsync(
  bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength),
  '',
)
assert.equal(animations.length, 1)
assert.equal(animations[0].name, 'Fiesta')
assert.equal(animations[0].duration, 3)
const animation = bindFamily(scene, animations)
const capture = (f) => {
  animation.pose(f / 72)
  scene.updateMatrixWorld(true)
}
capture(0)

function actor(name, side) {
  const rig = scene.getObjectByName(name)
  const wrist = rig.getObjectByName(name + '_' + side + '_Hand')
  const skins = rig.getObjectsByProperty('isSkinnedMesh', true)
  assert(wrist?.isBone && skins.length)
  const soles = []
  for (const mesh of skins) {
    for (let i = 0; i < mesh.geometry.attributes.position.count; i++) {
      const v = mesh.getVertexPosition(i, new Vector3()).applyMatrix4(mesh.matrixWorld)
      if (v.y < 0.05) soles.push({ v, mesh, i })
    }
  }
  assert(soles.length > 20 && Math.abs(Math.min(...soles.map(({ v }) => v.y))) < 1e-4)
  const joints = rig.getObjectsByProperty('isBone', true)
  const previous = joints.map((j) => j.quaternion.clone().normalize())
  const rotation = new Quaternion()
  const point = new Vector3()
  let slide = 0,
    speed = 0
  function check() {
    for (const { v, mesh, i } of soles) {
      mesh.getVertexPosition(i, point).applyMatrix4(mesh.matrixWorld)
      slide = Math.max(slide, v.distanceTo(point))
    }
    for (const [i, joint] of joints.entries()) {
      rotation.copy(joint.quaternion).normalize()
      speed = Math.max(speed, (previous[i].angleTo(rotation) * 180) / Math.PI)
      previous[i].copy(rotation)
    }
  }
  function hand() {
    const center = wrist.getWorldPosition(new Vector3())
    const vertices = [],
      triangles = []
    for (const part of skins) {
      const points = []
      for (let i = 0; i < part.geometry.attributes.position.count; i++) {
        const v = part.getVertexPosition(i, new Vector3()).applyMatrix4(part.matrixWorld)
        points.push(v)
        if (v.distanceTo(center) < 0.21 && v.y > center.y - 0.025) vertices.push(v)
      }
      const idx = part.geometry.index.array
      for (let i = 0; i < idx.length; i += 3) {
        const tri = [points[idx[i]], points[idx[i + 1]], points[idx[i + 2]]]
        if (tri.some((v) => v.distanceTo(center) < 0.21)) triangles.push(tri)
      }
    }
    return { center, vertices, triangles }
  }
  function report() {
    assert(slide < 0.001, name + ' desliza las suelas')
    assert(speed < 8, name + ' cambia de postura de golpe')
    console.log(name, { suelaMm: mm(slide), gradosPorMedioCuadro: +speed.toFixed(3) })
  }
  return { check, hand, report, wrist }
}

// Medir la separación en X entre vértices de una mano y triángulos de la
// otra. Un resultado negativo indica solape en la muestra proyectada.
function clearance(a, b, direction) {
  const ray = new Ray()
  ray.direction.set(direction, 0, 0)
  const hit = new Vector3()
  let minimum = Infinity,
    palm = Infinity
  for (const v of a.vertices) {
    ray.origin.copy(v)
    ray.origin.x -= direction * 0.4
    for (const [p, q, r] of b.triangles) {
      if (!ray.intersectTriangle(p, q, r, false, hit)) continue
      const delta = direction * (hit.x - v.x)
      minimum = Math.min(minimum, delta)
      const height = v.y - a.center.y
      if (height > 0.024 && height < 0.079) palm = Math.min(palm, delta)
    }
  }
  return { minimum, palm }
}

const mm = (value) => +(value * 1000).toFixed(4)
const boy = actor('Peque', 'L')
const mother = actor('Mama', 'R')
const pos = () => [boy, mother].map(({ wrist }) => wrist.getWorldPosition(new Vector3()))
const history = []
for (let i = 0; i <= 144; i++) {
  const f = i / 2
  capture(f)
  boy.check()
  mother.check()
  history.push(pos())
  if (f >= 55 && f <= 58) {
    const a = boy.hand(),
      b = mother.hand()
    const left = clearance(a, b, 1),
      right = clearance(b, a, -1)
    const gap = Math.min(left.minimum, right.minimum)
    const palm = Math.min(left.palm, right.palm)
    console.log(f, { distanciaMm: mm(gap), palmaMm: mm(palm) })
    assert(gap >= 0, 'Las manos se atraviesan al chocar')
    if (f >= 56 && f <= 57) assert(palm < 0.001, 'Falta el contacto entre palmas')
    if (f === 55 || f === 58) assert(gap > 0, 'El contacto se prolonga sin un rebote')
  }
}
boy.report()
mother.report()
for (const i of [113, 0, 92, 114, 144, 90, 113, 42]) {
  capture(i / 2)
  assert.deepEqual(pos(), history[i], 'El desplazamiento inverso altera el choque de manos')
}
animation.dispose()
