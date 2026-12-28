import { reduce } from './shared.js'
// Dos nubes de partículas en coordenadas de pantalla. Se detienen al salir del encuadre.
function particles(canvas) {
  const parent = canvas.parentElement
  const night = parent.id === 'pie'
  const ctx = canvas.getContext('2d')
  let w = 0,
    h = 0,
    visible = false,
    id = null,
    last = 0
  const pointer = { x: -1000, y: -1000, dx: 0, dy: 0 }
  const grains = Array.from({ length: night ? 215 : 72 }, () => ({
    u: Math.random(),
    v: Math.random(),
    r: Math.pow(Math.random(), 3) * 2 + 0.48,
    phase: Math.random() * 6.28,
    dx: 0,
    dy: 0,
  }))
  function measure() {
    w = parent.clientWidth
    h = parent.clientHeight
    const dpi = Math.min(1.4, devicePixelRatio)
    canvas.width = w * dpi
    canvas.height = h * dpi
    ctx.setTransform(dpi, 0, 0, dpi, 0, 0)
    ctx.fillStyle = '#ffe1a4'
  }
  new ResizeObserver(measure).observe(parent)
  const off = () => {
    pointer.x = pointer.y = -1000
  }
  parent.addEventListener(
    'pointermove',
    (e) => {
      const rect = parent.getBoundingClientRect()
      pointer.x = e.clientX - rect.x
      pointer.y = e.clientY - rect.y
      pointer.dx = Math.min(12, Math.max(-12, e.movementX))
      pointer.dy = Math.min(12, Math.max(-12, e.movementY))
    },
    { passive: true },
  )
  parent.addEventListener('pointerleave', off)
  function frame(now) {
    if (!visible) return
    id = requestAnimationFrame(frame)
    if (now - last < 24) return
    const dt = Math.min((now - last) / 33, 1.8)
    last = now
    ctx.clearRect(0, 0, w, h)
    for (const pt of grains) {
      const y = pt.v * h,
        x = pt.u * w
      const d = Math.hypot(pointer.x - x, pointer.y - y)
      const force = Math.max(0, 1 - d / 170)
      if (force) {
        pt.dx += (pointer.dx * 0.075 + (x - pointer.x) * 0.008) * force * dt
        pt.dy += (pointer.dy * 0.075 + (y - pointer.y) * 0.007) * force * dt
      }
      pt.u =
        (pt.u + ((pt.dx + 0.27 * pt.r + Math.sin(now * 0.001 + pt.phase) * 0.19) * dt) / w + 1) % 1
      pt.v = (pt.v + ((pt.dy - 0.24 * pt.r) * dt) / h + 1) % 1
      pt.dx *= 0.93
      pt.dy *= 0.93
      ctx.globalAlpha = Math.max(
        0,
        Math.min(
          1,
          (night ? 0.34 : 0.28) *
            (0.7 + Math.sin(pt.phase + now * 0.002) * 0.45) *
            Math.sin(pt.v * Math.PI) *
            Math.min(1, night ? 1 : Math.max(0, (pt.v - 0.35) * 5)) +
            force * 0.55,
        ),
      )
      ctx.beginPath()
      ctx.arc(x, y, pt.r * (1 + force), 0, 2 * Math.PI)
      ctx.fill()
    }
    pointer.dx *= 0.78
    pointer.dy *= 0.78
  }
  function show(active) {
    if (visible === active) return
    visible = active
    cancelAnimationFrame(id)
    if (visible) id = requestAnimationFrame(frame)
  }
  if (night) new IntersectionObserver(([e]) => show(e.isIntersecting)).observe(parent)
  else {
    // La portada permanece fija detrás del montaje aunque ya no se vea.
    const sync = () => show(scrollY < innerHeight)
    window.addEventListener('scroll', sync, { passive: true })
    window.addEventListener('resize', sync)
    sync()
  }
}
if (!reduce) document.querySelectorAll('canvas.dust').forEach(particles)
