import {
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
} from 'lucide-react'

const tileData = [
  ['Video', Video, 'FaceTime', '#24c635'],
  ['CalendarDays', CalendarDays, 'Calendario', '#d33b2e'],
  ['Images', Images, 'Fotos', '#db7812'],
  ['Clock', Clock, 'Reloj', '#ffffff'],
  ['Mail', Mail, 'Correo', '#1685ed'],
  ['MapPin', MapPin, 'Mapas', '#55b272'],
  ['CloudSun', CloudSun, 'Clima', '#076cc2'],
  ['Camera', Camera, 'Cámara', '#c9c9cb'],
  ['NotebookPen', NotebookPen, 'Notas', '#e2ad12'],
  ['Heart', Heart, 'Salud', '#fb4d61'],
  ['Calculator', Calculator, 'Calculadora', '#242320'],
  ['Settings', Settings, 'Ajustes', '#6a6b6e'],
  ['Aperture', Aperture, 'Estudio', '#6d41a8'],
  ['Radio', Radio, 'Radio', '#db3760'],
  ['GalleryHorizontal', GalleryHorizontal, 'Libros', '#d9770e'],
  ['Compass', Compass, 'Brújula', '#222329'],
]
const dock = [
  ['Phone', Phone, '#3aca31'],
  ['Compass', Compass, '#007eea'],
  ['MessageCircle', MessageCircle, '#37c748'],
  ['Music2', Music2, '#ed254c'],
]

function Pantalla() {
  return (
    <>
      <div className="mobile-ui" aria-hidden="true">
        <div className="phone-home">
          {tileData.map(([name, Icon, label, bg]) => (
            <div key={name} className={name.toLowerCase() + '-app'}>
              <i style={{ '--tile': bg }}>
                <Icon />
              </i>
              <span>{label}</span>
            </div>
          ))}
          <div className="dock">
            {dock.map(([name, Icon, bg]) => (
              <i key={name} style={{ '--tile': bg }}>
                <Icon />
              </i>
            ))}
          </div>
          <span className="search-pill">Buscar</span>
        </div>
        <div className="lockscreen">
          <LockKeyhole className="lock" />
          <LockKeyholeOpen className="lock" />
          <span className="day">Sábado, 14 de junio</span>
          <span className="clock">9:41</span>
          <i className="lock-tool">
            <Flashlight />
          </i>
          <i className="lock-tool">
            <Camera />
          </i>
        </div>
      </div>
      <div className="status-line" aria-hidden="true">
        <span>MX</span>
        <i>
          <Signal />
          <Wifi />
          <BatteryFull />
        </i>
      </div>
      <div className="home-bar"></div>
      <div className="scanner" aria-hidden="true">
        <ScanFace />
        <CircleCheck />
        <i />
      </div>
      <div className="camera-ui" aria-hidden="true">
        <div className="optics">
          <Zap />
          <span>00:00:00</span>
          <b>4K · 24</b>
        </div>
        <div className="mode">
          <span>CINE</span>
          <strong>VIDEO</strong>
          <span>FOTO</span>
        </div>
        <div className="lens-select">
          <span>0.5</span>
          <span>1×</span>
          <span>2</span>
          <span>5</span>
        </div>
        <i className="reel"></i>
        <span className="capture-ring">
          <i />
        </span>
        <i className="reverse-lens">
          <SwitchCamera />
        </i>
      </div>
    </>
  )
}

export default function Telefono() {
  return (
    <section
      id="accion"
      aria-label="Bravío en acción. Un teléfono se desbloquea, abre la cámara y gira para grabar el toro."
    >
      <div className="cinema">
        <h2>
          <span>Que quede</span> <em>grabado.</em>
        </h2>
        <div className="finger" aria-hidden="true" hidden>
          <i />
        </div>
        <div className="phone">
          {[1, 2, 3, 4].map((i) => (
            <i key={i} className={'rocker r' + i} />
          ))}
          <div className="screen">
            <div className="sensor">
              <video
                muted
                playsInline
                preload="none"
                aria-label="El toro en acción y la cama inflable desde arriba"
              ></video>
            </div>
            <div className="finder" aria-hidden="true">
              <span></span>
              <span></span>
              <span></span>
              <span></span>
            </div>
            <div className="recording" aria-hidden="true">
              <b></b>
              <time>00:00</time>
            </div>
            <div className="island"></div>
            <Pantalla />
          </div>
        </div>
      </div>
    </section>
  )
}
