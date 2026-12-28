// Verifica el gesto de todos los materiales y busca deslizamientos con el GLB publicado.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

for (const file of ['gente', 'familia']) {
  const url = new URL('../../public/3d/' + file + '.glb', import.meta.url)
  const bytes = readFileSync(fileURLToPath(url))
  const end = 20 + bytes.readUInt32LE(12)
  const gltf = JSON.parse(bytes.subarray(20, end).toString())
  const read = (index) => {
    const attr = gltf.accessors[index]
    assert.equal(attr.type, 'VEC3')
    assert.equal(attr.componentType, 5126)
    const offset = (accessor) => {
      const view = gltf.bufferViews[accessor.bufferView]
      assert(!view.byteStride)
      return bytes.byteOffset + end + 8 + (view.byteOffset || 0) + (accessor.byteOffset || 0)
    }
    const data =
      attr.bufferView === undefined
        ? new Float32Array(3 * attr.count)
        : new Float32Array(bytes.buffer, offset(attr), 3 * attr.count)
    if (attr.sparse) {
      const { indices, values, count } = attr.sparse
      const Type = { 5121: Uint8Array, 5123: Uint16Array, 5125: Uint32Array }[indices.componentType]
      const ids = new Type(bytes.buffer, offset(indices), count)
      const sparse = new Float32Array(bytes.buffer, offset(values), count * 3)
      for (let n = 0; n < count; n++) data.set(sparse.subarray(n * 3, n * 3 + 3), ids[n] * 3)
    }
    return data
  }
  let triangles = 0
  for (const mesh of gltf.meshes) {
    const actor = mesh.name
    const seams = new Map()
    const vertices = []
    const index = mesh.extras.targetNames.indexOf('Gesto')
    assert(index >= 0)
    let maxSlide = 0,
      maxGap = 0,
      pairs = 0
    for (const primitive of mesh.primitives) {
      triangles += gltf.accessors[primitive.indices].count / 3
      const base = read(primitive.attributes.POSITION)
      const goal = read(primitive.targets[index].POSITION)
      assert.equal(base.length, goal.length)
      for (let i = 0; i < base.length; i += 3) {
        const p = base.subarray(i, i + 3),
          d = goal.subarray(i, i + 3)
        assert(p.every(Number.isFinite) && d.every(Number.isFinite))
        const id = p.join('/')
        if (seams.has(id)) {
          const { material, delta } = seams.get(id)
          if (material !== primitive.material) {
            pairs++
            maxGap = Math.max(maxGap, Math.hypot(d[0] - delta[0], d[1] - delta[1], d[2] - delta[2]))
          }
        } else seams.set(id, { delta: d, material: primitive.material })
        if (actor !== 'Jinete' && p[1] < 0.079) maxSlide = Math.max(maxSlide, Math.hypot(...d))
        vertices.push([p, d])
      }
    }
    // Muestreo de todas las alturas del gesto con el mismo peso para cada pieza del personaje.
    let minY = Infinity,
      maxY = -Infinity
    for (let frame = 0; frame < 144; frame++) {
      let floor = Infinity
      for (const [p, d] of vertices) floor = Math.min(floor, p[1] + d[1] * (frame / 143))
      minY = Math.min(minY, floor)
      maxY = Math.max(maxY, floor)
    }
    // La posición de cada vértice varía linealmente. Si dos vértices coinciden en
    // la base, su diferencia máxima se alcanza al aplicar el 100% del gesto.
    assert(pairs > 0, actor + ' sin costuras compartidas entre materiales')
    assert(maxGap < 0.00001, actor + ' tiene una abertura mayor de 0.01 mm')
    assert(maxSlide < 0.0001, actor + ' desliza las suelas')
    assert(maxY - minY < 0.0001, actor + ' pierde altura estable')
    if (actor !== 'Jinete')
      assert(Math.abs(minY) < 0.0001, actor + ' pierde el contacto con el suelo')
    console.log(actor, {
      pares: pairs,
      aperturaMm: +(maxGap * 1000).toFixed(6),
      suelaMm: maxSlide * 1000,
      minY,
      maxY,
    })
  }
  console.log(file, triangles, bytes.length)
}
