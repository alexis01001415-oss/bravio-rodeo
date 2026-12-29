import { gsap } from 'gsap'
import { progressAt, albumPosition, filmTime, filmSpan, scrollSpan } from './camera-rail.mjs'

export function initAssembly(reduce, controller) {
  const { signal } = controller
  const sequence = document.querySelector('.experience')
  const stage = sequence.querySelector('.stage')
  const assembly = sequence.querySelector('.assembly')
  const notes = [...assembly.querySelectorAll('.annotation')]
  const holder = sequence.querySelector('.model')
  const hint = sequence.querySelector('.drag-note')
  const instructions = holder.getAttribute('aria-label')
  let render,
    p = 0,
    loading = false,
    inView = scrollY < sequence.offsetHeight
  const fallback = (offline = true) => {
    holder.classList.toggle('offline', offline)
    holder.classList.add('flat')
    holder.tabIndex = -1
    if (offline) holder.setAttribute('aria-label', 'Equipo del toro mecánico')
    hint.hidden = true
    stage.style.setProperty('--kit', reduce ? 1 : gsap.utils.clamp(0, 1, (p - 0.22) / 0.3))
  }
  if (reduce) {
    assembly.classList.add('last')
    gsap.set(notes.at(-1), { autoAlpha: 1 })
    fallback()
    return
  }
  // Una sola progresión coordina la cámara, la luz y la tinta. No avanza mientras se detiene el scroll.
  const playhead = { position: 0 }
  const album = { exit: 0 }
  const draw = () => render?.(albumPosition(p, album.exit))
  const sync = () => {
    const pos = playhead.position
    p = progressAt(pos)
    assembly.classList.toggle('last', p > 8.0)
    if (render) {
      // Incluso con el contexto perdido hay que mantener el encuadre al día.
      if (holder.classList.contains('offline')) fallback()
      draw()
    } else if (p > 0.001 || loading) {
      boot()
      if (p > 0.15 || holder.classList.contains('flat'))
        fallback(holder.classList.contains('offline'))
    }
  }
  async function boot() {
    if (loading || signal.aborted || !inView) return
    loading = true
    if (navigator.connection?.saveData) return fallback()
    try {
      if (!window.WebGL2RenderingContext) return fallback()
      const { createModel } = await import('./model')
      if (signal.aborted) return
      render = await createModel(
        holder,
        signal,
        () => {
          stage.classList.add('is-live')
          holder.classList.remove('flat', 'offline')
          holder.setAttribute('aria-label', instructions)
          holder.tabIndex = 0
          hint.hidden = false
        },
        () => {
          stage.classList.remove('is-live')
          fallback()
        },
      )
      draw()
    } catch (error) {
      if (!signal.aborted) {
        console.warn('Vista de respaldo', error)
        fallback()
      }
    }
  }
  const time = (n) => (n < 1 ? n * 2 : n + 1)
  const film = gsap.timeline({
    defaults: { ease: 'sine.inOut' },
    paused: true,
  })
  film
    .to(playhead, { position: filmSpan, duration: filmSpan, ease: 'none', onUpdate: sync }, 0)
    .to('#cabecera', { '--veil': 1, duration: 0.22 }, 0)
    .to('#cabecera', { '--veil': 0, duration: 0.32 }, 8.7)
    .to(
      '.opening',
      {
        transformPerspective: 900,
        rotationY: -21,
        rotationZ: -7,
        xPercent: -9,
        yPercent: -62,
        autoAlpha: 0,
        duration: 0.36,
      },
      0.026,
    )
    .to(
      '.horn-type',
      {
        transformPerspective: 960,
        z: 132,
        rotationY: -24,
        xPercent: -24,
        clipPath: 'inset(0% 0% 0% 100%)',
        autoAlpha: 0,
        duration: 0.44,
      },
      0.026,
    )
    .to(
      '.punchline',
      { rotationZ: 6, xPercent: -9, yPercent: 68, autoAlpha: 0, duration: 0.31 },
      0.014,
    )
    .to('.playbill p', { yPercent: gsap.utils.wrap([-92, 115]), autoAlpha: 0, duration: 0.22 }, 0)
    .to(
      '.hero-art',
      { xPercent: () => (innerWidth > 900 ? -12 : 0), yPercent: -5, scale: 0.87, duration: 0.68 },
      0,
    )
    .to('.cover', { autoAlpha: 0, duration: 0.11 }, 0.68)
    .to('.valley', { opacity: 0, duration: 0.59 }, 0.19)
    .to('.weather', { scale: 1.1, xPercent: -2, yPercent: -3, duration: 0.8 }, 0)
    .to('.daystar', { scale: 1.85, xPercent: -16, yPercent: -28, duration: 0.8 }, 0)
    .to('.mesas', { scale: 1.36, xPercent: 11, yPercent: 5, duration: 0.8 }, 0)
    .to('.land', { scale: 1.58, yPercent: 23, duration: 0.8 }, 0)
    .fromTo(assembly, { '--blue': 0 }, { '--blue': 1, duration: 0.82 }, 0.644)
    .to('.blue-glow', { opacity: 0.91, duration: 0.48 }, 0.54)
    .to('.blue-glow', { opacity: 0, duration: 0.8 }, 1.035)
    .fromTo('.grid', { opacity: 0, scale: 1.33 }, { opacity: 0.64, scale: 1, duration: 1.25 }, 0.69)
    .to('.grid', { opacity: 0, duration: 1.43 }, 2.31)
    .to(assembly, { '--blue': 0, duration: 1.43 }, 2.42)
    .to(holder, { '--fade-grid': 1, duration: 0.44 }, 0.945)
    .to(holder, { '--fade-grid': 0, duration: 0.35 }, 4.06)
    .to(holder, { '--shade': 1, duration: 0.485 }, 4.018)
    .to(holder, { '--other-side': 1, duration: 0.46 }, 5.805)
    .to(holder, { '--other-side': 0, duration: 0.33 }, 7.35)
    .to(holder, { '--shade': 0, duration: 0.325 }, 8.78)
    .to('.arena-paper', { opacity: 1, duration: 0.51 }, 8.745)
    .to('.album-mount', { opacity: 1, scale: 1, rotate: -3.7, duration: 0.34 }, 9.075)
    .to(hint, { autoAlpha: 1, duration: 0.24 }, 1.82)
    .to(hint, { autoAlpha: 0, duration: 0.22 }, 2.26)
    .to(hint, { autoAlpha: 1, duration: 0.2 }, 9.21)
    .fromTo('.drag-note svg', { x: -5 }, { x: 4, duration: 0.14, repeat: 3, yoyo: true }, 1.92)
  notes.forEach((note, i) => {
    const at = i ? time(+note.dataset.at) : 1.69
    const next = notes[i + 1]
    film
      .fromTo(note, { y: 22, autoAlpha: 0 }, { autoAlpha: 1, y: 0, duration: 0.197 }, at)
      .fromTo(
        note.querySelector('h2'),
        { clipPath: 'inset(0 0 100% 0)' },
        { clipPath: 'inset(-5% -4% -5% -4%)', duration: 0.212, ease: 'power2.out' },
        at,
      )
      .fromTo(
        note.querySelector('h2 span'),
        { '--paint': '0%' },
        { '--paint': '100%', duration: 0.245, ease: 'power1.inOut' },
        at + 0.025,
      )
      .from(note.querySelector('p'), { y: 12, opacity: 0, duration: 0.15 }, at + 0.05)
    if (next) film.to(note, { autoAlpha: 0, y: -17, duration: 0.15 }, time(+next.dataset.at) - 0.16)
  })
  // El mismo cambio de ritmo gobierna texto, cámara, luz y motor.
  gsap.to(film, {
    time: filmSpan,
    ease: (ratio) => filmTime(ratio * scrollSpan) / filmSpan,
    scrollTrigger: {
      trigger: sequence,
      start: 'top top',
      end: 'bottom bottom',
      scrub: 0.32,
    },
  })
  // El ruedo se convierte en la primera foto del álbum. El fondo ya es el
  // papel de eventos y el lente sigue orbitando hasta que sale el encuadre.
  const handoff = gsap.timeline({
    defaults: { ease: 'sine.inOut' },
    scrollTrigger: {
      trigger: sequence,
      start: 'bottom bottom',
      end: 'bottom top',
      scrub: 0.24,
    },
  })
  handoff
    .to(album, { exit: 1, duration: 1, onUpdate: draw }, 0)
    .fromTo(
      '.album-mount',
      { rotation: -3.7 },
      { rotation: -5.5, duration: 0.62, immediateRender: false },
      0,
    )
    .fromTo('.events .track', { '--lift': 1 }, { '--lift': 0, duration: 1, ease: 'power1.in' }, 0)
    .fromTo(hint, { opacity: 1 }, { opacity: 0, duration: 0.18, immediateRender: false }, 0)
  // El cartel ofrece la misma cámara sin descargar el motor hasta que hay interacción.
  for (const type of ['pointerdown', 'pointermove', 'wheel', 'focusin']) {
    stage.addEventListener(type, boot, { signal, passive: true, once: true })
  }
  if (inView && (scrollY > 1 || location.hash === '#toro')) boot()
  const proximity = new IntersectionObserver(
    ([entry]) => {
      inView = entry.isIntersecting
      if (inView && p > 0.001) boot()
    },
    { rootMargin: '240px 0px' },
  )
  proximity.observe(sequence)
  signal.addEventListener('abort', () => proximity.disconnect(), { once: true })
}
