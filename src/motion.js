import { initFamily } from './family'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)
export function initMotion(reduce, signal) {
  const gallery = document.querySelector('.events')
  const track = gallery.querySelector('.track')
  const loaders = new Map()
  const art = [...gallery.querySelectorAll('.event-art')]
  const seekPoster = (el) => {
    const player = loaders.get(el)
    if (player?.goToAndStop) player.goToAndStop(+el.dataset.frame || 42, true)
  }
  if (!reduce) {
    let distance = 0
    function measureGallery() {
      distance = Math.max(0, track.scrollWidth - gallery.clientWidth)
      gallery.style.height = innerHeight + distance * 1.38 + 'px'
    }
    measureGallery()
    ScrollTrigger.addEventListener('refreshInit', measureGallery)
    signal.addEventListener(
      'abort',
      () => ScrollTrigger.removeEventListener('refreshInit', measureGallery),
      { once: true },
    )
    const travel = gsap.timeline({
      scrollTrigger: {
        trigger: gallery,
        start: 'top top',
        end: 'bottom bottom',
        scrub: 0.26,
        invalidateOnRefresh: true,
      },
    })
    const cards = [...gallery.querySelectorAll('.scene')]
    // En móvil, el recorrido desacelera al centrar el cartel y su texto.
    const center = (card) =>
      gsap.utils.clamp(
        0,
        distance,
        card.offsetLeft + (card.offsetWidth - gallery.clientWidth) * 0.5,
      )
    const compact = () => matchMedia('(max-width: 900px) and (orientation: portrait)').matches
    const drive = { step: 0 }
    let portrait
    let stops = [],
      centers = [],
      span = 1
    function waypoints() {
      portrait = compact()
      centers = cards.map((card) => card.offsetLeft + card.offsetWidth / 2)
      span = gallery.clientWidth
      stops = [0, ...cards.map(center)]
      stops[cards.length] = distance
    }
    waypoints()
    ScrollTrigger.addEventListener('refreshInit', waypoints)
    signal.addEventListener(
      'abort',
      () => ScrollTrigger.removeEventListener('refreshInit', waypoints),
      { once: true },
    )
    const translate = gsap.quickSetter(track, 'x', 'px')
    travel.to(
      drive,
      {
        step: cards.length,
        duration: 1,
        ease: 'none',
        onUpdate: () => {
          const step = Math.min(cards.length - 1, Math.floor(drive.step))
          const t = drive.step - step
          const amount = portrait
            ? stops[step] + (stops[step + 1] - stops[step]) * t * t * (3 - 2 * t)
            : (distance * drive.step) / cards.length
          translate(-amount)
          art.forEach((poster, i) => {
            const u = (centers[i] - amount) / span
            const frame = Math.round(gsap.utils.clamp(0, 1, (1.26 - u) / 1.52) * 89) + 1
            if (+poster.dataset.frame !== frame) {
              poster.dataset.frame = frame
              seekPoster(poster)
            }
          })
        },
      },
      0,
    )
    cards.forEach((card, i) => {
      travel.fromTo(
        card.querySelector('.photo'),
        { yPercent: 9, rotation: i % 2 ? 7 : -7 },
        { yPercent: 0, rotation: i % 2 ? 1.7 : -1.7, duration: 0.22, ease: 'power2.out' },
        Math.max(0, (i - 0.9) * 0.185),
      )
      travel.fromTo(
        card.querySelector('.photo > div'),
        { scale: 1.12 },
        { scale: 1, duration: 0.32, ease: 'sine.out' },
        Math.max(0, (i - 0.9) * 0.185),
      )
    })
    gallery.addEventListener(
      'focusin',
      (e) => {
        if (distance && e.target.matches('a:focus-visible')) {
          const item = e.target.closest('article')
          const ratio = compact()
            ? (cards.indexOf(item) + 1) / cards.length
            : gsap.utils.clamp(
                0,
                1,
                (item.offsetLeft + item.offsetWidth / 2 - innerWidth / 2) / distance,
              )
          window.scrollTo(0, gallery.offsetTop + ratio * (gallery.offsetHeight - innerHeight))
        }
      },
      { signal },
    )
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
    initFamily(signal)
    for (const label of ['.lead em', '#pista h2 em', '#contacto h2 em', '#faq-title']) {
      gsap.fromTo(
        label,
        { '--paint': '0%' },
        {
          '--paint': '100%',
          ease: 'none',
          scrollTrigger: { trigger: label, start: 'top 94%', end: 'top 54%', scrub: 0.22 },
        },
      )
    }
    gsap.from('.ranch-directory > *', {
      y: 35,
      opacity: 0,
      stagger: 0.075,
      duration: 0.65,
      scrollTrigger: { trigger: '.ranch-directory', start: 'top 96%' },
    })
    const pie = document.getElementById('pie')
    const form = document.querySelector('.form-wrap')
    const sizeForm = new ResizeObserver(([entry]) =>
      form.style.setProperty('--form-h', entry.contentRect.height + 'px'),
    )
    sizeForm.observe(form)
    signal.addEventListener('abort', () => sizeForm.disconnect(), { once: true })
    const heights = new WeakMap()
    const resize = new ResizeObserver((entries) => {
      let changed = false
      for (const { target, contentRect } of entries) {
        if (heights.has(target) && heights.get(target) !== contentRect.height) changed = true
        heights.set(target, contentRect.height)
      }
      if (changed) ScrollTrigger.refresh()
    })
    resize.observe(document.querySelector('#preguntas'))
    resize.observe(document.querySelector('#peques'))
    signal.addEventListener('abort', () => resize.disconnect(), { once: true })
    ScrollTrigger.create({
      trigger: pie,
      start: 'top bottom',
      end: 'top top',
      onUpdate: (t) => {
        pie.style.setProperty('--raise', (1 - t.progress) * 42 + '%')
        pie.style.setProperty('--drift', (t.progress - 1) * 12 + '%')
        pie.style.setProperty('--sun', (1 - t.progress) * 75 + '%')
      },
    })
  }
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
          if (!reduce && !container.classList.contains('event-art')) seen.play?.()
          return
        }
        loaders.set(container, true)
        try {
          const [{ default: lottie }, data] = await Promise.all([
            import('lottie-web/build/player/lottie_light.min.js'),
            fetch('./lottie/' + container.dataset.name + '.json?v=6').then((r) => r.json()),
          ])
          if (signal.aborted) return
          const animation = lottie.loadAnimation({
            container,
            renderer: 'svg',
            rendererSettings: { preserveAspectRatio: 'xMidYMid slice' },
            loop: true,
            autoplay: false,
            animationData: data,
          })
          animation.setSubframe(false)
          loaders.set(container, animation)
          animation.addEventListener('DOMLoaded', () => {
            if (container.classList.contains('event-art')) {
              seekPoster(container)
              container.parentElement.classList.add('inked')
            } else if (reduce) animation.goToAndStop(12, true)
            else animation.play()
          })
        } catch {
          container.hidden = true
        }
      }),
    { rootMargin: '140px' },
  )
  document.querySelectorAll('.lottie').forEach((el) => watch.observe(el))
  signal.addEventListener(
    'abort',
    () => {
      watch.disconnect()
      loaders.forEach((a) => a.destroy?.())
    },
    { once: true },
  )
}
