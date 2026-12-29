// Comprueba los archivos que se publican y la unión del motor en los dos sentidos.
import assert from 'node:assert/strict'
import { readdir, readFile } from 'node:fs/promises'
import { Euler, Quaternion, Vector3 } from 'three'
import { drive } from '../src/model.js'

const dir = new URL('../public/3d/', import.meta.url)
async function model(name) {
  const b = await readFile(new URL(name, dir))
  assert.equal(b.toString('utf8', 0, 4), 'glTF')
  assert.equal(b.readUInt32LE(8), b.length)
  const json = JSON.parse(b.toString('utf8', 20, 20 + b.readUInt32LE(12)))
  assert(json.extensionsRequired.includes('EXT_meshopt_compression'))
  return json
}
assert.deepEqual((await readdir(dir)).filter((f) => f.endsWith('.glb')).sort(), [
  'bravio.glb',
  'mano.glb',
])
const [kit, hand] = await Promise.all(['bravio.glb', 'mano.glb'].map(model))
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
const indices = hand.skins[0].joints
const bones = indices.map((i) => hand.nodes[i].name)
assert(bones.includes('wrist.R'))
for (let i = 1; i <= 5; i++)
  for (let k = 1; k <= 3; k++) assert(bones.includes('finger' + i + '-' + k + '.R'))
assert(
  hand.meshes.some((mesh) => mesh.primitives.some((p) => p.attributes.WEIGHTS_0 !== undefined)),
)
const channels = hand.animations[0].channels
assert(
  channels.some(
    (c) => hand.nodes[c.target.node].name.startsWith('finger2-') && c.target.path === 'rotation',
  ),
)

const axis = new Euler()
const at = (p, t = 0) => new Quaternion().setFromEuler(drive(p, t, axis))
const steps = []
const identity = new Quaternion()
const offsets = new Vector3()
let rotation = 0
for (let i = 6000; i <= 8450; i++) {
  const q = at(i / 1000)
  if (steps.length) assert(q.angleTo(steps.at(-1)) < 0.022, 'Salto en el eje al avanzar')
  assert(Math.abs(offsets.set(0, 0.2, 0).applyQuaternion(q).length() - 0.2) < 1e-9)
  rotation = Math.max(rotation, q.angleTo(identity))
  steps.push(q)
}
assert(rotation > 0.75)
assert(identity.angleTo(steps.at(-1)) < 1e-7)
for (let i = 8450; i >= 6000; i--) assert.deepEqual(at(i / 1000, 467), steps[i - 6000])
console.log(
  'Equipo completo, mano articulada de ' +
    bones.length +
    ' huesos y ' +
    steps.length +
    ' posiciones reversibles del motor.',
)
