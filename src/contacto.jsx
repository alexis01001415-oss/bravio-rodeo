'use client'

import { useEffect, useRef, useState } from 'react'
import { ArrowUpRight, Copy, X } from 'lucide-react'
import { money, useQuote } from './cotizador'

const formatDate = new Intl.DateTimeFormat('es-MX', { dateStyle: 'long' })
const initialNotice = 'Añade el destinatario en tu app de correo. Esta demo no guarda tus datos.'
const mailLink = 'mailto:?subject=' + encodeURIComponent('Bravío · Consulta de fecha') + '&body='

function localDate() {
  const today = new Date()
  today.setMinutes(today.getMinutes() - today.getTimezoneOffset())
  return today.toISOString().slice(0, 10)
}

function validateText(e) {
  const input = e.currentTarget
  input.setCustomValidity(
    input.value && !input.value.trim() ? 'Escribe algo más que espacios.' : '',
  )
}

function compose(form, { items, total, event, hours }) {
  const values = new FormData(form)
  const read = (id) => values.get(id).trim()
  const extras = items
    .filter((item) => item.id && item.count)
    .map((item) => item.title.toLowerCase())
  const when = formatDate.format(new Date(read('fecha') + 'T12:00:00'))
  const additions = extras.length ? ' con ' + extras.join(' y ') : ''
  return [
    '¡Hola, Bravío! Soy ' + read('nombre') + '.',
    '¿Tienen el toro disponible para el ' + when + ' en ' + read('zona') + '?',
    'Evento ' + event.toLowerCase() + ' de ' + hours + ' horas' + additions + '.',
    'Cotización estimada de ' + money(total) + ' MXN.',
    read('mensaje'),
    'Mi correo es ' + read('correo'),
  ]
    .filter(Boolean)
    .join('\n\n')
}

function closeOnBackdrop(e) {
  if (e.target !== e.currentTarget) return
  const { left, right, top, bottom } = e.currentTarget.getBoundingClientRect()
  if (e.clientX < left || e.clientX > right || e.clientY < top || e.clientY > bottom)
    e.currentTarget.close()
}

export function Contacto() {
  const { quote } = useQuote()
  const [today, setToday] = useState('')
  const [draft, setDraft] = useState('')
  const [notice, setNotice] = useState(initialNotice)
  const modal = useRef(null)
  const text = useRef(null)

  // La fecha mínima depende de la zona horaria de quien consulta.
  useEffect(() => {
    setToday(localDate())
  }, [])

  function prepare(e) {
    e.preventDefault()
    setDraft(compose(e.currentTarget, quote))
    setNotice(initialNotice)
    modal.current.showModal()
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(draft)
      setNotice('Copiado. Puedes pegarlo en tu conversación.')
    } catch {
      if (!modal.current?.open) return
      text.current.focus()
      text.current.select()
      setNotice('Seleccionamos el mensaje para que lo copies.')
    }
  }

  return (
    <>
      <section id="contacto" aria-labelledby="contacto-title">
        <div>
          <div className="kicker">Contacto</div>
          <h2 id="contacto-title">
            ¿Dónde es
            <br />
            la <em>fiesta?</em>
          </h2>
          <p className="plan">
            {quote.event} · {quote.hours} h · {money(quote.total)} MXN
            <br />
            <a href="#cotizar">Ajustar mi cotización</a>
          </p>
        </div>
        <form
          id="consulta"
          onSubmit={prepare}
          aria-labelledby="contacto-title"
          aria-describedby="demo-note"
        >
          <label>
            Tu nombre
            <input
              required
              autoComplete="name"
              maxLength={80}
              name="nombre"
              placeholder="Como te dicen tus amigos"
              onInput={validateText}
            />
          </label>
          <label>
            Correo
            <input
              required
              type="email"
              name="correo"
              maxLength={160}
              autoComplete="email"
              placeholder="tu@correo.mx"
            />
          </label>
          <label>
            Fecha de la fiesta
            <input required type="date" name="fecha" min={today || undefined} />
          </label>
          <label>
            Alcaldía, municipio o colonia
            <input
              required
              name="zona"
              maxLength={90}
              placeholder="Ej. Coyoacán"
              onInput={validateText}
            />
          </label>
          <label>
            ¿Qué tienes en mente?
            <textarea
              name="mensaje"
              maxLength={650}
              rows={2}
              placeholder="Cuéntanos un poco del evento"
            />
          </label>
          {/* Evita que el navegador envíe los campos antes de hidratar el formulario. */}
          <button type="submit" className="ticket" aria-haspopup="dialog" disabled={!today}>
            <span>Preparar mensaje</span>
            <ArrowUpRight aria-hidden="true" />
          </button>
          <p id="demo-note">Demo sin envíos. Puedes copiar el mensaje o abrirlo en tu correo.</p>
        </form>
      </section>
      <dialog
        id="borrador"
        ref={modal}
        aria-labelledby="msg-title"
        onClick={closeOnBackdrop}
        onClose={() => setDraft('')}
      >
        <button
          type="button"
          className="dialog-close"
          aria-label="Cerrar mensaje"
          onClick={() => modal.current.close()}
        >
          <X aria-hidden="true" />
        </button>
        <h2 id="msg-title">Tu mensaje</h2>
        <textarea
          ref={text}
          rows={8}
          aria-label="Mensaje editable"
          value={draft}
          onChange={(e) => {
            setDraft(e.target.value)
            setNotice(initialNotice)
          }}
        />
        <button type="button" className="ticket copy" onClick={copy}>
          <span>Copiar mensaje</span>
          <Copy aria-hidden="true" />
        </button>
        <a className="mail" href={mailLink + encodeURIComponent(draft)}>
          Abrir en mi correo ↗
        </a>
        <p role="status">{notice}</p>
      </dialog>
    </>
  )
}
