import { resource } from './intro.js'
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
const cover = document.querySelector('.cover')
const assembly = document.querySelector('.assembly')
const holder = document.querySelector('.model')
const notes = document.querySelector('.annotation')
const hint = document.querySelector('.drag-note')
let current = 0,
  p = 0,
  render
const mix = (a, b, t) => Math.min(1, Math.max(0, (t - a) / (b - a)))

function update(value) {
  p = value
  if (reduce) {
    p = 5.65
    current = chapters.length - 1
    assembly.classList.add('last')
  } else {
    const intro = mix(0, 0.48, p)
    cover.style.transform = 'translateY(' + -intro * 14 + '%) scale(' + (1 + intro * 0.18) + ')'
    cover.style.opacity = 1 - mix(0.03, 0.36, p)
    cover.style.visibility = p > 0.38 ? 'hidden' : 'visible'
    const threshold = Math.max(1 - mix(0.075, 0.45, p), mix(5.08, 5.55, p))
    assembly.style.setProperty('--paper-light', threshold > 0 ? 1 : 0)
    assembly.style.setProperty('--iris', threshold * 91 + 'vmax')
    assembly.classList.toggle('last', p > 5.275)
    if (holder.classList.contains('flat')) assembly.style.setProperty('--kit', mix(0.22, 0.45, p))
    holder.tabIndex = holder.classList.contains('flat') ? -1 : 0
    assembly.style.setProperty('--shade', mix(3.03, 3.48, p) * (1 - mix(5.125, 5.28, p)))
    assembly.style.setProperty('--blue', 1 - mix(1.35, 2.4, p))
    assembly.style.setProperty('--grid', 1 - 0.86 * mix(1.3, 2.7, p))
    hint.style.opacity = mix(0.9, 1.06, p) * (1 - mix(1.29, 1.55, p)) + mix(5.24, 5.53, p)
    notes.style.opacity = mix(0.825, 1, p)
  }
  const n = chapters.findLastIndex(([pos]) => p >= pos)
  if (n !== current || reduce) {
    current = n
    notes.querySelector('h2').innerHTML = chapters[n][1].replace(
      /(por dentro|nervio|del plan|con estilo|con ganas|el ritmo)/,
      '<span>$1</span>',
    )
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
  const travel = (t) => {
    const y = 6.65 * t.progress
    update(y < 2 ? y / 2 : y - 1)
  }
  ScrollTrigger.create({
    trigger: sequence,
    start: 'top top',
    end: 'bottom bottom',
    onRefresh: travel,
    onUpdate: travel,
  })
}
function fallback() {
  holder.classList.add('flat')
  assembly.style.setProperty('--kit', mix(0.22, 0.45, p))
  hint.hidden = true
  holder.innerHTML =
    '<img src="./3d/bravio.webp?v=2" alt="Vista del toro mecánico con cama de aire, consola y bocinas">'
  holder.removeAttribute('aria-label')
  holder.removeAttribute('tabindex')
}
// El modelo de portada se solicita de inmediato y se dibuja antes de salir del preloader.
async function boot() {
  resource(0.04)
  if (!document.createElement('canvas').getContext('webgl2')) {
    fallback()
    resource(1)
    return
  }
  try {
    const { createModel } = await import('./model.js')
    resource(0.14)
    render = await createModel(
      holder,
      reduce,
      (value) => resource(0.14 + 0.75 * value),
      () => resource(1),
    )
    render(p)
    if (location.hash && location.hash !== '#inicio') resource(1)
  } catch (error) {
    console.warn('Vista de respaldo', error)
    fallback()
    resource(1)
  }
}
boot()
