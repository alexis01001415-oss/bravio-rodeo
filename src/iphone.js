import './iphone.css'
import {
  createIcons,
  Signal,
  Wifi,
  BatteryFull,
  Flashlight,
  Camera,
  LockKeyhole,
  LockKeyholeOpen,
  ScanFace,
  CircleCheck,
  SwitchCamera,
  Zap,
  Video,
  Music2,
  Phone,
  MessageCircle,
  Mail,
  Compass,
  MapPin,
  Heart,
  CloudSun,
  CalendarDays,
  NotebookPen,
  Images,
  Aperture,
  Clock,
  Settings,
  Radio,
  Calculator,
  GalleryHorizontal,
} from 'lucide'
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

const tileData = [
  ['Video', 'FaceTime', '#24c635'],
  ['CalendarDays', 'Calendario', '#d33b2e'],
  ['Images', 'Fotos', '#db7812'],
  ['Clock', 'Reloj', '#ffffff'],
  ['Mail', 'Correo', '#1685ed'],
  ['MapPin', 'Mapas', '#55b272'],
  ['CloudSun', 'Clima', '#076cc2'],
  ['Camera', 'Cámara', '#c9c9cb'],
  ['NotebookPen', 'Notas', '#e2ad12'],
  ['Heart', 'Salud', '#fb4d61'],
  ['Calculator', 'Calculadora', '#242320'],
  ['Settings', 'Ajustes', '#6a6b6e'],
  ['Aperture', 'Estudio', '#6d41a8'],
  ['Radio', 'Radio', '#db3760'],
  ['GalleryHorizontal', 'Libros', '#d9770e'],
  ['Compass', 'Brújula', '#222329'],
]
const dock = [
  ['Phone', '#3aca31'],
  ['Compass', '#007eea'],
  ['MessageCircle', '#37c748'],
  ['Music2', '#ed254c'],
]
const glyph = (name) => '<svg data-lucide="' + name + '"></svg>'
const icon = (name, bg) => '<i style="--tile:' + bg + '">' + glyph(name) + '</i>'
let mobile, home, lock, scan, hand, bar, status, shutter, camera, touch
function buildPhone() {
  phone.insertAdjacentHTML(
    'afterbegin',
    [1, 2, 3, 4].map((n) => '<i class="rocker r' + n + '"></i>').join(''),
  )
  screen.insertAdjacentHTML(
    'beforeend',
    '<div class="mobile-ui" aria-hidden="true">' +
      '<div class="phone-home">' +
      tileData
        .map(
          ([name, label, bg]) =>
            '<div class="' +
            name.toLowerCase() +
            '-app">' +
            icon(name, bg) +
            '<span>' +
            label +
            '</span></div>',
        )
        .join('') +
      '<div class="dock">' +
      dock.map((data) => icon(...data)).join('') +
      '</div><span class="search-pill">Buscar</span></div>' +
      '<div class="lockscreen">' +
      glyph('LockKeyhole') +
      glyph('LockKeyholeOpen') +
      '<span class="day">Sábado, 14 de junio</span><span class="clock">9:41</span><i class="lock-tool">' +
      glyph('Flashlight') +
      '</i><i class="lock-tool">' +
      glyph('Camera') +
      '</i></div></div>' +
      '<div class="status-line" aria-hidden="true"><span>MX</span><i>' +
      glyph('Signal') +
      glyph('Wifi') +
      glyph('BatteryFull') +
      '</i></div>' +
      '<div class="home-bar"></div><div class="scanner" aria-hidden="true">' +
      glyph('ScanFace') +
      glyph('CircleCheck') +
      '<i></i></div>' +
      '<div class="camera-ui" aria-hidden="true"><div class="optics">' +
      glyph('Zap') +
      '<span>00:00:00</span><b>4K · 24</b></div>' +
      '<div class="mode"><span>CINE</span><strong>VIDEO</strong><span>FOTO</span></div>' +
      '<div class="lens-select"><span>0.5</span><span>1×</span><span>2</span><span>5</span></div>' +
      '<i class="reel"></i><span class="capture-ring"><i></i></span><i class="reverse-lens">' +
      glyph('SwitchCamera') +
      '</i></div>',
  )
  panel.insertAdjacentHTML(
    'beforeend',
    '<img class="finger" src="./art/mano.webp" alt="" loading="lazy" draggable="false">',
  )
  createIcons({
    root: screen,
    icons: {
      Signal,
      Wifi,
      BatteryFull,
      Flashlight,
      Camera,
      LockKeyhole,
      LockKeyholeOpen,
      ScanFace,
      CircleCheck,
      SwitchCamera,
      Zap,
      Video,
      Music2,
      Phone,
      MessageCircle,
      Mail,
      Compass,
      MapPin,
      Heart,
      CloudSun,
      CalendarDays,
      NotebookPen,
      Images,
      Aperture,
      Clock,
      Settings,
      Radio,
      Calculator,
      GalleryHorizontal,
    },
    attrs: { 'aria-hidden': 'true' },
  })
  mobile = el('mobile-ui')
  home = el('phone-home')
  lock = el('lockscreen')
  scan = el('scanner')
  hand = el('finger')
  bar = el('home-bar')
  status = el('status-line')
  shutter = el('capture-ring').firstChild
  camera = el('camera-ui')
  touch = el('camera-app')
  for (const child of [...lock.querySelectorAll(':scope > svg')]) child.classList.add('lock')
}
// Coordenadas relativas a la pantalla. El último punto lleva la muñeca fuera de cuadro.
const points = [
  [0, 0.69, 1.53, 1.05, -31],
  [0.047, 0.51, 0.965, 0.99, -18],
  [0.062, 0.51, 0.961, 0.95, -18],
  [0.119, 0.457, 0.62, 0.965, -23],
  [0.162, 0.5, 0.649, 1.01, -28],
  [0.218, 0.825, 0.301, 0.978, -16],
  [0.231, 0.825, 0.301, 0.93, -16],
  [0.244, 0.825, 0.304, 0.98, -15],
  [0.307, 1.01, 1.62, 1.07, -33],
]
function fingertips(t, scale, portrait) {
  hand.hidden = t > 0.311 || t < 0.005
  if (hand.hidden) return
  const i = points.findLastIndex(([p]) => t >= p)
  const a = points[i],
    b = points[Math.min(i + 1, points.length - 1)]
  const [_, x, y, s, r] = a.map((v, j) => v + (b[j] - v) * smooth(a[0], b[0] + 0.0001, t))
  const depth = sw * scale
  const tipX = innerWidth * 0.5 + depth * (x - 0.5),
    tipY = viewHeight * (portrait && innerWidth <= 900 ? 0.5 : 0.53) + sh * scale * (y - 0.5)
  const size = depth * (portrait ? 1.63 : 1.44)
  hand.style.width = size + 'px'
  hand.style.transformOrigin = '88.94% 4.84%'
  hand.style.transform =
    'translate3d(calc(' +
    tipX +
    'px - 88.94%), calc(' +
    tipY +
    'px - 4.84%),0) rotate(' +
    (r - 22) +
    'deg) scale(' +
    s +
    ')'
  hand.style.opacity = smooth(0.005, 0.035, t) * (1 - smooth(0.269, 0.307, t))
}
function unlock(t, scale, portrait, turn, zoom) {
  const swipe = smooth(0.059, 0.121, t),
    scanning = smooth(0.092, 0.116, t) * (1 - smooth(0.161, 0.186, t)),
    ok = smooth(0.13, 0.144, t)
  const open = smooth(0.157, 0.202, t)
  const app = smooth(0.234, 0.285, t)
  const tap = smooth(0.214, 0.23, t) * (1 - smooth(0.23, 0.238, t))
  const stop = smooth(0.443, 0.468, t)
  panel.style.setProperty('--dawn', t < 0.25 ? 1 : 0)
  panel.style.setProperty('--curtain', (1 - smooth(0.036, 0.25, t)) * 80 + 'vmax')
  phone.style.setProperty('--glint', Math.sin(turn * Math.PI) * 0.52)
  phone.style.setProperty('--shine-at', -25 + turn * 145 + '%')
  phone.style.setProperty('--hardware', 1 - smooth(0.06, 0.71, zoom))
  fingertips(t, scale, portrait)
  mobile.style.display = app === 1 ? 'none' : 'block'
  mobile.style.opacity = 1 - app
  mobile.style.transform = 'scale(' + (1 + 0.06 * swipe + 0.48 * app) + ')'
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
  home.style.transform = 'scale(' + (1.4 - open * 0.4) + ')'
  status.firstElementChild.textContent = open < 0.8 ? 'MX' : '9:41'
  status.style.opacity = 1 - app
  touch.style.transform = 'scale(' + (1 - 0.16 * tap) + ')'
  bar.style.opacity = (1 - smooth(0.05, 0.09, t) + smooth(0.165, 0.201, t)) * (1 - turn)
  bar.style.transform = 'translateY(' + -swipe * (1 - open) * sh * 0.24 + 'px)'
  camera.querySelector('.optics').style.opacity = 1 - smooth(0.365, 0.433, t)
  camera.querySelector('.lens-select').style.opacity = 1 - smooth(0.334, 0.412, t)
  camera.querySelector('.mode').style.opacity = 1 - smooth(0.348, 0.423, t)
  camera.querySelector('.reverse-lens').style.transform = 'rotate(' + turn * 90 + 'deg)'
  camera.style.opacity = 1 - smooth(0.16, 0.68, zoom)
  shutter.style.borderRadius = 50 - stop * 38 + '%'
  shutter.style.transform = 'scale(' + (1 - 0.55 * stop) + ')'
  lens.style.clipPath = app < 1 ? 'circle(' + app * 113 + '% at 82.5% 30.1%)' : 'none'
}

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
  viewHeight = panel.clientHeight
  sx = Math.max(innerWidth / sh, viewHeight / sw) * 1.095
}
function record(p) {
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
  unlock(p, scale, portrait, turn, zoom)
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
      ? 0.27 * (1 - smooth(0.425, 0.55, reel)) + 0.19 * smooth(0.8, 0.94, reel)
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
  video.style.objectPosition = 39 + 11 * turn + '% 50%'
  sync()
}
if (!reduce) {
  buildPhone()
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
