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
  const plate = cinema.querySelector('.print-stage')
  const aperture = cinema.querySelector('.print-image')
  const paper = cinema.querySelector('.print-paper')
  let target = 0,
    ready = false,
    sw = 0,
    sh = 0,
    sx = 1,
    viewWidth = 1,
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
    panel.style.setProperty('--dawn', 1 - smooth(0.19, 0.249, t))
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
    video.poster = './media/rodeo.jpg?v=9'
    video.src = './media/rodeo.mp4?v=9'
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
    viewWidth = panel.clientWidth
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
    model?.resize(viewWidth, viewHeight)
    sx = Math.max(viewWidth / sh, viewHeight / sw) * 1.095
  }
  // Al final de la toma el propio vídeo se convierte en una foto instantánea.
  // Tanto el recorte como la cámara se calculan en píxeles del escenario.
  function framePrint(t, portrait) {
    const pull = smooth(0.9, 0.997, t)
    const photoW = Math.min(viewWidth * (portrait ? 0.77 : 0.62), viewHeight * 0.95)
    const photoH = Math.min(viewHeight * 0.56, photoW * (portrait ? 1.13 : 0.73))
    const x = ((viewWidth - photoW) / 2) * pull
    const y = ((viewHeight - photoH) / 2) * pull
    panel.style.setProperty('--nightfall', 1 - smooth(0.82, 0.9, t))
    paper.style.opacity = smooth(0.9, 0.918, t)
    plate.style.setProperty('--crop-x', x + 'px')
    plate.style.setProperty('--crop-y', y + 'px')
    aperture.style.clipPath = pull ? `inset(${y}px ${x}px)` : 'none'
    const bank = Math.sin(pull * Math.PI)
    plate.style.transform = pull
      ? `rotateZ(${-4.8 * pull}deg) rotateY(${9 * bank}deg) rotateX(${-6 * bank}deg)`
      : 'none'
    return [viewWidth - x * 2, viewHeight - y * 2]
  }
  function record(p) {
    progress = p
    const turn = smooth(0.292, 0.432, p)
    const mobileRatio = viewWidth / viewHeight
    const portrait = mobileRatio < 1
    const zoom = portrait ? smooth(0.495, 0.635, p) : smooth(0.466, 0.606, p)
    const tilt = turn * Math.PI * 0.5
    const rotated = Math.min(1.23, (viewWidth * 0.87) / sh)
    const portraitFit = portrait ? 0.98 : 1.065
    const swing = Math.sin(turn * Math.PI)
    const fit = 0.86 + (portraitFit - 0.86) * smooth(0.03, 0.16, p)
    const scale =
      (fit + (rotated - fit) * turn - (portrait ? 0.093 : 0.04) * swing) *
      Math.pow(sx / rotated, zoom)
    const exposed = zoom > 0 && scale > sx * (portrait ? 0.925 : 0.964)
    aperture.classList.toggle('exposed', exposed)
    unlock(p, scale, turn, zoom)
    const ui = smooth(0.44, 0.47, p) * (1 - smooth(0.522, 0.579, p))
    const dy = (viewHeight / 2 - phoneCenterY) * turn
    const center = `translate(-50%,-50%) translateY(${dy}px)`
    phone.style.transform = exposed
      ? center
      : `${center} rotateY(${-23 * swing}deg) rotateX(${8 * swing}deg) rotateZ(${-turn * 90}deg) scale(${scale})`
    // La imagen del sensor se mantiene nivelada mientras gira el marco.
    const vw = sw * Math.cos(tilt) + sh * Math.sin(tilt)
    const vh = sw * Math.sin(tilt) + sh * Math.cos(tilt)
    lens.style.width = vw + 1 + 'px'
    lens.style.height = vh + 1 + 'px'
    lens.style.transform = `translate(-50%,-50%) rotate(${exposed ? 0 : turn * 90}deg)`
    const leave = smooth(0.012, 0.085, p)
    heading.style.opacity = 1 - leave
    heading.style.transform = `translateY(-50%) scale(${1 + 0.14 * leave})`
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
    const [frameW, frameH] = framePrint(p, portrait)
    if (zoom > 0) {
      const topView = smooth(0.49, 0.67, reel) * (1 - smooth(0.735, 0.91, reel))
      const density = portrait ? 1 - (1 - mobileRatio * 1.08) * topView : 1
      // El teléfono y el sensor avanzan con ópticas distintas. La imagen
      // siempre cubre la abertura y no retrocede al cruzar el borde del cristal.
      const aspect = 16 / 9
      const inside = Math.max((vw + 1) * rotated, (vh + 1) * rotated * aspect)
      const outside = Math.max(frameW * 1.01, frameH * aspect * density)
      const cover = Math.max(Math.min(frameW, vw * scale), Math.min(frameH, vh * scale) * aspect)
      const width = exposed ? outside : Math.max(inside * (outside / inside) ** zoom, cover) / scale
      const pan = portrait
        ? 0.012 * (1 - smooth(0.425, 0.55, reel)) + 0.032 * smooth(0.8, 0.94, reel)
        : 0
      const x = Math.min(Math.max(0, (width - (exposed ? frameW : frameW / scale)) * 0.5), width * pan)
      video.style.width = width + 'px'
      video.style.height = width / aspect + 'px'
      video.style.transform = `translate(calc(-50% + ${x * zoom}px),-50%)`
      video.style.maskImage =
        density < 0.995 ? 'linear-gradient(transparent,#000 10% 90%,transparent)' : 'none'
    } else {
      video.style.width = video.style.height = '100%'
      const lift = swing * (7 + 9 * smooth(0.48, 0.73, turn))
      video.style.transform = `translate(-50%, ${-50 + lift}%)`
      video.style.maskImage = 'none'
    }
    // El jinete sigue dentro de la diagonal del visor durante el giro.
    video.style.objectPosition = 50 + swing * (17 + 15 * smooth(0.46, 0.69, turn)) + '% 50%'
    sync()
  }

  // El marco y los iconos solo se miden cuando el teléfono se acerca a la vista.
  function startCamera() {
    measure()
    record(0)
    // El teléfono se endereza antes del primer contacto. Así la coordenada
    // de la yema y la del icono coinciden incluso al invertir el recorrido.
    gsap
      .timeline({
        defaults: { ease: 'power2.out' },
        scrollTrigger: { trigger: cinema, start: 'top bottom', end: 'top 5%', scrub: true },
      })
      .fromTo(panel, { '--arrival': 1 }, { '--arrival': 0, duration: 0.29, ease: 'sine.inOut' }, 0.71)
      .from(
        aperture,
        { yPercent: -15, xPercent: 12, rotateY: -45, rotateZ: 15, scale: 0.69, duration: 1, ease: 'sine.inOut' },
        0,
      )
      .from(heading.firstElementChild, { xPercent: -22, opacity: 0, duration: 0.58 }, 0.28)
      .from(heading.lastElementChild, { xPercent: 22, opacity: 0, duration: 0.58 }, 0.33)
    const frame = { p: 0 }
    gsap.to(frame, {
      p: 1,
      ease: 'none',
      onUpdate: () => record(frame.p),
      scrollTrigger: {
        trigger: cinema,
        start: 'top top',
        end: 'bottom bottom',
        // El gesto y el video se dibujan en el mismo tick, incluso al invertir la dirección.
        scrub: true,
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
