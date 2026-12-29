import { initFamily } from './family'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)
export function initMotion(reduce, signal) {
  const gallery = document.querySelector('.events')
  const track = gallery.querySelector('.track')
  const loaders = new Map()
  if (!reduce) {
    const cards = [...gallery.querySelectorAll('.scene')]
    const photos = cards.map((card) => card.querySelector('.photo'))
    const compact = () => matchMedia('(max-width: 900px) and (orientation: portrait)').matches
    const unit = gsap.utils.clamp(0, 1)
    const drive = { step: 0 }
    let distance, portrait, stops, centers, span
    const center = (card) =>
      gsap.utils.clamp(0, distance, card.offsetLeft + (card.offsetWidth - span) * 0.5)
    // La cámara pasa frente a las estampas. La ilustración viaja más despacio
    // que el marco. Medimos la vía sin las transformaciones para evitar saltos.
    function project() {
      const step = Math.min(cards.length - 1, Math.floor(drive.step))
      const t = drive.step - step
      const amount = portrait
        ? stops[step] + (stops[step + 1] - stops[step]) * t * t * (3 - 2 * t)
        : (distance * drive.step) / cards.length
      // La entrada vertical usa la propiedad CSS translate. Si GSAP la incorpora
      // a la matriz de X, el primer desplazamiento queda fijo al recorrer el álbum.
      track.style.transform = `translate3d(${-amount}px, 0, 0)`
      const turn = drive.step / cards.length
      gallery.style.setProperty('--arc', turn * 125 + 'deg')
      gallery.style.setProperty('--cross', -turn * 46 + 'vw')
      gallery.style.setProperty('--warm', Math.sin(turn * Math.PI) ** 2)
      cards.forEach((card, i) => {
        const u = (centers[i] - amount) / span
        const lateral = Math.sin((unit(u) - 0.5) * Math.PI)
        const depth = lateral * lateral
        const angle = (i % 2 ? 1 : -1) * (1.6 + depth * 5.5)
        card.style.setProperty('--float', depth * 4 - 1 + 'svh')
        card.style.setProperty('--ink-light', (0.62 + 0.38 * (1 - depth)).toFixed(3))
        const frame = photos[i]
        frame.style.transform = `rotateY(${-lateral * 32}deg) rotateZ(${angle}deg) scale(${1.034 - 0.19 * depth})`
        frame.firstElementChild.style.transform = `translateX(${-lateral * 4.7}%) scale(${1 + 0.085 * depth})`
      })
    }
    function layout() {
      portrait = compact()
      span = gallery.clientWidth
      distance = Math.max(0, track.offsetWidth - span)
      gallery.style.height = innerHeight + distance * 1.38 + 'px'
      centers = cards.map((card) => card.offsetLeft + card.offsetWidth / 2)
      stops = [0, ...cards.map(center)]
      stops[cards.length] = distance
      project()
    }
    layout()
    ScrollTrigger.addEventListener('refreshInit', layout)
    signal.addEventListener(
      'abort',
      () => {
        ScrollTrigger.removeEventListener('refreshInit', layout)
        gallery.style.removeProperty('height')
        track.style.removeProperty('transform')
        for (const photo of photos) {
          photo.style.removeProperty('transform')
          photo.firstElementChild.style.removeProperty('transform')
        }
      },
      { once: true },
    )
    gsap.to(drive, {
      step: cards.length,
      ease: 'none',
      onUpdate: project,
      scrollTrigger: {
        trigger: gallery,
        start: 'top top',
        end: 'bottom bottom',
        scrub: 0.24,
        onRefresh: project,
        invalidateOnRefresh: true,
      },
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
    // Después de la foto, las tres ilustraciones se asientan como
    // estampas independientes. El desplazamiento se puede invertir.
    gsap.from('#pista h2 em', {
      rotate: -7,
      yPercent: 28,
      scale: 1.12,
      opacity: 0.15,
      ease: 'power2.out',
      scrollTrigger: { trigger: '#pista h2', start: 'top 94%', end: 'top 56%', scrub: 0.24 },
    })
    // El recorrido impreso se dibuja mientras aterrizan las tres ilustraciones.
    gsap.fromTo(
      '.trail path',
      { strokeDashoffset: 1 },
      {
        strokeDashoffset: 0,
        ease: 'none',
        scrollTrigger: { trigger: '.illustrations', start: 'top 96%', end: 'top 36%', scrub: 0.24 },
      },
    )
    gsap.fromTo(
      '.faq-stamp',
      { rotation: -15, yPercent: 8 },
      {
        rotation: 10,
        yPercent: -7,
        ease: 'none',
        scrollTrigger: {
          trigger: '#preguntas',
          start: 'top bottom',
          end: 'bottom top',
          scrub: 0.35,
        },
      },
    )
    gsap.to('.print-stage', {
      scale: 0.67,
      yPercent: 21,
      opacity: 0,
      ease: 'sine.inOut',
      scrollTrigger: { trigger: '#pista', start: 'top bottom', end: 'top 13%', scrub: 0.24 },
    })
    gsap.to('.form-wrap', {
      scale: 0.92,
      opacity: 0.22,
      transformOrigin: '50% 20%',
      ease: 'sine.in',
      scrollTrigger: { trigger: '#pie', start: 'top bottom', end: 'top top', scrub: 0.24 },
    })
    const stamps = gsap.utils.toArray('.illustrations article')
    stamps.forEach((stamp, i) => {
      const flip = gsap.timeline({
        scrollTrigger: {
          trigger: stamp,
          start: 'top 102%',
          end: 'top 55%',
          scrub: 0.22,
        },
      })
      flip
        .from(
          stamp.querySelector('.lottie'),
          {
            transformPerspective: 880,
            yPercent: 13,
            rotationY: i === 1 ? -28 : 25,
            rotation: (i - 1) * 9,
            scale: 0.8,
            duration: 0.72,
            ease: 'power2.out',
            opacity: 0.12,
          },
          i * 0.07,
        )
        .from(
          stamp.querySelectorAll('h3,p'),
          {
            y: 15,
            opacity: 0,
            duration: 0.43,
            ease: 'power1.out',
            stagger: 0.08,
          },
          0.18 + i * 0.07,
        )
    })
    // Las preguntas son controles. La entrada mueve el papel sin ocultar
    // un enlace directo o el foco del teclado.
    gsap.from('#preguntas .answers', {
      y: 24,
      ease: 'power2.out',
      scrollTrigger: { trigger: '#preguntas', start: 'top bottom', end: 'top 64%', scrub: 0.21 },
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
    gsap.from('.sunset .final-mark', {
      '--mark-scale': 0.75,
      ease: 'power2.out',
      scrollTrigger: { trigger: pie, start: 'top bottom', end: 'top 18%', scrub: 0.28 },
    })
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
        pie.style.setProperty('--drift', (1 - t.progress) * 12 + '%')
        pie.style.setProperty('--sun', (1 - t.progress) * 75 + '%')
      },
    })
  }
  // La cámara desplaza las láminas. Sus ilustraciones tienen reloj propio.
  const visible = new Set()
  const update = (el) => {
    const player = loaders.get(el)
    if (!player?.isLoaded || reduce) return
    if (!document.hidden && visible.has(el)) player.play()
    else player.pause()
  }
  document.addEventListener('visibilitychange', () => loaders.forEach((_, el) => update(el)), {
    signal,
  })
  const watch = new IntersectionObserver((entries) =>
    entries.forEach(async ({ target: el, isIntersecting }) => {
      if (isIntersecting) visible.add(el)
      else visible.delete(el)
      if (!isIntersecting || loaders.has(el)) return update(el)
      loaders.set(el, null)
      try {
        const [{ default: lottie }, data] = await Promise.all([
          import('lottie-web/build/player/lottie_light.min.js'),
          fetch('./lottie/' + el.dataset.name + '.json?v=11', { signal }).then((r) => r.json()),
        ])
        if (signal.aborted) return
        const art = el.classList.contains('event-art')
        const player = lottie.loadAnimation({
          container: el,
          renderer: 'svg',
          rendererSettings: { preserveAspectRatio: 'xMidYMid slice' },
          loop: true,
          autoplay: false,
          animationData: data,
        })
        loaders.set(el, player)
        player.setSubframe(art)
        player.addEventListener('DOMLoaded', () => {
          if (signal.aborted) return
          if (art) el.parentElement.classList.add('inked')
          if (reduce) player.goToAndStop(art ? 42 : 12, true)
          else update(el)
        })
      } catch {
        if (!signal.aborted) el.hidden = true
      }
    }),
  )
  document.querySelectorAll('.lottie').forEach((el) => watch.observe(el))
  signal.addEventListener(
    'abort',
    () => {
      watch.disconnect()
      loaders.forEach((a) => a?.destroy?.())
    },
    { once: true },
  )
}
