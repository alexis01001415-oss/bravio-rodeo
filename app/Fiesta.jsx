'use client'

import { useState, useRef } from 'react'
import { useQuote } from '../src/cotizador'
import { ArrowUpRight, X, Check, Share2 } from 'lucide-react'

const turns = [
  [
    '¿Me puedo',
    'subir?',
    'Tu adulto se queda contigo. Antes del turno, el operador revisa si cumples los requisitos del equipo y te explica cómo bajar.',
  ],
  [
    'Pista',
    'libre.',
    'La cama de aire ayuda a amortiguar las caídas. El operador revisa el inflado y despeja el ruedo. El riesgo de una caída sigue ahí.',
  ],
  [
    'Agarra',
    'la cuerda.',
    'Con el toro detenido, el operador te enseña a sujetarte y a sentarte en la montura. Practiquen juntos la señal para parar.',
  ],
  [
    'Tú dices',
    '«alto».',
    'Un operador capacitado te vigila desde la consola. Empieza despacio, ajusta el movimiento y lo detiene cuando das la señal.',
  ],
  [
    'Uno',
    'por turno.',
    'Espera a que el toro se detenga para bajar con ayuda. ¿Te toca después? Echa porras desde fuera hasta que el operador te llame.',
  ],
]
export function Peques() {
  const { select } = useQuote()
  return (
    <section id="peques" aria-label="El rodeo de los peques">
      <div className="family-stage">
        <div className="safety-film" aria-hidden="true">
          <img width="1080" height="810" src="./seguridad/00.webp?v=11" loading="lazy" alt="" />
          <canvas width="1080" height="810" />
        </div>
        <div className="family-book">
          <div className="kicker">El rodeo de los peques</div>
          <div className="safety-track" aria-hidden="true">
            <div className="safety-line" />
          </div>
          <div className="turns">
            {turns.map(([a, b, text], i) => (
              <article key={b} className="moment">
                <h2>
                  {a} <em>{b}</em>
                </h2>
                <p>{text}</p>
              </article>
            ))}
          </div>
          <a className="family-cta" href="#cotizar" onClick={() => select('event', 'Infantil')}>
            Cotizar fiesta infantil <ArrowUpRight />
          </a>
        </div>
      </div>
    </section>
  )
}
const feeds = [
  ['Instagram', 'El primer turno es de quien dijo «yo ni loco».', './media/rodeo.jpg?v=11'],
  ['TikTok', 'Subirse es fácil. Lo difícil es que no te graben.', './media/rodeo.jpg?v=11'],
  [
    'Facebook',
    '¿Quién organiza la próxima posada? Nosotros ponemos los cuernos.',
    './3d/bravio.webp?v=11',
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
            src="./media/rodeo.mp4?v=11"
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
