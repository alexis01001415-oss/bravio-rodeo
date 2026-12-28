import './game.js'
import './polvo.js'
import { initContacto } from './contacto.js'
import './assembly.js'
import './motion.js'
import './iphone.js'
import { initCotizador } from './cotizador.js'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
gsap.registerPlugin(ScrollTrigger)
initCotizador()
initContacto()
document.fonts.ready.then(() => ScrollTrigger.refresh())
