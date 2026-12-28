import { gsap } from 'gsap'

export function initAssembly(reduce, controller) {
  const { signal } = controller
  const sequence = document.querySelector('.experience')
  const stage = sequence.querySelector('.stage')
  const assembly = sequence.querySelector('.assembly')
  const notes = [...assembly.querySelectorAll('.annotation')]
  const holder = sequence.querySelector('.model')
  const hint = sequence.querySelector('.drag-note')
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
  const sync = () => {
    const pos = playhead.position
    p = pos <= 2 ? pos * 0.5 : pos - 1
    assembly.classList.toggle('last', p > 8.07)
    if (render) render(p)
    else if (p > 0.001 || loading) {
      boot()
      if (p > 0.15 || holder.classList.contains('flat'))
        fallback(holder.classList.contains('offline'))
    }
  }
  async function boot() {
    if (loading || signal.aborted || !inView) return
    loading = true
    try {
      if (!window.WebGL2RenderingContext) return fallback()
      const { createModel } = await import('./model')
      if (signal.aborted) return
      render = await createModel(holder, signal, () => {
        stage.classList.add('is-live')
        holder.classList.remove('flat')
        holder.tabIndex = 0
        hint.hidden = false
      })
      render?.(p)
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
    scrollTrigger: {
      trigger: sequence,
      start: 'top top',
      end: 'bottom bottom',
      scrub: 0.22,
    },
  })
  film
    .to(playhead, { position: 9.45, duration: 9.45, ease: 'none', onUpdate: sync }, 0)
    .to('.opening', { yPercent: -130, autoAlpha: 0, duration: 0.32 }, 0.025)
    .to('.horn-type', { scale: 1.27, yPercent: -33, autoAlpha: 0, duration: 0.62 }, 0.02)
    .to('.punchline', { yPercent: 86, autoAlpha: 0, duration: 0.35 }, 0.015)
    .to('.playbill p', { yPercent: 28, autoAlpha: 0, duration: 0.26 }, 0)
    .to('.cover', { autoAlpha: 0, duration: 0.38 }, 0.42)
    .to('.arena-paper', { opacity: 0, duration: 0.91 }, 0.12)
    .to('.blue-glow', { opacity: 0.94, duration: 0.73 }, 0.06)
    .to('.blue-glow', { opacity: 0, duration: 1.1 }, 0.79)
    .fromTo('.grid', { opacity: 0, scale: 1.48 }, { opacity: 1, scale: 1, duration: 1.36 }, 0.56)
    .to('.grid', { opacity: 0.11, duration: 1.43 }, 2.31)
    .to(assembly, { '--blue': 0, duration: 1.2 }, 2.31)
    .to('.model', { '--shade': 1, duration: 0.47 }, 4.01)
    .to('.model', { '--shade': 0, duration: 0.25 }, 8.93)
    .to('.arena-paper', { opacity: 1, duration: 0.54 }, 8.82)
    .to(hint, { autoAlpha: 1, duration: 0.24 }, 1.82)
    .to(hint, { autoAlpha: 0, duration: 0.22 }, 2.26)
    .to(hint, { autoAlpha: 1, duration: 0.2 }, 9.21)
    .fromTo('.drag-note svg', { x: -5 }, { x: 4, duration: 0.14, repeat: 3, yoyo: true }, 1.92)
  notes.forEach((note, i) => {
    const at = i ? time(+note.dataset.at) : 1.56
    const next = notes[i + 1]
    film
      .fromTo(note, { y: 30, autoAlpha: 0 }, { autoAlpha: 1, y: 0, duration: 0.18 }, at)
      .fromTo(
        note.querySelector('h2 span'),
        { '--paint': '0%' },
        { '--paint': '100%', duration: 0.245, ease: 'power1.inOut' },
        at + 0.025,
      )
      .from(note.querySelector('p'), { y: 12, opacity: 0, duration: 0.15 }, at + 0.05)
    if (next) film.to(note, { autoAlpha: 0, y: -20, duration: 0.15 }, time(+next.dataset.at) - 0.16)
  })
  // El cartel se entrega con el HTML. WebGL solo se inicia al comenzar la visita interactiva.
  for (const event of ['pointermove', 'pointerdown', 'wheel', 'touchstart', 'keydown']) {
    window.addEventListener(event, boot, { passive: true, once: true, signal })
  }
  holder.addEventListener('focus', boot, { signal })
  const proximity = new IntersectionObserver(
    ([entry]) => {
      inView = entry.isIntersecting
      if (inView && (scrollY > 0 || location.hash === '#toro')) boot()
    },
    { rootMargin: '240px 0px' },
  )
  proximity.observe(sequence)
  signal.addEventListener('abort', () => proximity.disconnect(), { once: true })
}
