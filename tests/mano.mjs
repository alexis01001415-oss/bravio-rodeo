// Prueba el archivo publicado con el mismo decodificador y animador que la escena.
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { AnimationMixer, Texture, Vector3 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'

const file = await readFile(new URL('../public/3d/mano.glb', import.meta.url))
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
// La geometría puede evaluarse en Node sin decodificar imágenes ni abrir WebGL.
loader.register(() => ({ name: 'SinGPU', loadTexture: () => Promise.resolve(new Texture()) }))
const { scene, animations } = await loader.parseAsync(
  file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength),
  '',
)
const mesh = scene.getObjectByName('Palma')
assert(mesh?.isSkinnedMesh)
const { position, skinWeight, skinIndex } = mesh.geometry.attributes
const bones = mesh.skeleton.bones
assert.equal(bones.length, 21)
const mixer = new AnimationMixer(scene)
const clip = animations.find((a) => a.name === 'Tocar')
assert(clip?.duration > 0)
const pose = mixer.clipAction(clip).play()
pose.paused = true
const point = new Vector3()
let maxZ = 0,
  maxXY = 0
const atPress = new Map()
for (const frame of [...Array.from({ length: 33 }, (_, i) => i), 16, 0]) {
  pose.time = (clip.duration * frame) / 32
  mixer.update(0)
  scene.updateMatrixWorld(true)
  let tip = -1,
    minZ = Infinity
  for (let i = 0; i < position.count; i++) {
    mesh.getVertexPosition(i, point)
    if (point.z < minZ) {
      minZ = point.z
      tip = i
    }
  }
  const { x, y, z } = mesh.getVertexPosition(tip, point).multiplyScalar(1000)
  assert.equal(
    bones[skinIndex.getX(tip)].name,
    'finger2-3R',
    'Solo la yema del índice puede tocar el cristal',
  )
  assert(skinWeight.getX(tip) > 0.9)
  assert(Math.abs(z) < 0.25, 'El dedo se separa del plano de contacto')
  assert(Math.hypot(x, y) < 1.5, 'La yema se sale del centro del gesto')
  maxZ = Math.max(maxZ, Math.abs(z))
  if (frame >= 16) maxXY = Math.max(maxXY, Math.hypot(x, y))
  if (frame === 0 || frame === 16) {
    const q = bones.find((b) => b.name === 'finger2-3R').quaternion
    if (atPress.has(frame)) assert(atPress.get(frame).equals(q), 'El gesto no es reversible')
    else atPress.set(frame, q.clone())
  }
}
assert(
  atPress.get(0).normalize().angleTo(atPress.get(16).normalize()) > 0.075,
  'La última falange permanece inmóvil',
)
console.log(
  `33 poses. Desviación máxima respecto al cristal ${maxZ.toFixed(2)} mm. Desvío máximo al deslizar ${maxXY.toFixed(2)} mm.`,
)
