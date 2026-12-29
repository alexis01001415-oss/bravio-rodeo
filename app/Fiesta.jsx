'use client'

import { useState, useRef } from 'react'
import { useQuote } from '../src/cotizador'
import { ArrowUpRight, X, Check, Share2 } from 'lucide-react'

const chants = [
  [
    '¿Yo',
    'también?',
    'Primero revisamos con tu adulto si el equipo es apto para tu edad, estatura y peso. ¿Prefieres echar porras? Tú eliges.',
  ],
  [
    'A mi',
    'ritmo.',
    'Si cumples los requisitos y tu adulto lo autoriza, vas de uno en uno. El operador empieza suave y tu adulto se queda contigo.',
  ],
  [
    '¡Choca',
    'esos cinco!',
    'Si dices «alto», el operador para. Espera a que el toro se detenga para bajar con ayuda. La cama amortigua la caída, pero el riesgo existe.',
  ],
]
export function Peques() {
  const { select } = useQuote()
  return (
    <section id="peques" aria-label="Un turno infantil con Bravío">
      <div className="family-stage">
        <div className="family-book">
          <div className="kicker">El turno de los peques</div>
          <div className="turns">
            {chants.map(([a, b, body]) => (
              <article key={b} className="moment">
                <h2>
                  {a} <em>{b}</em>
                </h2>
                <p>{body}</p>
              </article>
            ))}
          </div>
          <a className="family-cta" href="#cotizar" onClick={() => select('event', 'Infantil')}>
            Cotizar fiesta infantil <ArrowUpRight />
          </a>
        </div>
        <div
          className="duet"
          role="img"
          aria-label="Un niño con sombrero choca la mano con su mamá"
        >
          <div className="sun-print" aria-hidden="true"></div>
          <div className="high-five">
            <img loading="lazy" width="980" height="980" src="./3d/familia.webp?v=6" alt="" />
          </div>
          <svg className="praise" viewBox="0 0 500 500" aria-hidden="true">
            <g fill="#ffedb6" stroke="#39150c" strokeWidth="3">
              {[
                [65, 151, 1.1],
                [415, 315, 0.86],
                [183, 57, 0.82],
                [70, 325, 0.6],
                [418, 135, 1.25],
              ].map(([x, y, z]) => (
                <path
                  key={x}
                  transform={`translate(${x} ${y}) scale(${z})`}
                  d="M0 -29 Q3 -3 20 0 Q2 3 0 29 Q-3 3 -20 0 Q-3 -3 0 -29Z"
                />
              ))}
            </g>
          </svg>
          <div className="hooray" aria-hidden="true">
            <svg className="impact" viewBox="-60 -60 120 120">
              <g fill="#fff3c7" stroke="#3a1d10" strokeWidth="1.4" strokeLinejoin="round">
                {[-86, -57, -24, 17, 146, 192, 220].map((angle, i) => (
                  <path
                    key={angle}
                    d="M20 0L48 -4 43 3Z"
                    transform={`rotate(${angle}) scale(${i % 2 ? 0.82 : 1})`}
                  />
                ))}
              </g>
            </svg>
            {Array.from({ length: 25 }, (_, i) => (
              <i key={i} />
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
const feeds = [
  ['Instagram', 'El primer turno es de quien dijo «yo ni loco».', './media/rodeo.jpg?v=9'],
  ['TikTok', 'Subirse es fácil. Lo difícil es que no te graben.', './media/rodeo.jpg?v=9'],
  [
    'Facebook',
    '¿Quién organiza la próxima posada? Nosotros ponemos los cuernos.',
    './3d/bravio.webp?v=6',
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
            src="./media/rodeo.mp4?v=9"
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
