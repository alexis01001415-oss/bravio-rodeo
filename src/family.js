import { gsap } from 'gsap'

// La secuencia se recorre en ambos sentidos. No se reserva una tira completa en GPU.
export function initFamily(signal) {
  const section = document.querySelector('#peques')
  const canvas = section.querySelector('canvas')
  let ctx
  const panels = [...section.querySelectorAll('.moment')]
  const cache = new Map()
  const pending = new Set()
  const failed = new Set()
  const small = (navigator.deviceMemory || 8) <= 4
  const ahead = small ? 3 : 5
  let active = false,
    wanted = 0,
    shown = -1,
    direction = 1
  const draw = () => {
    if (!active || signal.aborted || document.hidden) return
    const nearest = [...cache.keys()].sort((a, b) => Math.abs(a - wanted) - Math.abs(b - wanted))[0]
    if (
      nearest === undefined ||
      shown === nearest ||
      (shown >= 0 && Math.abs(nearest - wanted) >= Math.abs(shown - wanted))
    )
      return
    ctx ??= canvas.getContext('2d', { alpha: false })
    ctx.drawImage(cache.get(nearest), 0, 0, canvas.width, canvas.height)
    canvas.dataset.frame = String(nearest)
    shown = nearest
  }
  const load = (index) => {
    pending.add(index)
    const image = new Image()
    image.decoding = 'async'
    image.src = './seguridad/' + String(index).padStart(2, '0') + '.webp?v=11'
    image
      .decode()
      .then(() => {
        if (!active || signal.aborted || Math.abs(index - wanted) > ahead) return
        cache.set(index, image)
        draw()
      })
      .catch(() => failed.add(index))
      .finally(() => {
        pending.delete(index)
        queue()
      })
  }
  function queue() {
    if (!active || signal.aborted || document.hidden || navigator.connection?.saveData) return
    for (const k of cache.keys()) if (Math.abs(wanted - k) > ahead) cache.delete(k)
    draw()
    for (let i = 0; i <= ahead; i++) {
      for (const j of [wanted + i * direction, wanted - i * direction]) {
        if (pending.size >= (small ? 2 : 3)) return
        if (j < 0 || j > 49 || cache.has(j) || pending.has(j) || failed.has(j)) continue
        if ((j - wanted) * direction >= -2) load(j)
      }
    }
  }
  const near = new IntersectionObserver(
    ([entry]) => {
      active = entry.isIntersecting
      if (active) queue()
      else cache.clear()
    },
    { rootMargin: '55% 0px' },
  )
  near.observe(section)
  document.addEventListener('visibilitychange', queue, { signal })
  signal.addEventListener(
    'abort',
    () => {
      near.disconnect()
      cache.clear()
    },
    { once: true },
  )

  const reel = { frame: 0 }
  const film = gsap.timeline({
    scrollTrigger: { trigger: section, start: 'top top', end: 'bottom bottom', scrub: 0.23 },
  })
  film.to(
    reel,
    {
      frame: 49,
      duration: 49,
      ease: 'none',
      onUpdate() {
        const index = Math.round(reel.frame)
        if (index === wanted) return
        direction = Math.sign(index - wanted)
        wanted = index
        queue()
      },
    },
    0,
  )
  film.to(section.querySelector('.safety-line'), { scaleX: 1, ease: 'none', duration: 49 }, 0)
  const cuts = [0, 8, 19, 30, 41]
  panels.forEach((el, i) => {
    const at = cuts[i]
    if (i)
      film.fromTo(
        el,
        { opacity: 0, y: 22 },
        { opacity: 1, y: 0, duration: 2.35, ease: 'power2.out' },
        at,
      )
    if (i)
      film.fromTo(
        el.querySelector('em'),
        { '--paint': '0%' },
        { '--paint': '100%', duration: 2.75 },
        at + 0.125,
      )
    if (i < panels.length - 1)
      film.to(el, { opacity: 0, y: -20, duration: 1.65, ease: 'sine.in' }, cuts[i + 1] - 1.65)
  })
  gsap.fromTo(
    section.querySelector('.safety-film'),
    { rotation: 5, scale: 0.89, yPercent: 9 },
    {
      rotation: -1.5,
      scale: 1,
      yPercent: 0,
      ease: 'power2.out',
      scrollTrigger: { trigger: section, start: 'top 86%', end: 'top top', scrub: 0.25 },
    },
  )
}
