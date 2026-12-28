import { reduce } from './shared.js'
import './game.js'
import './assembly.js'
import './motion.js'
import { initCotizador } from './cotizador.js'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)
initCotizador()
const ticker = [
  'Montaje incluido',
  'Operador en vivo',
  'Cama inflable',
  'Sonido incluido',
  'Fiestas familiares',
  'Eventos corporativos',
  'Fiestas infantiles',
]
document.querySelector('.ticker div').innerHTML = (
  '<span>' +
  ticker.map((text) => '<b>★</b>' + text).join('') +
  '</span>'
).repeat(2)

if (!reduce) {
  gsap.from('.hero-copy>*', {
    y: 21,
    opacity: 0,
    duration: 0.65,
    stagger: 0.09,
    ease: 'power3.out',
    clearProps: 'transform,opacity',
  })
  gsap.from('.hero-art img', {
    rotate: 4,
    scale: 0.92,
    duration: 1.05,
    ease: 'power3.out',
    clearProps: 'transform',
  })
  gsap.from('.challenge svg', {
    rotate: -48,
    scale: 0.65,
    duration: 0.9,
    delay: 0.3,
    ease: 'back.out(1.5)',
  })
  gsap.to('.hero-art img', {
    yPercent: 8,
    rotate: 3,
    scrollTrigger: { trigger: '.poster', start: 'top top', end: 'bottom top', scrub: true },
  })
  gsap.from('.event-list article', {
    y: 66,
    rotate: -4,
    duration: 0.8,
    opacity: 0,
    stagger: 0.13,
    scrollTrigger: { trigger: '.event-list', start: 'top 90%' },
  })
}
document.fonts.ready.then(() => ScrollTrigger.refresh())
