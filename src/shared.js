import { createIcons, ArrowUpRight, ArrowUp, MoveHorizontal, X, Timer, Copy } from 'lucide'
import { animate, stagger } from 'animejs'
export const reduce = matchMedia('(prefers-reduced-motion:reduce)').matches
export const drawIcons = () =>
  createIcons({
    icons: { ArrowUpRight, ArrowUp, MoveHorizontal, X, Timer, Copy },
    attrs: { 'stroke-width': 2, 'aria-hidden': 'true' },
  })
const header = document.getElementById('cabecera'),
  nav = document.getElementById('menu'),
  toggle = document.querySelector('.menu-toggle')
nav
  .querySelectorAll('a')
  .forEach((el) => el.insertAdjacentHTML('beforeend', '<i data-lucide="arrow-up-right"></i>'))
drawIcons()
const syncHeader = () =>
  header.classList.toggle('scrolled', window.scrollY > window.innerHeight * 0.32)
window.addEventListener('scroll', syncHeader, { passive: true })
syncHeader()
let opening
function menu(open) {
  if (open === !nav.hidden) return
  nav.hidden = !open
  document.body.classList.toggle('menu-open', open)
  document.querySelectorAll('main,footer').forEach((el) => (el.inert = open))
  toggle.setAttribute('aria-expanded', String(open))
  toggle.setAttribute('aria-label', open ? 'Cerrar menú' : 'Menú')
  toggle.lastElementChild.textContent = open ? 'Cerrar' : 'Menú'
  if (open) {
    nav.scrollTop = 0
    if (!reduce) {
      opening?.cancel()
      opening = animate('.bento>*', {
        opacity: [0, 1],
        translateY: [30, 0],
        scale: [0.94, 1],
        duration: 480,
        ease: 'outQuart',
        delay: stagger(43),
      })
    }
  }
}
toggle.onclick = () => menu(nav.hidden)
header.addEventListener(
  'click',
  (e) => {
    if (e.target.closest('a,.challenge') || e.target === nav) {
      menu(false)
      if (e.target.closest('.challenge')) toggle.focus({ preventScroll: true })
    }
  },
  true,
)
document.addEventListener('keydown', (e) => {
  if (!nav.hidden && e.key === 'Escape') {
    menu(false)
    toggle.focus()
  }
})
const music = document.querySelector('.music')
const song = new Audio()
song.loop = true
song.volume = 0.42
music.onclick = async () => {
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
}
document.querySelectorAll('.ticket').forEach((btn) =>
  btn.addEventListener('pointerenter', (e) => {
    const r = btn.getBoundingClientRect()
    btn.style.setProperty(
      '--x',
      Math.min(0.72, Math.max(0.28, (e.clientX - r.x) / r.width)) * 100 + '%',
    )
  }),
)
