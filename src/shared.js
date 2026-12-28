import {
  createIcons,
  ArrowUpRight,
  ArrowDown,
  ArrowUp,
  ArrowLeft,
  ArrowRight,
  Play,
  Pause,
  Rotate3d,
  RotateCcw,
  ZoomIn,
  ZoomOut,
  X,
  Menu,
} from 'lucide'
import { animate, stagger } from 'animejs'

export const reduce = matchMedia('(prefers-reduced-motion:reduce)').matches
const icons = {
  ArrowUpRight,
  ArrowDown,
  ArrowUp,
  ArrowLeft,
  ArrowRight,
  Play,
  Pause,
  Rotate3d,
  RotateCcw,
  ZoomIn,
  ZoomOut,
  X,
  Menu,
}
export const drawIcons = () =>
  createIcons({ icons, attrs: { 'stroke-width': 2.1, 'aria-hidden': 'true' } })
const faq = document.body.classList.contains('faq')
const home = faq ? './' : ''
const brand =
  '<a href="' +
  home +
  '#inicio" class="wordmark" aria-label="Bravío, inicio"><img width="70" height="55" alt="" src="./art/mark.svg"><span>Bravío</span></a>'
const nav =
  '<a href="' +
  home +
  '#toro">El toro</a><a href="' +
  home +
  '#eventos">Eventos</a><a href="' +
  home +
  '#accion">En acción</a><a href="./preguntas.html"' +
  (faq ? ' aria-current="page"' : '') +
  '>Preguntas</a>'
document.querySelector('#cabecera').innerHTML =
  brand +
  '<nav id="menu" aria-label="Principal">' +
  nav +
  '</nav>' +
  `
  <div class="header-tools">
    <button class="music" aria-label="Activar sonido" title="Activar sonido" aria-pressed="false">
      <span class="wave" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i></span>
    </button>
    <a class="ticket compact" href="${home}#cotizar">Cotizar <i data-lucide="arrow-up-right"></i></a>
    <button class="menu-toggle" aria-expanded="false" aria-controls="menu" aria-label="Abrir menú"><i data-lucide="menu"></i><i data-lucide="x"></i></button>
  </div>`
document.querySelector('#pie').innerHTML = `
  <div class="footer-heading">
    <div><span class="kicker">★ CDMX, México ★</span><p>¿Otra vuelta?</p></div>
    <a class="back-top" href="#inicio" aria-label="Volver arriba"><i data-lucide="arrow-up"></i></a>
  </div>
  <div class="footer-links"><nav aria-label="Pie de página">${nav}<a href="${home}#cotizar">Cotizar</a></nav>
    <a class="inline-link" target="_blank" rel="noopener" href="https://github.com/alexis01001415-oss/bravio-rodeo">Ver proyecto <i data-lucide="arrow-up-right"></i></a></div>
  <div class="signature inked" aria-hidden="true">Bravío</div>
  <div class="colophon"><b>★ Bravío Rodeo</b><span>Proyecto ficticio · Sin reservas ni cobros</span></div>`
drawIcons()
if (!reduce) {
  const signature = document.querySelector('.signature')
  signature.innerHTML = Array.from(
    signature.textContent,
    (c) => '<span style="display:inline-block">' + c + '</span>',
  ).join('')
  signature.addEventListener('pointerenter', () => {
    animate(signature.children, {
      y: ['0em', '-.075em', '0em'],
      rotate: [0, -4, 0],
      duration: 650,
      delay: stagger(60),
      ease: 'inOutQuad',
    })
  })
}
const toggle = document.querySelector('.menu-toggle')
function menu(open) {
  document.body.classList.toggle('menu-open', open)
  toggle.setAttribute('aria-expanded', String(open))
  toggle.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú')
  if (open && !reduce)
    animate('#menu a', { opacity: [0, 1], x: [-24, 0], duration: 390, delay: stagger(55) })
}
toggle.addEventListener('click', () => menu(!document.body.classList.contains('menu-open')))
document.addEventListener('click', (e) => {
  if (!toggle.contains(e.target)) menu(false)
})
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && document.body.classList.contains('menu-open')) {
    menu(false)
    toggle.focus()
  }
})

const music = document.querySelector('.music')
const song = new Audio()
song.loop = true
song.volume = 0.42
music.addEventListener('click', async () => {
  if (!song.src) song.src = './art/bravio.mp3'
  if (song.paused) {
    try {
      await song.play()
    } catch {
      music.title = 'Audio no disponible'
      return
    }
  } else song.pause()
  music.setAttribute('aria-pressed', String(!song.paused))
  music.title = song.paused ? 'Activar sonido' : 'Desactivar sonido'
  music.setAttribute('aria-label', music.title)
})
