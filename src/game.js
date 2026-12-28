import { animate } from 'animejs'
import { reduce } from './shared.js'

const dialog = document.getElementById('juego')
const output = dialog.querySelector('output')
const status = dialog.querySelector('.result')
const start = dialog.querySelector('.game-start')
let since, task
function reset() {
  since = 0
  cancelAnimationFrame(task)
  output.value = '0.00'
  status.textContent = '¿Listo para la monta?'
  start.textContent = 'Iniciar reto'
}
document.querySelectorAll('.challenge').forEach((button) =>
  button.addEventListener('click', () => {
    reset()
    dialog.showModal()
    start.focus({ preventScroll: true })
    if (!reduce)
      animate(dialog, { scale: [0.82, 1], rotate: [-5, 0], duration: 520, ease: 'outBack' })
  }),
)
dialog.querySelector('.game-close').addEventListener('click', () => dialog.close())
dialog.addEventListener('close', reset)
dialog.addEventListener('click', (e) => {
  const b = dialog.getBoundingClientRect()
  if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom) {
    if (e.target === dialog) dialog.close()
  }
})
function finish() {
  cancelAnimationFrame(task)
  const t = Number(((performance.now() - since) / 1000).toFixed(2))
  const error = Math.abs(8 - t)
  output.value = t.toFixed(2)
  status.textContent =
    error <= 0.05
      ? '¡Campeón del rodeo!'
      : error < 0.25
        ? '¡Por un pelo! A ' + error.toFixed(2) + ' s del récord.'
        : (t > 8 ? 'Te pasaste por ' : 'Te faltaron ') + error.toFixed(2) + ' s.'
  start.textContent = 'Otra vuelta'
  since = 0
}
function frame() {
  const elapsed = (performance.now() - since) / 1000
  if (elapsed >= 30) return finish()
  output.value = elapsed >= 3 ? '?.??' : elapsed.toFixed(2)
  task = requestAnimationFrame(frame)
}
start.addEventListener('click', () => {
  if (since) return finish()
  status.textContent = 'Detén el reloj a los 8 segundos'
  start.textContent = '¡Parar!'
  since = performance.now()
  task = requestAnimationFrame(frame)
})
