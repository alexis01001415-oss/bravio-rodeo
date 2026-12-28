import { gsap } from 'gsap'

// El texto, la vista 3D y el papel picado comparten un único reloj reversible.
export function initFamily(signal) {
  const section = document.querySelector('#peques')
  const stage = section.firstElementChild
  const moments = [...section.querySelectorAll('.moment')]
  const family = section.querySelector('.high-five')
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
    .to('.sun-print', { rotation: 42, scale: 1.16, duration: 0.7 }, 0)
    .to('.sun-print', { rotation: 57, scale: 1, duration: 0.27 }, 0.72)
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
      { '--paint': i ? '0%' : '45%' },
      { '--paint': '100%', duration: i ? 0.135 : 0.12, ease: 'none' },
      i ? enter + 0.03 : 0,
    )
  })
  sequence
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
        const { createFamily } = await import('./duet')
        if (signal.aborted) return
        draw = await createFamily(family, signal)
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
