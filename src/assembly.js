import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { reduce } from './shared.js'
gsap.registerPlugin(ScrollTrigger)

const chapters = [
  [0, 'La bestia <br>por dentro.', 'Del primer tornillo al último giro.'],
  [
    1.52,
    'Puro <br>nervio.',
    'Un eje de acero, dos movimientos. El motor combina giros y balanceos para que no le agarres el modo.',
  ],
  [
    2.47,
    'Caer es <br>parte del plan.',
    'Los canales de aire y el borde elevado de la lona de PVC ayudan a amortiguar la caída. Tu orgullo va por su cuenta.',
  ],
  [
    3.55,
    'Cuernos <br>con estilo.',
    'Bajo la cubierta de pelo bicolor, un cuerpo acolchado se inclina sobre el eje. Aquí la única piel que se eriza es la tuya.',
  ],
  [
    4.29,
    'Agárrate <br>con ganas.',
    'Montura baja de cuero, costuras reforzadas y agarre de cuerda. El operador te enseña dónde sujetarte antes de arrancar.',
  ],
  [
    4.97,
    'Tú marcas <br>el ritmo.',
    'La consola permite ajustar el giro y parar la monta. Dos bocinas para que se oigan las porras. Y los gritos.',
  ],
]
const sequence = document.querySelector('.experience')
const stage = document.querySelector('.stage')
const cover = document.querySelector('.cover')
const assembly = document.querySelector('.assembly')
const holder = document.querySelector('.model')
const notes = document.querySelector('.annotation')
const hint = document.querySelector('.drag-note')
const landscape = cover.querySelector('.landscape')
const text = cover.querySelector('h1')
const promise = cover.querySelector('.promise')
let current = 0,
  p = 0,
  render
const mix = (a, b, t) => Math.min(1, Math.max(0, (t - a) / (b - a)))

function update(value) {
  p = value
  if (reduce) {
    p = 5.65
    current = chapters.length - 1
  } else {
    const intro = mix(0, 0.99, p)
    landscape.style.transform = 'scale(' + (1 + 0.32 * intro) + ')'
    text.style.transform = 'translate(-50%,' + -intro * 72 + '%)'
    promise.style.opacity = 1 - mix(0, 0.35, p)
    cover.style.opacity = 1 - mix(0.15, 0.88, p)
    cover.style.visibility = p > 0.91 ? 'hidden' : 'visible'
    assembly.style.pointerEvents = p > 0.72 ? 'auto' : 'none'
    holder.tabIndex = p > 0.72 && !holder.classList.contains('flat') ? 0 : -1
    assembly.style.setProperty('--shade', mix(3.03, 3.48, p) * (1 - mix(4.92, 5.29, p)))
    assembly.style.setProperty('--blue', 1 - mix(1.35, 2.4, p))
    assembly.style.setProperty('--grid', 1 - 0.86 * mix(1.3, 2.7, p))
    hint.style.opacity = mix(0.9, 1.06, p) * (1 - mix(1.29, 1.55, p)) + mix(5.24, 5.53, p)
    notes.style.opacity = mix(0.71, 1, p)
  }
  const n = chapters.findLastIndex(([pos]) => p >= pos)
  if (n !== current || reduce) {
    current = n
    notes.querySelector('h2').innerHTML = chapters[n][1]
    notes.querySelector('p').textContent = chapters[n][2]
    if (!reduce)
      gsap.fromTo(
        notes.children,
        { opacity: 0, y: 14 },
        { opacity: 1, y: 0, stagger: 0.065, duration: 0.37, ease: 'power2.out', overwrite: true },
      )
  }
  render?.(p)
}
if (reduce) {
  const list = document.createElement('div')
  list.className = 'assembly-notes'
  list.innerHTML = chapters
    .slice(1, -1)
    .map(
      ([, name, body]) =>
        '<div><h3>' + name.replace(' <br>', ' ') + '</h3><p>' + body + '</p></div>',
    )
    .join('')
  sequence.after(list)
  update(5.65)
} else {
  update(0)
  ScrollTrigger.create({
    trigger: sequence,
    start: 'top top',
    end: 'bottom bottom',
    onRefresh: (t) => update(5.65 * t.progress),
    onUpdate: (t) => update(5.65 * t.progress),
  })
}
function fallback() {
  holder.classList.add('flat')
  hint.hidden = true
  holder.innerHTML =
    '<img src="./3d/bravio.webp?v=2" alt="Vista del toro mecánico con cama de aire, consola y bocinas">'
  holder.removeAttribute('aria-label')
  holder.removeAttribute('tabindex')
}
const lazy = new IntersectionObserver(
  ([entry]) => {
    if (!entry.isIntersecting) return
    lazy.disconnect()
    if (!document.createElement('canvas').getContext('webgl2')) return fallback()
    import('./model.js')
      .then(async ({ createModel }) => {
        render = await createModel(holder, reduce)
        render(p)
      })
      .catch((e) => {
        console.warn('Vista de respaldo', e)
        fallback()
      })
  },
  { rootMargin: '450px' },
)
lazy.observe(document.querySelector('#toro'))
