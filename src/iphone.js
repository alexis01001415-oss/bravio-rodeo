import { gsap } from 'gsap'
const range = (a, b, t) => Math.max(0, Math.min(1, (t - a) / (b - a)))
const smooth = (a, b, t) => {
  const n = range(a, b, t)
  return n * n * (3 - 2 * n)
}

export function initPhone(reduce, signal) {
  const cinema = document.querySelector('#accion')
  const video = cinema.querySelector('video')
  const phone = cinema.querySelector('.phone')
  const panel = cinema.querySelector('.cinema')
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
  const el = (name) => cinema.querySelector('.' + name)

  const mobile = el('mobile-ui')
  const home = el('phone-home')
  const lock = el('lockscreen')
  const scan = el('scanner')
  const hand = el('finger')
  const bar = el('home-bar')
  const status = el('status-line')
  const shutter = el('capture-ring').firstChild
  const camera = el('camera-ui')
  const touch = el('camera-app')

  let model,
    progress = 0,
    cameraX = 0.8375,
    cameraY = 0.3
  // La posición de la yema se expresa en coordenadas locales del cristal.
  // La trayectoria, el giro de la muñeca y la presión son reversibles con el scroll.
  const gesture = { x: 0.63, y: 1.54, roll: 0.1, press: 0 }
  const path = gsap
    .timeline({ paused: true, defaults: { ease: 'power2.inOut' } })
    .to(gesture, { x: 0.5, y: 0.986, roll: -0.047, duration: 0.046 }, 0)
    .to(gesture, { press: 1, duration: 0.01 }, 0.044)
    .to(gesture, { y: 0.606, roll: 0.007, duration: 0.062 }, 0.059)
    .to(gesture, { press: 0, duration: 0.018 }, 0.111)
    .to(gesture, { x: 0.52, y: 0.655, roll: 0.065, duration: 0.032 }, 0.125)
    .to(gesture, { x: () => cameraX, y: () => cameraY, roll: -0.115, duration: 0.06 }, 0.158)
    .to(gesture, { press: 1, duration: 0.013 }, 0.215)
    .to(gesture, { press: 0, duration: 0.012 }, 0.231)
    .to(gesture, { x: 1.07, y: 1.6, roll: 0.16, duration: 0.068 }, 0.24)
  function fingertips(t, scale) {
    hand.hidden = t > 0.31 || t < 0.004 || !sh
    if (hand.hidden) return
    path.time(t)
    const { x, y, roll, press } = gesture
    const width = sw * scale
    const tipX = phoneCenterX + width * (x - 0.5)
    const tipY = phoneCenterY + sh * scale * (y - 0.5)
    const contact = hand.firstElementChild
    contact.style.cssText =
      'left:' + tipX + 'px;top:' + tipY + 'px;width:' + width * 0.24 + 'px;opacity:' + press
    hand.style.opacity = smooth(0.004, 0.03, t) * (1 - smooth(0.274, 0.31, t))
    model?.draw(tipX, tipY, width, roll, press)
  }
  let phoneCenterX, phoneCenterY
  function iconCenter(element) {
    let x = element.offsetWidth / 2,
      y = element.offsetHeight / 2
    for (let n = element; n && n !== screen; n = n.offsetParent) {
      x += n.offsetLeft
      y += n.offsetTop
    }
    return [x / sw, y / sh]
  }
  function unlock(t, scale, turn, zoom) {
    const swipe = smooth(0.059, 0.121, t),
      scanning = smooth(0.092, 0.116, t) * (1 - smooth(0.161, 0.186, t)),
      ok = smooth(0.13, 0.144, t)
    const open = smooth(0.157, 0.202, t)
    const app = smooth(0.234, 0.285, t)
    const tap = smooth(0.214, 0.23, t) * (1 - smooth(0.23, 0.238, t))
    const stop = smooth(0.443, 0.468, t)
    panel.style.setProperty('--dawn', t < 0.25 ? 1 : 0)
    panel.style.setProperty('--curtain', (1 - smooth(0.036, 0.25, t)) * 80 + 'vmax')
    phone.style.setProperty('--camOn', app)
    phone.style.setProperty('--glint', Math.sin(turn * Math.PI) * 0.54)
    phone.style.setProperty('--shine-at', -25 + turn * 145 + '%')
    phone.style.setProperty('--hardware', 1 - smooth(0.06, 0.71, zoom))
    fingertips(t, scale)
    mobile.style.display = app === 1 ? 'none' : 'block'
    mobile.style.opacity = 1 - app
    mobile.style.transform = 'scale(' + (1 + 0.06 * swipe + 0.65 * app) + ')'
    lock.style.transform = 'translateY(' + (-swipe * 6 - open * 35) + '%)'
    lock.querySelector('.day').style.opacity = 1 - smooth(0.08, 0.106, t)
    lock.style.opacity = 1 - open
    lock.children[0].style.display = ok > 0.52 ? 'none' : 'block'
    lock.children[1].style.display = ok > 0.52 ? 'block' : 'none'
    scan.style.opacity = scanning
    scan.style.transform = 'translateX(-50%) scale(' + (scanning * 0.61 + 0.39) + ')'
    scan.children[0].style.opacity = 1 - ok
    scan.children[1].style.opacity = ok
    scan.children[2].style.top = range(0.101, 0.134, t) * 100 + '%'
    home.style.opacity = open
    home.style.transform = 'scale(' + (1.58 - open * 0.58) + ')'
    status.firstElementChild.textContent = open < 0.8 ? 'Telcel' : '9:41'
    status.style.opacity = 1 - app
    touch.style.transform = 'scale(' + (1 - 0.16 * tap) + ')'
    bar.style.opacity = (1 - smooth(0.05, 0.09, t) + smooth(0.165, 0.201, t)) * (1 - turn)
    bar.style.transform = 'translateY(' + -swipe * (1 - open) * sh * 0.24 + 'px)'
    camera.querySelector('.optics').style.opacity = 1 - smooth(0.365, 0.433, t)
    camera.querySelector('.lens-select').style.opacity = 1 - smooth(0.334, 0.412, t)
    camera.querySelector('.mode').style.opacity = 1 - smooth(0.348, 0.423, t)
    camera.querySelector('.reverse-lens').style.transform = 'rotate(' + turn * 90 + 'deg)'
    camera.style.opacity = app * (1 - smooth(0.16, 0.68, zoom))
    camera.style.transform = 'scale(' + (0.88 + 0.12 * app) + ')'
    shutter.style.borderRadius = 50 - stop * 38 + '%'
    shutter.style.transform = 'scale(' + (1 - 0.55 * stop) + ')'
    const cx = cameraX * 100,
      cy = cameraY * 100
    lens.style.clipPath =
      app < 1
        ? 'inset(' +
          cy * (1 - app) +
          '% ' +
          (100 - cx) * (1 - app) +
          '% ' +
          (100 - cy) * (1 - app) +
          '% ' +
          cx * (1 - app) +
          '% round ' +
          (1 - app) * 14 +
          '%)'
        : 'none'
  }

  function prepare() {
    if (video.hasAttribute('src')) return
    video.preload = 'auto'
    video.poster = './media/rodeo.jpg?v=7'
    video.src = './media/rodeo.mp4?v=7'
    video.load()
  }
  // Durante un desplazamiento rápido, se conserva el fotograma solicitado más reciente.
  function sync() {
    if (!ready || video.seeking || reduce) return
    const time = Math.min(video.duration - 0.001, target * video.duration)
    if (Math.abs(video.currentTime - time) > 0.012) video.currentTime = time
  }
  video.addEventListener(
    'loadedmetadata',
    () => {
      ready = true
      sync()
    },
    { signal },
  )
  video.addEventListener('seeked', sync, { signal })
  function measure() {
    sw = screen.clientWidth
    sh = screen.clientHeight
    viewHeight = panel.clientHeight
    phoneCenterX = phone.offsetLeft
    phoneCenterY = phone.offsetTop
    if (sw && sh) {
      const hidden = mobile.style.display === 'none'
      if (hidden) mobile.style.display = 'block'
      const center = iconCenter(touch.firstElementChild)
      cameraX = 0.5 + (center[0] - 0.5) * 1.06
      cameraY = 0.5 + (center[1] - 0.5) * 1.06
      if (hidden) mobile.style.display = 'none'
      path.invalidate()
    }
    model?.resize(panel.clientWidth, viewHeight)
    sx = Math.max(innerWidth / sh, viewHeight / sw) * 1.095
  }
  function record(p) {
    progress = p
    const turn = smooth(0.292, 0.432, p)
    const mobileRatio = innerWidth / viewHeight
    const portrait = mobileRatio < 1
    const zoom = portrait ? smooth(0.495, 0.635, p) : smooth(0.466, 0.606, p)
    const tilt = turn * Math.PI * 0.5
    const rotated = Math.min(1.08, (innerWidth * 0.88) / sh)
    const portraitFit = portrait ? 0.98 : 1.065
    const scale =
      (0.86 + (portraitFit - 0.86) * smooth(0.03, 0.16, p) + (rotated - portraitFit) * turn) *
      Math.pow(sx / rotated, zoom)
    unlock(p, scale, turn, zoom)
    const ui = smooth(0.44, 0.47, p) * (1 - smooth(0.522, 0.579, p))
    phone.style.transform =
      'translate(-50%,-50%) translateY(' +
      (innerWidth <= 900 && innerHeight > innerWidth ? 0 : -3) * turn +
      'svh) rotateY(' +
      -12 * Math.sin(turn * Math.PI) +
      'deg) rotate(' +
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
    heading.style.opacity = 1 - smooth(0.012, 0.085, p)
    focus.style.opacity = ui
    focus.style.transform = 'scale(' + (1.16 - 0.16 * smooth(0.438, 0.48, p)) + ')'
    recording.style.opacity = ui
    target = range(0.463, 0.984, p)
    const frames = Math.round(target * 143)
    displayTime.textContent =
      '00:0' + Math.floor(frames / 24) + ':' + String(frames % 24).padStart(2, '0')
    const reel = 0.235 + target * 0.745
    // Una vez fuera del marco, la toma ocupa la ventana útil. La cara y la
    // montura cambian de posición en el pase de Blender. En vertical se sigue
    // ese recorrido y se abre el encuadre para ver la cama desde arriba.
    const full = smooth(0.43, 1, zoom)
    if (full > 0) {
      const topView = smooth(0.49, 0.67, reel) * (1 - smooth(0.735, 0.91, reel))
      const density = portrait ? 1 - (1 - mobileRatio * 1.08) * topView : 1
      const width = Math.max(innerWidth * 1.01, ((viewHeight * 16) / 9) * density) / scale
      const height = (width * 9) / 16
      const pan = portrait
        ? 0.012 * (1 - smooth(0.425, 0.55, reel)) + 0.032 * smooth(0.8, 0.94, reel)
        : 0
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
    video.style.objectPosition = '50% 50%'
    sync()
  }

  // El marco y los iconos solo se miden cuando el teléfono se acerca a la vista.
  function startCamera() {
    measure()
    record(0)
    const frame = { p: 0 }
    gsap.to(frame, {
      p: 1,
      ease: 'none',
      onUpdate: () => record(frame.p),
      scrollTrigger: {
        trigger: cinema,
        start: 'top top',
        end: 'bottom bottom',
        scrub: 0.14,
        onRefresh: () => {
          measure()
          record(frame.p)
        },
      },
    })
  }
  const nearby = new IntersectionObserver(
    async ([entry]) => {
      if (!entry.isIntersecting || signal.aborted) return
      nearby.disconnect()
      panel.classList.add('prepared')
      prepare()
      if (reduce) return
      const tracking = gsap.context(startCamera)
      signal.addEventListener('abort', () => tracking.revert(), { once: true })
      try {
        const { createHand } = await import('./hand.js')
        if (signal.aborted) return
        model = await createHand(hand, signal)
        if (!model || signal.aborted) return
        measure()
        record(progress)
      } catch {
        hand.dataset.ready = 'touch'
      }
    },
    { rootMargin: '1450px' },
  )
  nearby.observe(cinema)
  signal.addEventListener(
    'abort',
    () => {
      nearby.disconnect()
      phone.onclick = phone.onkeydown = null
    },
    { once: true },
  )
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
}
