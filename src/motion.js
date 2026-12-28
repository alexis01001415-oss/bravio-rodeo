import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { reduce } from './shared.js'
gsap.registerPlugin(ScrollTrigger)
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
