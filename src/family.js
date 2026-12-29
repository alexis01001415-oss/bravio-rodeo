import { gsap } from 'gsap'

// El centro de la última estampa es el punto de fuga del nuevo escenario.
// Conservamos los dos encuadres quietos durante el cambio, sin fijar el scroll.
function openPoster(section, stage) {
  const gallery = document.querySelector('.gallery')
  const track = gallery.querySelector('.track')
  const card = track.querySelector('.friends')
  const photo = card.querySelector('.photo')
  const medal = stage.querySelector('.medal')
  let x, y, radius
  function measure() {
    const w = gallery.clientWidth
    const h = gallery.clientHeight
    x = card.offsetLeft + card.offsetWidth / 2 - Math.max(0, track.offsetWidth - w)
    y = track.offsetTop + card.offsetTop + photo.offsetTop + photo.offsetHeight / 2
    radius = Math.hypot(Math.max(x, w - x), Math.max(y, h - y)) + 4
  }
  measure()
  const cut = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: {
      trigger: section,
      start: () => 'top ' + gallery.clientHeight + 'px',
      end: 'top top',
      scrub: true,
      invalidateOnRefresh: true,
      onRefreshInit: measure,
    },
  })
  cut
    .fromTo(gallery, { yPercent: 0 }, { yPercent: 100, duration: 1 }, 0)
    .fromTo(stage, { yPercent: -100 }, { yPercent: 0, duration: 1 }, 0)
    .fromTo(
      stage,
      { clipPath: () => `circle(0px at ${x}px ${y}px)` },
      {
        clipPath: () => `circle(${radius}px at ${x}px ${y}px)`,
        duration: 0.85,
        ease: 'power2.inOut',
      },
      0.04,
    )
    .fromTo(photo, { '--zoom': 1 }, { '--zoom': 1.38, duration: 0.54, ease: 'power2.inOut' }, 0)
    .to(card.querySelectorAll('h3, p'), { opacity: 0, y: 18, duration: 0.22 }, 0.07)
    .fromTo(
      medal,
      {
        x: () => x - medal.offsetLeft - medal.offsetWidth / 2,
        y: () => y - medal.offsetTop - medal.offsetHeight / 2,
        scale: () => (photo.offsetWidth / medal.offsetWidth) * 0.74,
      },
      { x: 0, y: 0, scale: 1, duration: 0.66, ease: 'sine.inOut' },
      0.15,
    )
    .fromTo(
      stage.querySelector('.sheriff'),
      { scale: 0.34, yPercent: 5, rotation: -105 },
      { scale: 1, yPercent: 0, rotation: 0, duration: 0.54, ease: 'power2.out' },
      0.14,
    )
    .fromTo(
      stage.querySelector('.family-book'),
      { autoAlpha: 0, yPercent: 7 },
      { autoAlpha: 1, yPercent: 0, duration: 0.31, ease: 'power2.out' },
      0.61,
    )
}

// El texto, la vista 3D y el papel picado comparten un único reloj reversible.
export function initFamily(signal) {
  const section = document.querySelector('#peques')
  const stage = section.firstElementChild
  const moments = [...section.querySelectorAll('.moment')]
  const family = section.querySelector('.sheriff')
  openPoster(section, stage)
  let progress = 0,
    draw = null
  const head = { p: 0 }
  const sequence = gsap.timeline({
    scrollTrigger: { trigger: section, start: 'top top', end: 'bottom bottom', scrub: 0.23 },
    defaults: { ease: 'power2.inOut' },
  })
  sequence
    .to(
      head,
      {
        p: 1,
        ease: 'none',
        duration: 1,
        onUpdate: () => {
          progress = head.p
          draw?.(progress)
        },
      },
      0,
    )
    .to('.sun-print', { rotation: 37, duration: 0.51 }, 0)
    .to('.sun-print', { rotation: 51, scale: 1.1, duration: 0.235 }, 0.55)
    .to('.sun-print', { rotation: 57, scale: 1, duration: 0.21 }, 0.79)
    .to('.praise', { scale: 0.93, yPercent: -5, rotation: -9, duration: 0.52 }, 0.04)
    .to('.praise', { scale: 1.1, rotation: 4, duration: 0.27, ease: 'back.out(2)' }, 0.71)
    .to(stage, { '--tint': '#f5bc53', '--disc': '#186556', duration: 0.22 }, 0.21)
    .to(stage, { '--tint': '#f9dd99', '--disc': '#cf3d1d', duration: 0.2 }, 0.58)
  moments.forEach((node, i) => {
    const enter = i === 1 ? 0.28 : 0.615
    if (i)
      sequence.fromTo(
        node,
        { autoAlpha: 0, yPercent: 22, rotation: 3 },
        { autoAlpha: 1, yPercent: 0, rotation: 0, duration: 0.108, ease: 'power2.out' },
        enter,
      )
    if (i < 2)
      sequence.to(node, { autoAlpha: 0, yPercent: -20, duration: 0.074 }, i === 0 ? 0.21 : 0.548)
    sequence.fromTo(
      node.querySelector('em'),
      { '--paint': i ? '0%' : '100%' },
      { '--paint': '100%', duration: i ? 0.135 : 0.12, ease: 'none' },
      i ? enter + 0.03 : 0,
    )
  })
  sequence
    .fromTo(
      '.impact',
      { opacity: 0, scale: 0.36, rotation: -12 },
      { opacity: 1, scale: 1, rotation: 0, duration: 0.04, ease: 'power3.out' },
      0.774,
    )
    .to('.impact', { opacity: 0, scale: 1.32, duration: 0.06 }, 0.828)
    .fromTo(
      '.hooray i',
      { opacity: 0, scale: 0, x: 0, y: 0 },
      {
        opacity: 1,
        scale: 1,
        rotation: (i) => i * 79 - 50,
        x: (i) => Math.cos(i * 2.4) * family.offsetWidth * (0.21 + 0.13 * (i % 4)),
        y: (i) => Math.sin(i * 2.4) * family.offsetWidth * (0.23 + 0.11 * (i % 4)),
        ease: 'power3.out',
        duration: 0.142,
        stagger: 0.001,
      },
      0.785,
    )
    .to('.hooray i', { y: '+=55', opacity: 0, duration: 0.063, stagger: 0.0006 }, 0.919)
  const near = new IntersectionObserver(
    async ([entry]) => {
      if (!entry.isIntersecting || signal.aborted) return
      near.disconnect()
      try {
        const { createStar } = await import('./star')
        if (signal.aborted) return
        draw = await createStar(family, signal)
        draw?.(progress)
      } catch {
        family.dataset.mode = 'print'
      }
    },
    { rootMargin: '1350px 0px' },
  )
  near.observe(section)
  signal.addEventListener('abort', () => near.disconnect(), { once: true })
}
