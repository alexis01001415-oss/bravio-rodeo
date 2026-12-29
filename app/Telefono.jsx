import {
  Flashlight,
  Camera,
  LockKeyhole,
  LockKeyholeOpen,
  ScanFace,
  CircleCheck,
  SwitchCamera,
  Zap,
  Search,
  Radio,
  Settings,
  BookOpen,
  Music2,
  Phone,
} from 'lucide-react'
function Tile({ bg, children }) {
  return (
    <i style={{ '--tile': bg }}>
      <svg viewBox="0 0 64 64" fill="white">
        {children}
      </svg>
    </i>
  )
}
function Dial({ compass = false }) {
  return (
    <>
      <circle fill="white" cx="32" cy="32" r="28" />
      {compass && <circle cx="32" cy="32" r="26" fill="#168bea" />}
      {Array.from({ length: 60 }, (_, i) => (
        <path
          key={i}
          transform={'rotate(' + i * 6 + ' 32 32)'}
          d={i % 5 ? 'M32 7v2' : 'M32 7v4'}
          stroke={compass ? 'white' : '#121112'}
          strokeWidth={i % 5 ? 0.65 : 1.55}
        />
      ))}
      {compass ? (
        <>
          <path d="M51 13L36 36L28 28Z" fill="#ff3c35" />
          <path d="M13 51L36 36L28 28Z" />
        </>
      ) : (
        <>
          <path
            d="M32 12V32H17"
            transform="rotate(60 32 32)"
            stroke="#131313"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <path d="M21 52L35 25" stroke="#fa7023" strokeWidth="1.5" />
        </>
      )}
      <circle fill="orange" cx="32" cy="32" r="2" />
    </>
  )
}
const apps = [
  [
    'video',
    'FaceTime',
    '#15c647',
    <path
      key="cam"
      d="M9 21Q9 17 14 17H35Q40 17 40 22V42Q40 47 35 47H14Q9 47 9 42ZM43 26L54 18Q56 17 56 20V44Q56 47 54 46L43 38Z"
    />,
  ],
  [
    'date',
    'Calendario',
    '#fffcfa',
    <g key="date" textAnchor="middle" fontFamily="Arial, sans-serif">
      <text x="32" y="17" fill="#db2c1e" fontWeight="700" fontSize="12">
        SÁB
      </text>
      <text x="32" y="51" fill="#131313" fontSize="39">
        14
      </text>
    </g>,
  ],
  [
    'photos',
    'Fotos',
    '#fff',
    <g key="photos">
      {['#ffb400', '#ff6b15', '#ef345a', '#a93aaa', '#3b71d6', '#24bad5', '#2caf57', '#add711'].map(
        (fill, i) => (
          <rect
            key={fill}
            x="25.2"
            y="5"
            width="13.6"
            height="26"
            rx="7"
            opacity=".84"
            fill={fill}
            transform={'rotate(' + i * 45 + ' 32 32)'}
          />
        ),
      )}
    </g>,
  ],
  ['clock', 'Reloj', '#121214', <Dial key="clock" />],
  [
    'mail',
    'Correo',
    'linear-gradient(#1777ec,#59cfff)',
    <g key="mail">
      <rect x="8" y="16" width="48" height="33" rx="5" />
      <path
        d="M8 17L32 36 56 17M8 48L23 30M56 48L41 30"
        stroke="#3d9af6"
        strokeWidth="2"
        fill="none"
      />
    </g>,
  ],
  [
    'maps',
    'Mapas',
    '#d4ecd8',
    <g key="map">
      <path d="M0 45L64 25V64H0Z" fill="#56b5f7" />
      <path d="M15 0L43 64" stroke="#fff" strokeWidth="11" />
      <path d="M0 31L64 13" stroke="#f6ca54" strokeWidth="7" />
      <circle cx="33" cy="33" r="18" fill="#388bfc" stroke="white" strokeWidth="3" />
      <path d="M33 19L43 44L33 39L23 44Z" />
    </g>,
  ],
  [
    'weather',
    'Clima',
    'linear-gradient(#0162cf,#56beff)',
    <g key="weather">
      <circle fill="#ffe049" cx="23" cy="24" r="13" />
      <path d="M19 48a9 9 0 0 1 0-18 13 13 0 0 1 25 3 8 8 0 0 1 0 16Z" opacity=".96" />
    </g>,
  ],
  [
    'camera',
    'Cámara',
    'linear-gradient(#eeeef0,#aaaab1)',
    <g key="lens">
      <rect x="8" y="18" width="48" height="33" rx="7" fill="#18181b" />
      <rect x="21" y="12" width="22" height="12" rx="4" fill="#18181b" />
      <circle cx="32" cy="34" r="12" stroke="#c1c1c8" strokeWidth="2.4" fill="#151517" />
      <circle cx="49" cy="24" r="2.3" fill="#ffd556" />
      <circle cx="29" cy="30" r="3" fill="#465874" />
    </g>,
  ],
  [
    'notes',
    'Notas',
    'linear-gradient(#ffd325 28%,#fff 29%)',
    <path key="notes" stroke="#c9c7c5" d="M1 25H64M1 36H64M1 47H64" />,
  ],
  [
    'health',
    'Salud',
    '#fff',
    <path key="heart" d="M40 16C25 0 15 23 40 37C65 23 55 0 40 16" fill="#fa3356" />,
  ],
  [
    'calc',
    'Calculadora',
    '#26252a',
    <g key="calc">
      {Array.from({ length: 12 }, (_, i) => (
        <circle
          key={i}
          cx={18 + (i % 3) * 14}
          cy={12 + Math.floor(i / 3) * 13}
          r="5.45"
          fill={i % 3 === 2 ? '#ffa026' : i < 3 ? '#d3d3d3' : '#757576'}
        />
      ))}
    </g>,
  ],
  [
    'settings',
    'Ajustes',
    'linear-gradient(#d9d9dd,#8d919b)',
    <g key="gear">
      <circle cx="32" cy="32" r="23" fill="#4b4b50" stroke="#ddd" strokeWidth="4" />
      <Settings x="9" y="9" width="46" height="46" strokeWidth="2" stroke="#e9e9e9" fill="none" />
    </g>,
  ],
  [
    'radio',
    'Radio',
    '#b53acc',
    <Radio key="radio" x="8" y="8" width="48" height="48" stroke="white" />,
  ],
  [
    'books',
    'Libros',
    '#fb8715',
    <BookOpen key="books" x="10" y="10" width="44" height="44" stroke="white" fill="white" />,
  ],
  [
    'reminders',
    'Listas',
    '#fff',
    <g key="reminders">
      {['#e9472e', '#3e8ddb', '#efa414'].map((c, i) => (
        <g key={c}>
          <circle cx="14" cy={16 + 16 * i} r="5" fill={c} />
          <path stroke="#888" strokeWidth="2" d={'M26 ' + (16 + i * 16) + 'h32'} />
        </g>
      ))}
    </g>,
  ],
  ['compass', 'Brújula', '#171719', <Dial key="compass" compass />],
]
const dock = [
  [
    'call',
    '#18c644',
    <Phone
      key="tel"
      width="43"
      height="43"
      x="10"
      y="11"
      fill="white"
      strokeWidth="1"
      stroke="white"
    />,
  ],
  ['web', '#fff', <Dial key="nav" compass />],
  ['chat', '#1fca4c', <path key="sms" d="M19 49C-7 31 20 2 44 14C66 22 57 52 30 50L16 55Z" />],
  [
    'music',
    'linear-gradient(#ff7086,#f22c45)',
    <Music2
      key="music"
      width="44"
      height="44"
      x="9"
      y="10"
      fill="white"
      stroke="white"
      strokeWidth="2.5"
    />,
  ],
]
function Pantalla() {
  return (
    <>
      <div className="mobile-ui" aria-hidden="true">
        <div className="phone-home">
          {apps.map(([name, label, bg, art]) => (
            <div key={name} className={name + '-app'}>
              <Tile bg={bg}>{art}</Tile>
              <span>{label}</span>
            </div>
          ))}
          <div className="dock">
            {dock.map(([name, bg, art]) => (
              <Tile key={name} bg={bg}>
                {art}
              </Tile>
            ))}
          </div>
          <span className="search-pill">
            <Search /> Buscar
          </span>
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
        <span>Telcel</span>
        <i>
          <svg viewBox="0 0 78 16" className="radio-stack" fill="currentColor" aria-hidden="true">
            {[0, 1, 2, 3].map((i) => (
              <rect key={i} x={i * 5.1} y={10 - 3 * i} width="3.9" height={5 + 3 * i} rx="1.2" />
            ))}
            <path d="M24 5Q33 -3 42 5L40 7Q33 1 26 7ZM27.3 8.2Q33 3 38.7 8.2L36.7 10.4Q33 7.5 29.3 10.4ZM30.4 11.7Q33 9.6 35.6 11.7L33 15Z" />
            <rect
              x="47"
              y="1.5"
              width="26"
              height="13"
              rx="4"
              opacity=".65"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.4"
            />
            <rect x="49.1" y="3.5" width="18.4" height="9" rx="2.3" />
            <path d="M75 5Q79 8 75 11Z" />
          </svg>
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
        <div className="print-stage">
          <div className="print-paper" aria-hidden="true">
            <span>La prueba del delito</span>
            <svg viewBox="0 0 98 48" fill="none">
              <g stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="4">
                <path d="M34 21Q12 24 4 5Q5 27 34 31M63 21Q86 24 93 5Q93 27 63 31" />
                <path d="M48 5L53 18 68 18 57 28 60 42 48 34 36 42 39 28 28 18 43 18Z" />
              </g>
            </svg>
          </div>
          <div className="print-image">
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
                <div className="island">
                  <i />
                </div>
                <Pantalla />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
