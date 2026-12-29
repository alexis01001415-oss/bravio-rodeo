'use client'
import { useGSAP } from '@gsap/react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { initAssembly } from '../src/assembly'
import { initMotion } from '../src/motion'
import { initPhone } from '../src/iphone'
import { opening } from '../src/intro'
import { particles } from '../src/polvo'

gsap.registerPlugin(useGSAP, ScrollTrigger)
export default function Motion() {
  useGSAP((_, contextSafe) => {
    const controller = new AbortController()
    const { signal } = controller
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
    if (!reduce) {
      if (document.documentElement.classList.contains('loading')) opening(signal)
    }
    const intro = !reduce && document.documentElement.classList.contains('loading')
    // En los enlaces directos la galería debe medir su altura antes de saltar al destino.
    // Durante la entrada repartimos el cálculo de las escenas entre fotogramas.
    let prepared = false
    const scenes = contextSafe(() => {
      if (signal.aborted || prepared) return
      prepared = true
      document.documentElement.classList.add('program-ready')
      if (!reduce) particles(document.querySelector('.dust'), signal)
      initMotion(reduce, signal)
      initPhone(reduce, signal)
    })
    const stage = contextSafe(() => {
      if (signal.aborted) return
      initAssembly(reduce, controller)
      if (!intro || scrollY > 1) return scenes()
      // No medir el recorrido entero durante la entrada. Cualquier modo de navegar
      // prepara el álbum antes de alcanzar el final del largo escenario de WebGL.
      for (const type of ['pointerdown', 'keydown', 'scroll', 'hashchange', 'wheel', 'focusin']) {
        window.addEventListener(type, scenes, { capture: true, once: true, signal, passive: true })
      }
    })
    if (intro) requestAnimationFrame(stage)
    else stage()
    const follow = () => {
      const item = document.getElementById(location.hash.slice(1))
      if (item?.matches('details')) item.open = true
    }
    window.addEventListener('hashchange', follow, { signal })
    follow()
    document.addEventListener(
      'pointerover',
      (e) => {
        const ticket = e.target.closest('.ticket')
        if (ticket)
          ticket.style.setProperty('--x', e.clientX - ticket.getBoundingClientRect().left + 'px')
      },
      { signal },
    )
    document.fonts.ready.then(() => {
      if (signal.aborted) return
      if (!intro || prepared) ScrollTrigger.refresh()
      const target = document.getElementById(location.hash.slice(1))
      if (target) target.scrollIntoView()
    })
    return () => {
      controller.abort()
      document.documentElement.classList.remove('program-ready')
    }
  }, [])
  return null
}
