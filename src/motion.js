import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { reduce } from './shared.js'
gsap.registerPlugin(ScrollTrigger)
const range = (a, b, t) => Math.max(0, Math.min(1, (t - a) / (b - a)))
const smooth = (a, b, t) => {
  const n = range(a, b, t)
  return n * n * (3 - 2 * n)
}
const cinema = document.querySelector('#accion')
const video = cinema.querySelector('video')
const phone = cinema.querySelector('.phone')
const lens = phone.querySelector('.sensor')
const screen = phone.querySelector('.screen')
const recording = phone.querySelector('.recording')
const displayTime = recording.querySelector('time')
const focus = phone.querySelector('.finder')
const heading = cinema.querySelector('h2')
let target = 0,
  ready = false,
  sw = 0,
  sh = 0,
  sx = 1,
  viewHeight = 1
function prepare() {
  if (video.hasAttribute('src')) return
  video.preload = 'auto'
  video.poster = './media/rodeo.jpg?v=2'
  video.src = './media/rodeo.mp4?v=2'
  video.load()
}
// Durante un desplazamiento rápido, se conserva el fotograma solicitado más reciente.
function sync() {
  if (!ready || video.seeking || reduce) return
  const time = Math.min(video.duration - 0.001, target * video.duration)
  if (Math.abs(video.currentTime - time) > 0.012) video.currentTime = time
}
video.addEventListener('loadedmetadata', () => {
  ready = true
  sync()
})
video.addEventListener('seeked', sync)
function measure() {
  sw = screen.clientWidth
  sh = screen.clientHeight
  viewHeight = cinema.querySelector('.cinema').clientHeight
  sx = Math.max(innerWidth / sh, viewHeight / sw) * 1.095
}
function record(p) {
  const turn = smooth(0.02, 0.255, p)
  const mobileRatio = innerWidth / viewHeight
  const portrait = mobileRatio < 1
  const zoom = portrait ? smooth(0.265, 0.49, p) : smooth(0.165, 0.415, p)
  const tilt = turn * Math.PI * 0.5
  const rotated = Math.min(1.08, (innerWidth * 0.88) / sh)
  const scale = (0.81 + (rotated - 0.81) * smooth(0, 0.22, p)) * Math.pow(sx / rotated, zoom)
  const ui = smooth(0.092, 0.24, p) * (1 - smooth(0.3, 0.4, p))
  phone.style.transform =
    'translate(-50%,-50%) translateY(' +
    (innerWidth <= 900 && innerHeight > innerWidth ? 0 : -3) * turn +
    'svh) rotate(' +
    -turn * 90 +
    'deg) scale(' +
    scale +
    ')'
  // La imagen del sensor se mantiene nivelada mientras gira el marco.
  const vw = sw * Math.cos(tilt) + sh * Math.sin(tilt)
  const vh = sw * Math.sin(tilt) + sh * Math.cos(tilt)
  lens.style.width = vw + 1 + 'px'
  lens.style.height = vh + 1 + 'px'
  lens.style.transform = 'translate(-50%,-50%) rotate(' + turn * 90 + 'deg)'
  heading.style.opacity = 1 - smooth(0.02, 0.17, p)
  focus.style.opacity = ui
  recording.style.opacity = ui
  displayTime.textContent = '00:0' + Math.floor(range(0.2, 1, p) * 6)
  target = range(0.235, 0.98, p)
  // Una vez fuera del marco, la toma ocupa la ventana útil. La cara y la
  // montura cambian de posición en el pase de Blender. En vertical se sigue
  // ese recorrido y se abre el encuadre para ver la cama desde arriba.
  const full = smooth(0.43, 1, zoom)
  if (full > 0) {
    const topView = smooth(0.49, 0.67, p) * (1 - smooth(0.735, 0.91, p))
    const density = portrait ? 1 - (1 - mobileRatio * 1.08) * topView : 1
    const width = Math.max(innerWidth * 1.01, ((viewHeight * 16) / 9) * density) / scale
    const height = (width * 9) / 16
    const pan = portrait ? 0.27 * (1 - smooth(0.425, 0.55, p)) + 0.19 * smooth(0.8, 0.94, p) : 0
    const x = Math.min(Math.max(0, (width - innerWidth / scale) * 0.5), width * pan)
    video.style.width = (vw + 1) * (1 - full) + width * full + 'px'
    video.style.height = (vh + 1) * (1 - full) + height * full + 'px'
    video.style.transform = 'translate(calc(-50% + ' + x * full + 'px),-50%)'
    video.style.maskImage =
      density < 0.995 ? 'linear-gradient(transparent,#000 10% 90%,transparent)' : 'none'
  } else {
    video.style.width = video.style.height = '100%'
    video.style.transform = 'translate(-50%,-50%)'
    video.style.maskImage = 'none'
  }
  video.style.objectPosition = 39 + 11 * turn + '% 50%'
  sync()
}
if (!reduce) {
  measure()
  record(0)
  ScrollTrigger.create({
    trigger: cinema,
    start: 'top top',
    end: 'bottom bottom',
    onRefresh: (t) => {
      measure()
      record(t.progress)
    },
    onUpdate: (t) => record(t.progress),
  })
}
new IntersectionObserver(
  ([entry]) => {
    if (entry.isIntersecting) prepare()
  },
  { rootMargin: '650px' },
).observe(cinema)
if (reduce) {
  // Reproducción voluntaria mediante el propio fotograma cuando el sistema pide menos movimiento.
  phone.tabIndex = 0
  phone.setAttribute('role', 'button')
  phone.setAttribute('aria-label', 'Reproducir o pausar la toma')
  phone.onclick = () => (video.paused ? video.play() : video.pause())
  phone.onkeydown = (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      phone.click()
    }
  }
}
const gallery = document.querySelector('.events')
const track = gallery.querySelector('.track')
if (!reduce) {
  let distance = 0
  function measureGallery() {
    distance = Math.max(0, track.scrollWidth - gallery.clientWidth)
    gallery.style.height = innerHeight + distance * 1.38 + 'px'
  }
  const slide = (t) => {
    track.style.transform = 'translate3d(' + -distance * t.progress + 'px,0,0)'
  }
  measureGallery()
  ScrollTrigger.addEventListener('refreshInit', measureGallery)
  ScrollTrigger.create({
    trigger: gallery,
    start: 'top top',
    end: 'bottom bottom',
    onUpdate: slide,
    onRefresh: slide,
  })
  gallery.addEventListener('focusin', (e) => {
    if (distance && e.target.matches('a:focus-visible')) {
      const item = e.target.closest('article')
      const ratio = gsap.utils.clamp(
        0,
        1,
        (item.offsetLeft + item.offsetWidth / 2 - innerWidth / 2) / distance,
      )
      window.scrollTo(0, gallery.offsetTop + ratio * (gallery.offsetHeight - innerHeight))
    }
  })
  gsap.from('#pista h2 em', {
    rotate: -14,
    x: 30,
    scale: 1.2,
    opacity: 0,
    ease: 'back.out(2)',
    scrollTrigger: { trigger: '#pista', start: 'top 71%' },
  })
  gsap.from('.illustrations article', {
    y: 70,
    opacity: 0,
    rotation: 5,
    stagger: 0.11,
    duration: 0.7,
    ease: 'power3.out',
    scrollTrigger: { trigger: '.illustrations', start: 'top 88%' },
  })
  gsap.from('#preguntas details', {
    y: 32,
    opacity: 0,
    stagger: 0.065,
    duration: 0.5,
    scrollTrigger: { trigger: '#preguntas', start: 'top 78%' },
  })
  const pie = document.getElementById('pie')
  new ResizeObserver(() => ScrollTrigger.refresh()).observe(document.querySelector('#preguntas'))
  ScrollTrigger.create({
    trigger: pie,
    start: 'top bottom',
    end: 'bottom bottom',
    onUpdate: (t) => {
      pie.style.setProperty('--raise', (1 - t.progress) * 46 + '%')
      pie.style.setProperty('--drift', (t.progress - 1) * 14 + '%')
    },
  })
}
const loaders = new WeakMap()
const watch = new IntersectionObserver(
  (entries) =>
    entries.forEach(async (e) => {
      const container = e.target
      const seen = loaders.get(container)
      if (!e.isIntersecting) {
        seen?.pause?.()
        return
      }
      if (seen) {
        if (!reduce) seen.play?.()
        return
      }
      loaders.set(container, true)
      try {
        const [{ default: lottie }, data] = await Promise.all([
          import('lottie-web/build/player/lottie_light.min.js'),
          fetch('./lottie/' + container.dataset.name + '.json').then((r) => r.json()),
        ])
        const animation = lottie.loadAnimation({
          container,
          renderer: 'svg',
          loop: true,
          autoplay: false,
          animationData: data,
        })
        animation.setSubframe(false)
        animation.addEventListener('DOMLoaded', () =>
          reduce ? animation.goToAndStop(12, true) : animation.play(),
        )
        loaders.set(container, animation)
      } catch {
        container.hidden = true
      }
    }),
  { rootMargin: '140px' },
)
document.querySelectorAll('.lottie').forEach((el) => watch.observe(el))
