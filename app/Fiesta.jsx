'use client'

import { useState, useRef } from 'react'
import { useQuote } from '../src/cotizador'
import { ArrowUpRight, ChevronDown, X, Check, Share2 } from 'lucide-react'

const steps = [
  [
    'Antes de subir',
    'Primero, las reglas',
    'El operador revisa contigo los límites de edad, estatura y peso y las restricciones de salud del equipo instalado. Si falta información o no se cumple algún requisito, tu peque se queda en las porras.',
  ],
  [
    'En la pista',
    'Un turno, un jinete',
    'Un adulto responsable autoriza el turno y se queda presente. El operador revisa la cama, despeja el área, enseña dónde sujetarse y empieza con movimientos suaves. La cama ayuda a amortiguar las caídas.',
  ],
  [
    'Para bajar',
    '«Alto» es alto',
    'Si tu peque se asusta o pide bajar, el operador detiene la monta. Esperen a que el toro quede inmóvil y el operador indique cómo salir. Cualquier monta implica riesgo de caída.',
  ],
]
function Insignia({ step }) {
  return (
    <svg className="badge-kids" viewBox="0 0 500 500" aria-hidden="true">
      <circle fill="#572316" cx="250" cy="262" r="219" />
      <circle fill="#f4b749" stroke="#301d13" strokeWidth="7" cx="250" cy="250" r="219" />
      <circle
        fill="#ffe6ae"
        stroke="#301d13"
        strokeWidth="2.5"
        strokeDasharray="8 6"
        cx="250"
        cy="250"
        r="205"
      />
      <circle fill="#13655f" stroke="#301d13" strokeWidth="6" cx="250" cy="250" r="161" />
      <defs>
        <path id="arc-kids" d="M67 254A183 183 0 0 1 433 254" />
        <path id="arc-club" d="M60 250A190 190 0 0 0 440 250" />
      </defs>
      <g
        fill="#342116"
        fontFamily="Anton, Impact, sans-serif"
        textAnchor="middle"
        fontSize="25"
        letterSpacing="5"
      >
        <text dy="9">
          <textPath href="#arc-kids" startOffset="50%">
            BRAVÍO · CLUB DE PEQUES
          </textPath>
        </text>
        <text>
          <textPath href="#arc-club" startOffset="50%">
            EL RITMO LO PONES TÚ
          </textPath>
        </text>
      </g>
      <g
        className="kid-stars"
        fill="#ffb73c"
        stroke="#301d13"
        strokeWidth="5"
        strokeLinejoin="round"
      >
        {[0, 1, 2, 3, 4].map((n) => (
          <path
            key={n}
            transform={
              'translate(' +
              [48, 448, 77, 420, 240][n] +
              ',' +
              [165, 135, 322, 310, 26][n] +
              ') scale(' +
              [1, 0.76, 0.55, 0.94, 0.56][n] +
              ')'
            }
            d="M0 -39 10 -12 40 -12 15 6 24 35 0 17 -25 35 -14 6 -40 -12 -10 -12Z"
          />
        ))}
      </g>
      <g transform="translate(72 82) scale(.71)">
        <g
          className={'calf face-' + step}
          stroke="#26190f"
          strokeLinejoin="round"
          strokeLinecap="round"
          strokeWidth="7"
        >
          <path d="M176 318Q170 359 243 407Q338 367 323 318Z" fill="#bc341d" />
          <path d="M182 355Q143 378 158 419L191 389 195 416Q238 380 204 356" fill="#ef4929" />
          <path
            d="M182 184Q128 135 82 191Q107 253 171 222 M320 195Q378 148 429 185Q395 252 332 224"
            fill="#4b2a1c"
          />
          <path
            d="M167 165Q98 153 116 81Q49 153 152 202M330 170Q395 155 384 90Q447 154 348 206"
            fill="#fff5d9"
          />
          <path
            d="M250 134Q116 116 148 242L173 314Q246 376 331 310L354 231Q371 135 250 134"
            fill="#fff3d7"
          />
          <path
            d="M150 183Q202 146 235 214Q248 255 194 285L163 275Q133 207 150 183Z"
            fill="#34231a"
            stroke="none"
          />
          <g className="kid-eyes" fill="#211813">
            <ellipse cx="201" cy="233" rx="12" ry="18" stroke="none" fill="#fff6dc" />
            <ellipse cx="299" cy="233" rx="10" ry="15" />
            <circle fill="#26190f" stroke="none" cx="201" cy="236" r="7" />
            <circle fill="#fff6dc" stroke="none" cx="296" cy="229" r="4" />
          </g>
          <path d="M272 206q22 -16 42 -4" fill="none" />
          <rect x="166" y="263" width="168" height="83" rx="42" fill="#f1a780" />
          <g fill="#271a11">
            <ellipse cx="209" cy="294" rx="6" ry="10" />
            <ellipse cx="291" cy="294" rx="6" ry="10" />
          </g>
          <path d="M227 314q22 20 48 0" fill="none" />
          <g className="kid-hat">
            <path
              d="M166 135L193 48Q199 28 226 40Q250 54 273 40Q314 17 320 58L342 135Z"
              fill="#ffbd48"
            />
            <path d="M174 109Q254 126 334 106L339 140H165Z" fill="#d14125" />
            <path
              d="M116 106Q250 182 377 105Q399 97 384 123Q335 200 249 171Q157 196 108 126Q89 94 116 106Z"
              fill="#fcb342"
            />
            <path d="M201 69Q240 101 272 66" fill="none" stroke="#a05a24" strokeWidth="5" />
          </g>
        </g>
      </g>
    </svg>
  )
}
export function Peques() {
  const { select } = useQuote()
  const [step, choose] = useState(0)
  return (
    <section id="peques" aria-labelledby="kids-title">
      <div className="kids-print">
        <Insignia step={step} />
      </div>
      <div className="family-book">
        <div className="kicker">Guía para mamás y papás</div>
        <h2 id="kids-title">
          Mini jinetes.
          <br />
          <em>Grandes porras.</em>
        </h2>
        <p>¿Se anima tu peque? Aquí manda su «sí». Y también su «ya no».</p>
        <div className="turns">
          {steps.map(([label, title, copy], i) => (
            <div key={title} className={step === i ? 'active' : ''}>
              <button
                aria-controls={'turn-' + i}
                aria-expanded={step === i}
                onClick={() => choose(i)}
              >
                <small>0{i + 1}</small>
                {label}
                <ChevronDown />
              </button>
              <div id={'turn-' + i} hidden={step !== i}>
                <p>
                  <strong>{title}.</strong> {copy}
                </p>
              </div>
            </div>
          ))}
        </div>
        <a className="family-cta" href="#cotizar" onClick={() => select('event', 'Infantil')}>
          Cotizar fiesta infantil <ArrowUpRight />
        </a>
      </div>
    </section>
  )
}
export function Espacio() {
  const [w, width] = useState(7),
    [d, depth] = useState(7)
  const factor = 88 / Math.max(w, d, 5.2)
  const ok = w > 5.2 && d > 5.2
  return (
    <section id="espacio" aria-labelledby="fit-title">
      <div className="plan-map" aria-label="Comparación de la cama de aire y el espacio disponible">
        <div className="yard" style={{ width: w * factor + '%', height: d * factor + '%' }}>
          <span>{w} m</span>
          <span>{d} m</span>
        </div>
        <div className={'mat ' + (ok ? '' : 'too-big')} style={{ width: 5.2 * factor + '%' }}>
          <svg viewBox="0 0 300 300" aria-hidden="true">
            <rect
              x="5"
              y="5"
              width="290"
              height="290"
              fill="currentColor"
              fillOpacity=".18"
              stroke="currentColor"
              strokeWidth="5"
              rx="15"
            />
            {Array.from({ length: 15 }, (_, i) => (
              <rect
                key={i}
                x={14 + 18.2 * i}
                y="19"
                width="17.5"
                height="262"
                rx="8"
                stroke="currentColor"
                fill="none"
                opacity=".59"
              />
            ))}
            <path
              d="M104 287H12V12H288V287H196"
              fill="none"
              stroke="currentColor"
              strokeWidth="8"
              strokeLinejoin="round"
            />
            {[12, 104, 196, 288].flatMap((x) =>
              [12, 288].map((y) => (
                <circle key={x + '-' + y} cx={x} cy={y} r="8" fill="currentColor" />
              )),
            )}
            <rect
              x="84"
              y="126"
              width="132"
              height="48"
              rx="8"
              fill="#102a35"
              stroke="currentColor"
              strokeWidth="2"
            />
            <text
              x="150"
              y="155"
              textAnchor="middle"
              fill="currentColor"
              fontSize="15"
              fontWeight="700"
            >
              5.2 × 5.2 m
            </text>
          </svg>
        </div>
      </div>
      <div className="plan-controls">
        <div className="kicker">Antes de apartar</div>
        <h2 id="fit-title">
          ¿Cabe en
          <br />
          <em>tu patio?</em>
        </h2>
        <p>
          La cama de este toro mide 5.2 m por lado. Prueba con las medidas libres de tu espacio.
        </p>
        {[
          [w, width, 'Ancho'],
          [d, depth, 'Fondo'],
        ].map(([v, set, label]) => (
          <label key={label}>
            {label}
            <b>{v.toFixed(1)} m</b>
            <input
              type="range"
              min="3"
              max="12"
              step=".1"
              value={v}
              onChange={(e) => set(+e.target.value)}
              aria-valuetext={v + ' metros'}
            />
          </label>
        ))}
        <p role="status" className="fit-status">
          <strong>{ok ? 'Hay lugar para la cama.' : 'Necesitamos más espacio.'}</strong>{' '}
          {ok
            ? 'Queda por revisar el perímetro, los accesos, la consola, las bocinas, el suelo, la altura y la alimentación eléctrica.'
            : 'Hasta la cama necesita margen. Busquemos otra zona para montar el equipo.'}
        </p>
        <a href="#contacto" className="family-cta">
          Consultar el montaje <ArrowUpRight />
        </a>
      </div>
    </section>
  )
}
const feeds = [
  ['Instagram', 'El primer turno es de quien dijo «yo ni loco».', './media/rodeo.jpg?v=5'],
  ['TikTok', 'Subirse es fácil. Lo difícil es que no te graben.', './media/rodeo.jpg?v=5'],
  [
    'Facebook',
    '¿Quién organiza la próxima posada? Nosotros ponemos los cuernos.',
    './3d/bravio.webp?v=5',
  ],
]
export function Redes() {
  const pop = useRef(null)
  const [profile, show] = useState(0)
  const [shared, confirm] = useState(false)
  const [name, caption, src] = feeds[profile]
  return (
    <>
      <div className="redes">
        {feeds.map(([net], i) => (
          <button
            key={net}
            aria-haspopup="dialog"
            aria-label={net}
            onClick={() => {
              show(i)
              confirm(false)
              pop.current.showModal()
            }}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              {i === 0 ? (
                <g fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="3" y="3" width="18" height="18" rx="5" />
                  <circle cx="12" cy="12" r="4" />
                  <circle cx="17.5" cy="6.8" r=".6" />
                </g>
              ) : (
                <path
                  fill="currentColor"
                  d={
                    i === 1
                      ? 'M13 2h3q.9 5 6 5v4q-3 0-5.5-1.7V16a6.8 6.8 0 1 1-7-7v4q-3 0-3 3a3.2 3.2 0 0 0 6.5 0Z'
                      : 'M14 23V13h3.4l.6-4H14V6.7C14 5 14.7 5 18 5V1.5Q10 0 10 6V9H7v4h3v10Z'
                  }
                />
              )}
            </svg>
          </button>
        ))}
      </div>
      <dialog
        className="feed"
        ref={pop}
        onClose={() => {
          pop.current.querySelector('video')?.pause()
          show(0)
        }}
        aria-label="Perfil de muestra de Bravío"
      >
        <button aria-label="Cerrar" className="dialog-close" onClick={() => pop.current.close()}>
          <X />
        </button>
        <strong>{name} · @bravio.rodeo</strong>
        {profile === 1 ? (
          <video
            muted
            playsInline
            loop
            autoPlay={false}
            poster={src}
            preload="none"
            ref={(node) => {
              if (node && pop.current?.open) node.play().catch(() => {})
            }}
            src="./media/rodeo.mp4?v=5"
          />
        ) : (
          <img alt="Bravío en el ruedo" loading="lazy" src={src} />
        )}
        <p>{caption}</p>
        <small>Perfil ficticio de muestra</small>
        <button
          className="family-cta"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(window.location.href.split('#')[0])
              confirm(true)
            } catch {
              confirm(false)
            }
          }}
        >
          {shared ? <Check /> : <Share2 />}
          {shared ? 'Enlace copiado' : 'Copiar enlace a Bravío'}
        </button>
      </dialog>
    </>
  )
}
