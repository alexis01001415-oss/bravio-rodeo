'use client'

import { createContext, useContext, useEffect, useRef, useState } from 'react'
import { ArrowUpRight, X } from 'lucide-react'

// El boleto, el PDF y el borrador de contacto comparten estas tarifas de ejemplo.
const base = 3900
const includedHours = 2
const hourly = 900
const extras = [
  { id: 'luces', title: 'Luces de pista', price: 600 },
  { id: 'concurso', title: 'Animador para concurso', price: 800 },
]
const currency = new Intl.NumberFormat('es-MX', {
  style: 'currency',
  currency: 'MXN',
  maximumFractionDigits: 0,
})
export const money = (n) => currency.format(n)

function calculate({ event, hours, ...selected }) {
  const additional = hours - includedHours
  const additions = extras.map((item) => ({ ...item, count: selected[item.id] ? 1 : 0 }))
  const items = [
    { title: 'Renta de ' + includedHours + ' horas', price: base, count: 1 },
    { title: additional === 1 ? 'Hora extra' : 'Horas extra', price: hourly, count: additional },
    ...additions,
  ]
  const total = items.reduce((sum, item) => sum + item.count * item.price, 0)
  const code = 'BR-' + event[0] + hours + '-' + additions.map(({ count }) => count).join('')
  return { event, hours, items, total, code }
}

const QuoteContext = createContext(null)

export function QuoteProvider({ children }) {
  const [options, setOptions] = useState({ event: 'Familiar', hours: includedHours })
  function select(key, value) {
    setOptions((current) => ({ ...current, [key]: value }))
  }
  return (
    <QuoteContext.Provider value={{ options, select, quote: calculate(options) }}>
      {children}
    </QuoteContext.Provider>
  )
}

export function useQuote() {
  return useContext(QuoteContext)
}

function Star() {
  return (
    <svg aria-hidden="true" viewBox="0 0 32 32" fill="currentColor">
      <path d="M16 1 20.3 11.1 31.3 12.1 23 19.4 25.5 30.1 16 24.5 6.5 30.1 9 19.4.7 12.1 11.7 11.1Z" />
    </svg>
  )
}

function Choices({ name, field, values, suffix = '' }) {
  const { options, select } = useQuote()
  return (
    <div className="bq-choices">
      {values.map((value) => (
        <label key={value}>
          <input
            type="radio"
            name={name}
            value={value}
            checked={value === options[field]}
            onChange={() => select(field, value)}
          />
          <span>
            {value}
            {suffix}
          </span>
        </label>
      ))}
    </div>
  )
}

function Options() {
  const { options, select } = useQuote()
  return (
    <form className="bq-options" aria-labelledby="bq-heading" onSubmit={(e) => e.preventDefault()}>
      <p className="bq-kicker">
        <Star /> Cotizador de renta
      </p>
      <h2 id="bq-heading">Arma tu <em>rodeo.</em></h2>
      <fieldset>
        <legend>¿Qué tipo de evento tienes?</legend>
        <Choices name="evento" field="event" values={['Familiar', 'Corporativo', 'Infantil']} />
      </fieldset>
      <fieldset>
        <legend>¿Cuántas horas de ruedo?</legend>
        <Choices name="horas" field="hours" values={[2, 3, 4, 5, 6]} suffix=" h" />
        <p className="bq-rate">
          Desde {money(base)} por {includedHours} h · {money(hourly)} por hora extra
        </p>
      </fieldset>
      <fieldset>
        <legend>¿Le ponemos más ambiente?</legend>
        {extras.map(({ id, title, price }) => (
          <label key={id} className="bq-extra">
            <input
              name={id}
              type="checkbox"
              checked={Boolean(options[id])}
              onChange={(e) => select(id, e.target.checked)}
            />
            <span>{title}</span>
            <span>+ {money(price)}</span>
          </label>
        ))}
      </fieldset>
    </form>
  )
}

function Ticket({ quote, onPreview }) {
  const { event, hours, items, total, code } = quote
  const wrapper = useRef(null)
  const [unfolding, setUnfolding] = useState(false)

  // Antes de entrar en pantalla, el boleto está abierto y sus enlaces son accesibles.
  useEffect(() => {
    const node = wrapper.current
    if (!window.IntersectionObserver || matchMedia('(prefers-reduced-motion: reduce)').matches)
      return
    const threshold = Math.min(0.28, window.innerHeight / 1200)
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting || entry.intersectionRatio < threshold) return
        observer.disconnect()
        if (entry.boundingClientRect.top >= 0 && !node.matches(':focus-within')) setUnfolding(true)
      },
      { threshold },
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  return (
    <div className="bq-print" ref={wrapper}>
      <article
        className={unfolding ? 'bq-ticket bq-unfold' : 'bq-ticket'}
        aria-label="Desglose de la cotización"
        onFocus={() => setUnfolding(false)}
        onAnimationEnd={(e) => {
          if (e.animationName === 'bq-land') setUnfolding(false)
        }}
      >
        <div className="bq-panel bq-head">
          <div className="bq-top">
            <strong>
              <Star /> BRAVÍO
            </strong>
            <span>
              CDMX
              <br />
              <span data-code="">{code}</span>
            </span>
          </div>
        </div>
        <div className="bq-hinge">
          <div className="bq-panel bq-body">
            <p className="bq-event">
              Evento {event.toLowerCase()} · {hours} h
            </p>
            <div className="bq-items">
              {items.map(({ title, count, price }) => (
                <div key={title} className={count ? undefined : 'bq-empty'}>
                  <span>{count > 1 ? count + ' ' + title.toLowerCase() : title}</span>
                  <span>{count ? money(count * price) : '—'}</span>
                </div>
              ))}
            </div>
            <p className="bq-included">
              Incluye toro, inflable, operador, bocinas, montaje, retiro y traslado en CDMX. Fuera
              de CDMX, consulta el traslado.
            </p>
            <div className="bq-tear" />
          </div>
          <div className="bq-panel bq-stub">
            <div className="bq-total">
              <span id="bq-total-label">
                Total
                <br />
                estimado
              </span>
              <output aria-labelledby="bq-total-label" aria-live="polite" aria-atomic="true">
                <span key={total}>
                  {money(total)} <small>MXN</small>
                </span>
              </output>
            </div>
            <button type="button" className="bq-view" aria-haspopup="dialog" onClick={onPreview}>
              <span>Ver cotización en PDF</span>
              <ArrowUpRight aria-hidden="true" strokeWidth={2.2} />
            </button>
            <a className="bq-contact" href="#contacto">
              Consultar mi fecha <span aria-hidden="true">↗</span>
            </a>
            <p className="bq-terms">Precios de ejemplo. No se aparta ninguna fecha.</p>
          </div>
        </div>
      </article>
    </div>
  )
}

function PdfPreview({ quote, onClose }) {
  const modal = useRef(null)
  const [url, setUrl] = useState(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    const dialog = modal.current
    dialog.showModal()
    let cancelled = false
    let pdfUrl
    async function prepare() {
      try {
        const { makePdf } = await import('./pdf')
        if (cancelled || !dialog.open) return
        pdfUrl = URL.createObjectURL(makePdf(quote, money))
        setUrl(pdfUrl)
      } catch {
        if (!cancelled) setFailed(true)
      }
    }
    prepare()
    return () => {
      cancelled = true
      if (pdfUrl) URL.revokeObjectURL(pdfUrl)
    }
  }, [quote])

  return (
    <dialog
      ref={modal}
      className="bq-modal"
      aria-labelledby="bq-title"
      onClose={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) e.currentTarget.close()
      }}
    >
      <div className="bq-bar">
        <h3 id="bq-title">Tu cotización</h3>
        {url && (
          <>
            <a data-open="" target="_blank" rel="noopener" href={url}>
              Abrir PDF
            </a>
            <a data-download="" href={url} download={'Bravio-' + quote.code + '.pdf'}>
              Descargar
            </a>
          </>
        )}
        <button
          type="button"
          aria-label="Cerrar vista previa"
          onClick={() => modal.current.close()}
        >
          <X aria-hidden="true" strokeWidth={2.3} />
        </button>
      </div>
      {url ? (
        <iframe title="Vista previa de la cotización en PDF" src={url + '#toolbar=0&view=FitH'} />
      ) : (
        <p className="bq-status" role="status">
          {failed
            ? 'El PDF no se pudo crear. Cierra esta ventana y vuelve a intentarlo.'
            : 'Preparando tu cotización…'}
        </p>
      )}
    </dialog>
  )
}

export function Cotizador() {
  const { quote } = useQuote()
  const [preview, setPreview] = useState(null)
  return (
    <section id="cotizar" aria-label="Cotizador de renta">
      <div className="bq-wrap">
        <Options />
        <Ticket quote={quote} onPreview={() => setPreview(quote)} />
      </div>
      {preview && <PdfPreview quote={preview} onClose={() => setPreview(null)} />}
    </section>
  )
}
