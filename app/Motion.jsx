'use client'
import { useGSAP } from '@gsap/react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { initAssembly } from '../src/assembly'
import { initMotion } from '../src/motion'
import { initPhone } from '../src/iphone'
import { particles } from '../src/polvo'

gsap.registerPlugin(useGSAP, ScrollTrigger)
import { opening } from '../src/intro'
export default function Motion() {
  useGSAP(() => {
    const controller = new AbortController()
    const { signal } = controller
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
    if (!reduce) {
      if (document.documentElement.classList.contains('loading')) opening(signal)
      particles(document.querySelector('.dust'), signal)
    }
    initAssembly(reduce, controller)
    initMotion(reduce, signal)
    initPhone(reduce, signal)
    const follow = () => {
      if (location.hash === '#menores') document.querySelector('#menores').open = true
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
      ScrollTrigger.refresh()
      const target = document.getElementById(location.hash.slice(1))
      if (target) target.scrollIntoView()
    })
    return () => controller.abort()
  }, [])
  return null
}
