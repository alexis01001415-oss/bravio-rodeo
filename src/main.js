import { reduce } from './shared.js'
import './game.js'
import './polvo.js'
import { initContacto } from './contacto.js'
import './assembly.js'
import './motion.js'
import { initCotizador } from './cotizador.js'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
gsap.registerPlugin(ScrollTrigger)
initCotizador()
initContacto()
if (!reduce) {
  gsap.from('.cover h1 img', {
    yPercent: 18,
    opacity: 0,
    scale: 0.88,
    duration: 1.04,
    ease: 'power3.out',
  })
  gsap.from('.promise > *', {
    opacity: 0,
    y: 16,
    duration: 0.64,
    delay: 0.35,
    stagger: 0.09,
    clearProps: 'transform,opacity',
  })
}
document.fonts.ready.then(() => ScrollTrigger.refresh())
