import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { reduce, drawIcons } from './shared.js'
gsap.registerPlugin(ScrollTrigger)

const cinema = document.getElementById('accion')
const video = cinema.querySelector('video')
const heading = cinema.querySelector('h2')
const button = cinema.querySelector('.play-video')
const seek = cinema.querySelector('input')
const percent = cinema.querySelector('.player span')
let target = 0,
  manual = false,
  ready = false
function prepare() {
  if (video.hasAttribute('src')) return
  video.preload = 'auto'
  video.poster = './media/rodeo.jpg'
  video.src = './media/rodeo.mp4'
  video.load()
}
function present(value) {
  seek.value = String(Math.round(value * 1000))
  percent.textContent = String(Math.round(value * 100)).padStart(2, '0') + '%'
  if (reduce) return
  const fade = Math.max(1 - value * 8, 0)
  heading.style.opacity = manual ? '0' : fade
  heading.style.transform = 'scale(' + (1 + (1 - fade) * 0.32) + ')'
  video.style.filter = 'brightness(' + (manual ? 1 : 1 - fade * 0.45) + ')'
  video.style.setProperty('--movie-scale', String(1.56 + 0.34 * Math.max(0, 1 - value * 2)))
}
// Durante un desplazamiento rápido, el decodificador solo necesita el último cuadro pedido.
function sync() {
  if (
    ready &&
    !manual &&
    video.paused &&
    !video.seeking &&
    Math.abs(video.currentTime - target * video.duration) > 0.012
  )
    video.currentTime = Math.min(video.duration - 0.001, target * video.duration)
}
function scrub(value) {
  target = value
  manual = false
  video.pause()
  present(value)
  sync()
}
video.addEventListener('loadedmetadata', () => {
  ready = true
  sync()
})
video.addEventListener('seeked', sync)
video.addEventListener('timeupdate', () => {
  if (manual && ready) present(video.currentTime / video.duration)
})
video.addEventListener('error', () => {
  cinema.querySelector('.player').innerHTML =
    '<a href="./media/rodeo.mp4" download>Descargar video MP4</a>'
})
function icon(playing) {
  const label = playing ? 'Pausar' : 'Reproducir'
  button.title = label
  button.setAttribute('aria-label', label + ' video')
  button.innerHTML = '<i data-lucide="' + (playing ? 'pause' : 'play') + '"></i>'
  drawIcons()
}
video.addEventListener('play', () => icon(true))
video.addEventListener('pause', () => icon(false))
seek.addEventListener('input', () => scrub(Number(seek.value) / 1000))
async function play(restart = false) {
  prepare()
  manual = true
  if (restart || video.ended || video.currentTime >= video.duration - 0.03) video.currentTime = 0
  present(ready ? video.currentTime / video.duration : 0)
  try {
    await video.play()
  } catch {
    icon(false)
  }
}
button.addEventListener('click', () => (video.paused ? play() : video.pause()))
document.querySelector('.watch').addEventListener('click', (e) => {
  e.preventDefault()
  history.pushState(null, '', '#accion')
  cinema.scrollIntoView()
  ScrollTrigger.update()
  play(true)
})
if (!reduce)
  ScrollTrigger.create({
    trigger: cinema,
    start: 'top top',
    end: 'bottom bottom',
    onUpdate: (t) => scrub(t.progress),
  })
else cinema.querySelector('.play-hint').hidden = true
present(0)
new IntersectionObserver(
  ([e]) => {
    if (e.isIntersecting) prepare()
    else video.pause()
  },
  { rootMargin: '350px' },
).observe(cinema)

let paused = reduce
const motion = document.querySelector('.motion-toggle')
const drawings = []
let inView = false
function setMotion() {
  document.body.classList.toggle('paused', paused)
  motion.setAttribute('aria-pressed', String(paused))
  motion.innerHTML = paused
    ? '<i data-lucide="play"></i> Reproducir animaciones'
    : '<i data-lucide="pause"></i> Pausar animaciones'
  drawIcons()
  drawings.forEach((d) => (paused || !inView ? d.pause() : d.play()))
}
motion.addEventListener('click', () => {
  paused = !paused
  setMotion()
})
setMotion()
let loaded = false
new IntersectionObserver(
  async ([e]) => {
    inView = e.isIntersecting
    if (inView && !loaded) {
      loaded = true
      const { default: lottie } = await import('lottie-web/build/player/lottie_light.min.js')
      document.querySelectorAll('.lottie').forEach(async (container) => {
        let animationData
        try {
          const response = await fetch('./lottie/' + container.dataset.name + '.json')
          if (!response.ok) throw new Error(response.status)
          animationData = await response.json()
        } catch {
          container.hidden = true
          return
        }
        const animation = lottie.loadAnimation({
          container,
          renderer: 'svg',
          loop: true,
          autoplay: false,
          animationData,
        })
        animation.setSubframe(false)
        animation.addEventListener('DOMLoaded', () => {
          if (!inView || paused) animation.goToAndStop(12, true)
          else animation.play()
        })
        drawings.push(animation)
      })
    }
    drawings.forEach((d) => (paused || !inView ? d.pause() : d.play()))
  },
  { rootMargin: '180px' },
).observe(document.getElementById('pista'))
