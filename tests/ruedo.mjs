// Comprueba los archivos que se publican y la unión del motor en los dos sentidos.
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { Euler, Quaternion, Vector3 } from 'three'
import { drive } from '../src/model.js'

const dir = new URL('../public/3d/', import.meta.url)
async function model(name) {
  const b = await readFile(new URL(name, dir))
  assert.equal(b.toString('utf8', 0, 4), 'glTF')
  assert.equal(b.readUInt32LE(4), 2)
  assert.equal(b.readUInt32LE(8), b.length)
  assert(b.length <= 2300000, 'El modelo supera los 2,3 MB')
  const json = JSON.parse(b.toString('utf8', 20, 20 + b.readUInt32LE(12)))
  assert(json.extensionsRequired.includes('EXT_meshopt_compression'))
  return json
}
const kit = await model('bravio.glb')
const names = kit.nodes.map((node) => node.name).filter(Boolean)
assert.deepEqual(names.sort(), [
  'BocinaL',
  'BocinaR',
  'Cabezal',
  'Control',
  'Inflable',
  'Montura',
  'Motor',
  'Rotor',
  'Toro',
])
const parts = Object.fromEntries(kit.nodes.map((n) => [n.name, n]))
assert.deepEqual(parts.Motor.children.map((i) => kit.nodes[i].name).sort(), ['Cabezal', 'Rotor'])
const y = (name) => parts[name].translation?.[1] ?? 0
assert(Math.abs(y('Cabezal') - 0.82) < 1e-6)
const offset = y('Toro') - y('Cabezal')
assert(Math.abs(offset - 0.2) < 1e-6)
assert.deepEqual(parts.Toro.translation, parts.Montura.translation)

// Límites locales del GLB antes de aplicar la animación de armado.
let triangles = 0
const bounds = {}
for (const name of names) {
  const { primitives } = kit.meshes[parts[name].mesh]
  assert(primitives.length)
  const positions = primitives.map((p) => {
    const count = kit.accessors[p.indices].count
    assert(count > 0 && count % 3 === 0)
    triangles += count / 3
    return kit.accessors[p.attributes.POSITION]
  })
  const lo = [0, 1, 2].map((axis) => Math.min(...positions.map((p) => p.min[axis])))
  const hi = [0, 1, 2].map((axis) => Math.max(...positions.map((p) => p.max[axis])))
  bounds[name] = { lo, hi }
}
assert(triangles <= 200000, 'El modelo supera los 200 000 triángulos')
const { Motor, Rotor, Inflable, Control, BocinaL, BocinaR } = bounds
assert(Math.abs(Motor.lo[1]) < 0.001, 'El chasis debe descansar sobre el suelo')
for (const axis of [0, 2]) {
  const width = Motor.hi[axis] - Motor.lo[axis]
  assert(width > 0.95 && width < 1.12, 'Cambió el tamaño del patín de acero')
}
assert(Math.abs(Motor.hi[1] - Rotor.lo[1]) < 0.01, 'El eje debe encajar sobre la caja')
assert(y('Cabezal') > Rotor.lo[1] && y('Cabezal') < Rotor.hi[1])
// El extremo de cada cable se oculta bajo la cama. La caja queda al exterior.
const centerX = (part) => (part.lo[0] + part.hi[0]) / 2
assert(centerX(BocinaL) < Inflable.lo[0])
assert(centerX(BocinaR) > Inflable.hi[0])
assert(centerX(Control) > Inflable.hi[0])

const axis = new Euler()
const at = (p, t = 0) => new Quaternion().setFromEuler(drive(p, t, axis))
const steps = []
const identity = new Quaternion()
const offsets = new Vector3()
let rotation = 0
for (let i = 6000; i <= 8450; i++) {
  const q = at(i / 1000)
  if (steps.length) assert(q.angleTo(steps.at(-1)) < 0.022, 'Salto en el eje al avanzar')
  assert(Math.abs(offsets.set(0, offset, 0).applyQuaternion(q).length() - offset) < 1e-9)
  rotation = Math.max(rotation, q.angleTo(identity))
  steps.push(q)
}
assert(rotation > 0.75)
assert(identity.angleTo(steps.at(-1)) < 1e-7)
for (let i = 8450; i >= 6000; i--) assert.deepEqual(at(i / 1000, 467), steps[i - 6000])
console.log(`Equipo de ${names.length} piezas, ${triangles} triángulos y ${steps.length} posiciones reversibles del motor.`)
