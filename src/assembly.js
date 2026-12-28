import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { gsap } from 'gsap'
import { reduce } from './shared.js'
gsap.registerPlugin(ScrollTrigger)

const steps = [
  [
    'Plano general',
    reduce
      ? 'Gira el modelo y usa las flechas para ver cómo se arma pieza por pieza.'
      : 'Gira el modelo y descubre el equipo que llega a tu evento. Baja para verlo armarse pieza por pieza.',
  ],
  [
    'Base y motor',
    'La base de acero sostiene el mecanismo de giro y balanceo. El operador combina ambos movimientos para cambiar el reto.',
  ],
  [
    'Cama inflable',
    'Un ruedo de lona de PVC con borde elevado rodea la base. El piso de aire amortigua la caída al terminar el turno.',
  ],
  [
    'Cuerpo del toro',
    'Del hocico al paliacate, Bravío viste la pista de rodeo. El cuerpo acolchado se inclina y gira sobre el eje central.',
  ],
  [
    'La montura',
    'El cuero texturizado, los herrajes y el agarre de cuerda le dan el toque vaquero. El operador te muestra cómo sujetarte.',
  ],
  [
    'Control y sonido',
    'La consola permite ajustar la intensidad y parar el toro. Dos bocinas se encargan de que las porras se oigan en toda la fiesta.',
  ],
]
const last = steps.length - 1
const section = document.getElementById('toro')
const holder = section.querySelector('.model')
const notes = section.querySelector('.annotation')
const dots = section.querySelector('.steps')
const [prev, next] = section.querySelectorAll('.assembly-nav>button')
let current = -1,
  progress = 0,
  render
steps.forEach(([label], index) => {
  const btn = document.createElement('button')
  btn.type = 'button'
  btn.setAttribute('aria-label', 'Ver ' + label.toLowerCase())
  btn.addEventListener('click', () => go(index))
  dots.append(btn)
})
function go(index) {
  const n = Math.max(0, Math.min(index, last))
  const height = section.offsetHeight - section.firstElementChild.offsetHeight
  if (reduce) update(n)
  else window.scrollTo({ top: section.offsetTop + (n * height) / last, behavior: 'smooth' })
}
prev.onclick = () => go(current - 1)
next.onclick = () => go(current + 1)
function update(p) {
  progress = p
  const n = Math.round(p)
  if (n !== current) {
    current = n
    notes.querySelector('h3').textContent = steps[n][0]
    notes.querySelector('p').textContent = steps[n][1]
    notes.querySelector('.step-meta').textContent = '0' + (n + 1) + ' / 0' + steps.length
    Array.from(dots.children).forEach((b, i) => b.setAttribute('aria-current', String(i === n)))
    prev.disabled = n === 0
    next.disabled = n === last
  }
  if (render) render(p)
}
update(0)
if (!reduce)
  ScrollTrigger.create({
    trigger: section,
    start: 'top top',
    end: () => '+=' + (section.offsetHeight - section.firstElementChild.offsetHeight),
    onUpdate: (t) => update(t.progress * last),
    onRefresh: (t) => update(t.progress * last),
  })
function fallback() {
  steps[0][1] =
    'Explora las piezas del equipo con las flechas o desplázate para conocer el montaje.'
  if (current === 0) notes.querySelector('p').textContent = steps[0][1]
  holder.classList.add('no-webgl')
  holder.innerHTML =
    '<img src="./3d/bravio.webp" alt="Vista del toro mecánico con el inflable, la consola y dos bocinas"><span class="model-status">Vista estática · 3D requiere WebGL 2</span>'
  holder.removeAttribute('tabindex')
  holder.removeAttribute('aria-label')
}
const lazy = new IntersectionObserver(
  (entries) => {
    if (!entries[0].isIntersecting) return
    lazy.disconnect()
    if (!document.createElement('canvas').getContext('webgl2')) return fallback()
    import('./model.js')
      .then(async ({ createModel }) => {
        render = await createModel(holder, reduce)
        render(progress)
      })
      .catch((e) => {
        console.warn('Vista de respaldo', e)
        fallback()
      })
  },
  { rootMargin: '650px' },
)
lazy.observe(section)
