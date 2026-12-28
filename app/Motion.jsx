'use client'
import { useGSAP } from '@gsap/react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { initAssembly } from '../src/assembly'
import { initMotion } from '../src/motion'
import { initPhone } from '../src/iphone'
import { particles } from '../src/polvo'

gsap.registerPlugin(useGSAP, ScrollTrigger)
function opening(signal) {
  const value = document.querySelector('.load-value')
  const progress = { n: 0 }
  const cover = document.querySelector('.hero-print')
  const stamp = gsap.timeline()
  stamp
    .set('.prelude', { autoAlpha: 1 })
    .from('.emblem', { scale: 1.44, y: 6, duration: 0.74, ease: 'back.out(2)' }, 0)
    .from(
      '.wordmark path',
      {
        scaleY: 0.25,
        transformOrigin: '50% 100%',
        duration: 0.31,
        stagger: 0.043,
        ease: 'back.out(1.8)',
      },
      0,
    )
    .from(
      '.opening i',
      { scaleX: 0.01, transformOrigin: 'center', duration: 0.64, ease: 'power3.out' },
      0.09,
    )
    .from('.punchline path', { strokeDashoffset: 1, duration: 0.46, ease: 'power2.out' }, 0.46)
    .to(progress, { n: 86, duration: 0.54, onUpdate: percent }, 0)
    .to('.load-rail i', { scaleX: 0.86, duration: 0.54 }, 0)
  function percent() {
    value.textContent = Math.round(progress.n) + '%'
  }
  const finish = () => {
    if (signal.aborted) return
    stamp
      .to(progress, { n: 100, duration: 0.18, onUpdate: percent }, 0.56)
      .to('.load-rail i', { scaleX: 1, duration: 0.18 }, 0.56)
      .to('.prelude', { autoAlpha: 0, duration: 0.18 }, 0.82)
  }
  cover.decode().then(finish, finish)
}
export default function Motion() {
  useGSAP(() => {
    const controller = new AbortController()
    const { signal } = controller
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
    if (!reduce) {
      if ((!location.hash || location.hash === '#inicio') && !scrollY) opening(signal)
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
