// Pruebas de continuidad y reversibilidad sin GPU ni servidor.
import assert from 'node:assert/strict'
import {
  pose,
  stops,
  progressAt,
  albumPosition,
  filmTime,
  filmSpan,
  scrollSpan,
} from '../src/camera-rail.mjs'

const initial = [-1.223, 0.065, 2.37, 1.27, 1.379, -0.76, 0, 34, 0]
assert.equal(initial.length, pose(0).length)
initial.forEach((v, k) => assert(Math.abs(v - pose(0)[k]) < 1e-9))
const delta = 1e-6
const previous = []
const out = []
// La óptica se acerca a menos de un metro sólo en el plano de la cuerda.
const cameraAt = (t) => progressAt(filmTime(t))
const lastFrame = Math.round((scrollSpan + 0.49) * 1000)
assert(Math.abs(filmTime(scrollSpan) - filmSpan) < 1e-10)
assert(Math.abs(filmTime(8.13) - 7.79) < 0.01)
let speed = 0
for (let i = 0; i <= lastFrame; ++i) {
  const t = i / 1000
  const p = cameraAt(t)
  const v = pose(p, out)
  assert(v.every(Number.isFinite))
  if (i > 0) assert(p > cameraAt(t - 0.001))
  const macro = p > 6.68 && p < 6.95
  assert(v[2] > (macro ? 0.68 : 1) && v[3] > (macro ? 0.53 : 1))
  assert(v[7] > 18 && v[7] < 35)
  assert(Math.abs(v[8]) < 3)
  if (i > 0) speed = Math.max(speed, Math.abs(v[0] - previous[i - 1][0]) * 1000)
  previous.push([...v])
}
assert(speed < 6, 'El giro supera el límite de desplazamiento angular')
for (let i = lastFrame; i >= 0; i--) assert.deepEqual(pose(cameraAt(i / 1000), out), previous[i])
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
