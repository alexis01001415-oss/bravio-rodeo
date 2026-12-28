import { gsap } from 'gsap'
import { reduce } from './shared.js'
const html = document.documentElement
const active = html.classList.contains('loading')
const badge = document.querySelector('.emblem')
const bull = badge.querySelector('.skull-mark')
let fire
function llamarada() {
  fire?.kill()
  fire = gsap
    .timeline()
    .fromTo(
      bull,
      { rotate: -6, scale: 0.94 },
      { rotate: 0, scale: 1.12, duration: 0.34, ease: 'back.out(2)' },
    )
    .fromTo(
      '.flares',
      { opacity: 0, scaleY: 0.01 },
      { opacity: 1, scaleY: 1, duration: 0.27, ease: 'power2.out' },
      0.08,
    )
    .to('.flares', { scaleY: 0.73, scaleX: 1.12, repeat: 5, yoyo: true, duration: 0.095 }, 0.32)
    .fromTo('.sparks', { opacity: 1, y: 0 }, { opacity: 0, y: 10, repeat: 2, duration: 0.31 }, 0.2)
    .to('.flares', { scaleY: 0.1, opacity: 0, duration: 0.21 }, 0.95)
    .to(bull, { scale: 1, duration: 0.33 }, 0.88)
}
if (!reduce) {
  for (const name of ['pointerenter', 'pointerdown'])
    badge.addEventListener(name, () => {
      if (!html.classList.contains('loading')) llamarada()
    })
  badge.addEventListener('focus', () => {
    if (badge.matches(':focus-visible')) llamarada()
  })
}
let target = 0,
  done = false,
  progress = 0,
  engine = 0
const number = document.querySelector('.load-value')
const line = document.querySelector('.load-rail i')
const paths = badge.querySelectorAll('path.skull, .wordmark path')
const draw = gsap.timeline({ paused: true })
function finish() {
  if (done) return
  done = true
  clearTimeout(window.introFailSafe)
  gsap.ticker.remove(counter)
  const tl = gsap.timeline({
    onComplete: () => {
      html.classList.remove('loading', 'unveil')
      gsap.set(
        '.emblem,.prelude,.skull,.wordmark path,.load-status,.playbill > p,.opening,.horn-type,.punchline,.model,.menu-toggle,.tools',
        { clearProps: 'all' },
      )
    },
  })
  html.classList.add('unveil')
  tl.to('.load-status', { y: 18, opacity: 0, duration: 0.25 })
    .to('.prelude', { opacity: 0, duration: 0.67, ease: 'power2.inOut' }, 0.09)
    .to(badge, { y: 0, scale: 1, color: '#28190f', duration: 0.95, ease: 'power3.inOut' }, 0.04)
    .fromTo(
      '.horn-type',
      { scale: 0.69, opacity: 0, yPercent: 32 },
      { opacity: 1, scale: 1, yPercent: 0, duration: 0.82, ease: 'power3.out' },
      0.43,
    )
    .fromTo(
      '.model',
      { scale: 0.75, opacity: 0, yPercent: 14 },
      { scale: 1, yPercent: 0, opacity: 1, duration: 0.85, ease: 'power3.out' },
      0.45,
    )
    .fromTo(
      '.opening,.punchline,.playbill > p,.menu-toggle,.tools',
      { opacity: 0, y: 17 },
      { opacity: 1, y: 0, stagger: 0.046, duration: 0.48, ease: 'power3.out' },
      0.68,
    )
}
function counter() {
  if (!html.classList.contains('loading')) {
    gsap.ticker.remove(counter)
    return
  }
  const dt = Math.min(3, gsap.ticker.deltaRatio())
  progress = Math.min(target, progress + dt * 1.88)
  const percent = Math.floor(progress)
  number.textContent = percent + '%'
  line.style.transform = 'scaleX(' + progress / 100 + ')'
  if (percent === 100 && draw.progress() === 1) finish()
}
export function resource(value) {
  engine = Math.max(engine, value)
  target = Math.min(100, Math.floor(engine * 90) + font)
}
let font = 0
if (active) {
  const pos = badge.getBoundingClientRect()
  gsap.set(badge, {
    y: innerHeight * 0.46 - pos.top - pos.height * 0.5,
    scale: Math.min((innerWidth * 0.66) / pos.width, (innerHeight * 0.42) / pos.height, 5.7),
  })
  for (const path of paths) {
    const length = path.getTotalLength()
    gsap.set(path, {
      stroke: 'currentColor',
      strokeWidth: path.classList.contains('skull') ? 1.1 : 5,
      strokeDasharray: length,
      strokeDashoffset: length,
      fillOpacity: 0,
    })
  }
  draw
    .to(paths, { strokeDashoffset: 0, stagger: 0.074, duration: 0.61, ease: 'power1.inOut' })
    .to(paths, { fillOpacity: 1, stagger: 0.066, duration: 0.35 }, 0.39)
    .call(llamarada, [], 0.63)
    .play()
  gsap.ticker.add(counter)
  Promise.allSettled([document.fonts.ready, document.querySelector('.horn-type').decode()]).then(
    () => {
      font = 10
      resource(engine)
    },
  )
  // En redes lentas el primer encuadre está disponible como póster. El GLB
  // termina de cargar en segundo plano y sustituye la imagen en el mismo espacio.
  const poster = new Image()
  poster.src = './3d/portada.webp'
  setTimeout(async () => {
    if (done) return
    try {
      await poster.decode()
      resource(1)
    } catch {
      /* Sigue en curso la carga principal. */
    }
  }, 4800)
}
