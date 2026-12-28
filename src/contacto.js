import { getQuote } from './cotizador.js'
import { reduce } from './shared.js'

export function initContacto() {
  const form = document.getElementById('consulta')
  const modal = document.getElementById('borrador')
  const draft = modal.querySelector('textarea')
  const notice = modal.querySelector('[role=status]')
  const statusText = notice.textContent
  const formatDate = new Intl.DateTimeFormat('es-MX', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
  const money = new Intl.NumberFormat('es-MX', {
    style: 'currency',
    currency: 'MXN',
    maximumFractionDigits: 0,
  })
  const today = new Date()
  today.setMinutes(today.getMinutes() - today.getTimezoneOffset())
  form.elements.fecha.min = today.toISOString().slice(0, 10)
  const plan = document.querySelector('.plan')
  function reflect() {
    const { event, hours, total } = getQuote()
    plan.textContent = event + ' · ' + hours + ' h · ' + money.format(total) + ' MXN'
    plan.insertAdjacentHTML('beforeend', '<br><a href="#cotizar">Ajustar mi cotización</a>')
  }
  reflect()
  document.querySelector('.bq-options').addEventListener('change', reflect)
  const mail = modal.querySelector('.mail')
  const compose = () =>
    (mail.href =
      'mailto:?subject=' +
      encodeURIComponent('Bravío · Consulta de fecha') +
      '&body=' +
      encodeURIComponent(draft.value))
  draft.addEventListener('input', compose)
  modal.querySelector('.game-close').onclick = () => modal.close()
  modal.addEventListener('click', (e) => {
    if (e.target !== modal) return
    const r = modal.getBoundingClientRect()
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
      modal.close()
  })
  modal.querySelector('.copy').onclick = async () => {
    try {
      await navigator.clipboard.writeText(draft.value)
      notice.textContent = 'Copiado. Puedes pegarlo en tu conversación.'
    } catch {
      draft.focus()
      draft.select()
      notice.textContent = 'Seleccionamos el mensaje para que lo copies.'
    }
  }
  for (const input of [form.elements.nombre, form.elements.zona]) {
    input.addEventListener('input', () =>
      input.setCustomValidity(
        input.value && !input.value.trim() ? 'Escribe algo más que espacios.' : '',
      ),
    )
  }
  form.onsubmit = (e) => {
    e.preventDefault()
    const values = new FormData(form)
    const read = (id) => values.get(id).trim()
    const { items, total, event, hours } = getQuote()
    const extras = items
      .filter((item) => item.id && item.count)
      .map((item) => item.title.toLowerCase())
    const when = formatDate.format(new Date(read('fecha') + 'T12:00:00'))
    draft.value = [
      '¡Hola, Bravío! Soy ' + read('nombre') + '.',
      '¿Tienen el toro disponible para el ' + when + ' en ' + read('zona') + '?',
      'Evento ' +
        event.toLowerCase() +
        ' de ' +
        hours +
        ' horas' +
        (extras.length ? ' con ' + extras.join(' y ') : '') +
        '.',
      'Cotización estimada de ' + money.format(total) + ' MXN.',
      read('mensaje'),
      'Mi correo es ' + read('correo'),
    ]
      .filter(Boolean)
      .join('\n\n')
    notice.textContent = statusText
    compose()
    modal.showModal()
  }
  // El enlace desde la galería y las URL antiguas abren directamente la pregunta.
  const minors = document.getElementById('menores')
  function link() {
    if (location.hash !== '#menores') return
    minors.open = true
    requestAnimationFrame(() => minors.scrollIntoView({ block: 'center' }))
  }
  window.addEventListener('hashchange', link)
  document.querySelector('.kids a').addEventListener('click', () => (minors.open = true))
  link()
  if (!reduce)
    document.querySelectorAll('details').forEach((el) =>
      el.addEventListener('toggle', () => {
        if (el.open)
          el.querySelectorAll('p').forEach((p) =>
            p.animate(
              [
                { opacity: 0, transform: 'translateY(-8px)' },
                { opacity: 1, transform: 'none' },
              ],
              { duration: 300 },
            ),
          )
      }),
    )
}
