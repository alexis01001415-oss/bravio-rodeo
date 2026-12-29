// Pruebas de continuidad y reversibilidad sin GPU ni servidor.
import assert from 'node:assert/strict'
import { pose, stops, progressAt, albumPosition } from '../src/camera-rail.mjs'

const initial = [-0.73, 0.174, 3.04, 3.99, 1.11, -0.17, 0, 26, 0]
assert.equal(initial.length, pose(0).length)
initial.forEach((v, k) => assert(Math.abs(v - pose(0)[k]) < 1e-9))
const delta = 1e-6
const previous = []
const out = []
let speed = 0
for (let i = 0; i <= 9940; ++i) {
  const t = i / 1000
  const p = progressAt(t)
  const v = pose(p, out)
  assert(v.every(Number.isFinite))
  assert(v[2] > 1 && v[3] > 1 && v[7] > 18 && v[7] < 35)
  assert(Math.abs(v[8]) < 3)
  if (i > 0) speed = Math.max(speed, Math.abs(v[0] - previous[i - 1][0]) * 1000)
  previous.push([...v])
}
assert(speed < 6, 'El giro supera el límite de desplazamiento angular')
for (let i = 9940; i >= 0; i--) assert.deepEqual(pose(progressAt(i / 1000), out), previous[i])
// Ni el objetivo, ni la óptica, ni la velocidad angular saltan al cambiar de plano.
for (const t of stops.slice(1, -1)) {
  const a = pose(t - delta),
    b = pose(t),
    c = pose(t + delta)
  b.forEach((v, k) => {
    const left = (v - a[k]) / delta,
      right = (c[k] - v) / delta
    assert(Math.abs(left - right) < 0.002, 'Cambio brusco en ' + t + ', canal ' + k)
  })
}
for (const t of [1.8, 2.2]) {
  assert(Math.abs(progressAt(t - delta) + progressAt(t + delta) - 2 * progressAt(t)) < 1e-10)
}
// Un salto con la rueda puede adelantar el álbum respecto al montaje.
for (const exit of [0, 0.5, 1]) {
  let last = 8.2
  for (let i = 8200; i <= 8450; i++) {
    const next = albumPosition(i / 1000, exit)
    assert(next >= last && next - last < 0.004)
    last = next
  }
  assert(Math.abs(last - (8.45 + exit * 0.49)) < 1e-9)
}
console.log(
  stops.length + ' posiciones continuas, ' + previous.length + ' muestras de ida y vuelta',
)
