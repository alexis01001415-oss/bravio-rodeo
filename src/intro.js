import { gsap } from 'gsap'

// Un solo emblema viaja del centro del cartel a la firma de la cabecera.
export function opening(signal) {
  const root = document.documentElement
  const mark = document.querySelector('.emblem')
  const paths = mark.querySelectorAll('.skull, .wordmark path')
  const value = document.querySelector('.load-value')
  const rail = document.querySelector('.load-rail i')
  const count = { n: 0 }
  const box = mark.getBoundingClientRect()
  const show = () => {
    value.textContent = Math.round(count.n) + '%'
    rail.style.transform = 'scaleX(' + count.n / 100 + ')'
  }
  const release = () => {
    root.classList.remove('loading', 'drawing')
    clearTimeout(window.bravioRelease)
  }
  const center = {
    x: innerWidth / 2 - box.left - box.width / 2,
    y: innerHeight * 0.46 - box.top - box.height / 2,
    scale: Math.min((innerWidth * 0.65) / box.width, (innerHeight * 0.4) / box.height, 5.75),
    color: '#fff1d9',
  }
  gsap.set(mark, center)
  paths.forEach((path) => {
    const length = path.getTotalLength()
    gsap.set(path, {
      stroke: 'currentColor',
      strokeWidth: path.classList.contains('skull') ? 1.1 : 6,
      strokeDasharray: length,
      strokeDashoffset: length,
      fillOpacity: 0,
    })
  })
  root.classList.add('drawing')
  const intro = gsap.timeline({
    onComplete: () => {
      window.removeEventListener('keydown', skip)
      release()
      gsap.set(
        [
          mark,
          ...paths,
          '.tools',
          '.playbill',
          '.prelude',
          '.load-status',
          '.print-entry',
          '.flares',
          '.sparks',
          '.eyes',
        ],
        { clearProps: 'all' },
      )
    },
  })
  intro
    .to(paths, { strokeDashoffset: 0, ease: 'power2.inOut', stagger: 0.066, duration: 0.59 })
    .to(paths, { fillOpacity: 1, duration: 0.31, stagger: 0.048 }, 0.43)
    .fromTo('.eyes', { opacity: 0 }, { opacity: 1, duration: 0.12 }, 0.52)
    .fromTo(
      '.flares',
      { opacity: 0, svgOrigin: '58 59', scaleY: 0.01 },
      { opacity: 1, scaleY: 1, duration: 0.2, ease: 'back.out(2)' },
      0.64,
    )
    .to('.flares', { scaleY: 0.72, scaleX: 1.12, duration: 0.085, repeat: 4, yoyo: true }, 0.85)
    .fromTo('.sparks', { y: 1, opacity: 1 }, { y: 13, opacity: 0, duration: 0.29, repeat: 1 }, 0.72)
    .to('.flares', { opacity: 0, scaleY: 0.05, duration: 0.21 }, 1.29)
    .to('.eyes', { opacity: 0, duration: 0.18 }, 1.4)
    .to(count, { n: 88, duration: 1.02, ease: 'power1.inOut', onUpdate: show }, 0)
    .to(count, { n: 100, duration: 0.23, onUpdate: show }, 1.04)
    .to('.load-status', { y: 18, opacity: 0, duration: 0.25 }, 1.35)
    .to('.prelude', { opacity: 0, duration: 0.74, ease: 'power2.inOut' }, 1.44)
    .to(
      mark,
      { x: 0, y: 0, scale: 1, color: '#28190f', duration: 0.97, ease: 'power3.inOut' },
      1.44,
    )
    .fromTo(
      '.playbill',
      { scale: 0.78, yPercent: 6, opacity: 0 },
      { scale: 1, yPercent: 0, opacity: 1, duration: 0.78, ease: 'power3.out' },
      1.73,
    )
    .fromTo(
      '.print-entry',
      { scale: 0.8, yPercent: 9, opacity: 0 },
      { scale: 1, yPercent: 0, opacity: 1, duration: 0.85, ease: 'power3.out' },
      1.76,
    )
    .from('.punchline path', { strokeDashoffset: 1, duration: 0.45, ease: 'power1.out' }, 2.12)
    .fromTo('.tools', { autoAlpha: 0, y: 12 }, { autoAlpha: 1, y: 0, duration: 0.32 }, 2.09)
  const done = Promise.allSettled([
    document.fonts.ready,
    ...Array.from(document.querySelectorAll('.cover img'), (img) => img.decode()),
  ])
  let timer
  const deadline = new Promise((resolve) => {
    timer = setTimeout(resolve, 2050)
  })
  // El cierre espera al cartel, con salida garantizada incluso si una imagen tarda en llegar.
  const paused = () => {
    Promise.race([done, deadline]).then(() => {
      if (!signal.aborted) intro.resume()
    })
  }
  intro.addPause(1.04, paused)
  signal.addEventListener('abort', () => clearTimeout(timer), { once: true })
  const skip = (e) => {
    if (e.key === 'Escape' || e.key === 'Tab') intro.progress(1)
  }
  window.addEventListener('keydown', skip, { signal })
}
