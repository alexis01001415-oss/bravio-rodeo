// Ejemplo en pesos mexicanos. Todas las opciones y el PDF usan la misma tarifa.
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
const money = (n) => currency.format(n)
const star =
  '<svg aria-hidden="true" viewBox="0 0 32 32" fill="currentColor"><path d="M16 1 20.3 11.1 31.3 12.1 23 19.4 25.5 30.1 16 24.5 6.5 30.1 9 19.4.7 12.1 11.7 11.1Z"/></svg>'

function calculate(form) {
  const data = new FormData(form)
  const event = data.get('evento')
  const hours = Number(data.get('horas'))
  const additional = hours - includedHours
  const items = [
    { title: 'Renta de ' + includedHours + ' horas', price: base, count: 1 },
    { title: additional === 1 ? 'Hora extra' : 'Horas extra', price: hourly, count: additional },
    ...extras.map((item) => ({ ...item, count: Number(data.has(item.id)) })),
  ]
  const total = items.reduce((sum, item) => sum + item.count * item.price, 0)
  const code =
    'BR-' + event.charAt(0) + hours + '-' + extras.map(({ id }) => Number(data.has(id))).join('')
  return { event, hours, items, total, code }
}

export function getQuote() {
  const form = document.querySelector('#cotizar .bq-options')
  return form ? calculate(form) : null
}

// El alto de la impresión nunca cambia. Los dos pliegues se abren una sola vez.
function unfoldOnEntry(ticket) {
  if (!('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches)
    return
  const threshold = Math.min(0.28, window.innerHeight / 1200)
  const finish = () => {
    observer.disconnect()
    ticket.classList.remove('bq-unfold', 'bq-folded')
    ticket.removeEventListener('focusin', finish)
  }
  const observer = new IntersectionObserver(
    ([entry]) => {
      if (!entry.isIntersecting) return
      if (entry.boundingClientRect.top < 0 || document.body.classList.contains('paused'))
        return finish()
      if (entry.intersectionRatio < threshold) return
      observer.disconnect()
      ticket.classList.remove('bq-folded')
      const reveal = ticket.getAnimations?.().find((a) => a.animationName === 'bq-land')
      if (reveal) reveal.finished.then(finish, finish)
      else finish()
    },
    { threshold },
  )
  ticket.classList.add('bq-unfold', 'bq-folded')
  ticket.addEventListener('focusin', finish)
  observer.observe(ticket.parentElement)
}

function choices(name, options, selected, suffix = '') {
  return options
    .map(
      (value) => `
    <label>
      <input type="radio" name="${name}" value="${value}" ${value === selected ? 'checked' : ''}>
      <span>${value}${suffix}</span>
    </label>`,
    )
    .join('')
}

export function initCotizador() {
  const root = document.getElementById('cotizar')
  if (!root || root.querySelector('.bq-wrap')) return
  root.innerHTML = `
    <div class="bq-wrap">
      <form class="bq-options">
        <p class="bq-kicker">${star} Cotizador de renta</p>
        <h2>Arma tu rodeo</h2>
        <fieldset>
          <legend>¿Qué tipo de evento tienes?</legend>
          <div class="bq-choices">
            ${choices('evento', ['Familiar', 'Corporativo', 'Infantil'], 'Familiar')}
          </div>
        </fieldset>
        <fieldset>
          <legend>¿Cuántas horas de ruedo?</legend>
          <div class="bq-choices">${choices('horas', [2, 3, 4, 5, 6], includedHours, ' h')}</div>
          <p class="bq-rate">Desde ${money(base)} por ${includedHours} h · ${money(hourly)} por hora extra</p>
        </fieldset>
        <fieldset>
          <legend>¿Le ponemos más ambiente?</legend>
          ${extras
            .map(
              ({ id, title, price }) => `
            <label class="bq-extra">
              <input name="${id}" type="checkbox">
              <span>${title}</span>
              <span>+ ${money(price)}</span>
            </label>`,
            )
            .join('')}
        </fieldset>
      </form>
      <div class="bq-print">
        <article class="bq-ticket" aria-label="Desglose de la cotización">
          <div class="bq-panel bq-head">
            <div class="bq-top">
              <strong>${star} BRAVÍO</strong>
              <span>CDMX<br><span data-code></span></span>
            </div>
          </div>
          <div class="bq-hinge">
            <div class="bq-panel bq-body">
              <p class="bq-event"></p>
              <div class="bq-items"></div>
              <p class="bq-included">Incluye toro, inflable, operador, bocinas, montaje, retiro y traslado en CDMX. Fuera de CDMX, consulta el traslado.</p>
              <div class="bq-tear"></div>
            </div>
            <div class="bq-panel bq-stub">
              <div class="bq-total">
                <span>Total<br>estimado</span>
                <output aria-live="polite"></output>
              </div>
              <button type="button" class="bq-view">
                <span>Ver cotización en PDF</span>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M4 20 20 4M5 4h15v15"/></svg>
              </button>
              <a class="bq-contact" href="#contacto">Consultar mi fecha <span aria-hidden="true">↗</span></a>
              <p class="bq-terms">Precios de ejemplo. No se aparta ninguna fecha.</p>
            </div>
          </div>
        </article>
      </div>
    </div>
    <dialog class="bq-modal" aria-labelledby="bq-title">
      <div class="bq-bar">
        <h3 id="bq-title">Tu cotización</h3>
        <a data-open target="_blank" rel="noopener">Abrir PDF</a>
        <a data-download>Descargar</a>
        <button type="button" aria-label="Cerrar vista previa" autofocus>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" aria-hidden="true"><path d="m5 5 14 14M19 5 5 19"/></svg>
        </button>
      </div>
      <p class="bq-status" role="status"></p>
      <iframe title="Vista previa de la cotización en PDF"></iframe>
    </dialog>`

  const find = (selector) => root.querySelector(selector)
  const form = find('form')
  const output = find('output')
  const modal = find('dialog')
  const frame = find('iframe')
  const status = find('.bq-status')
  let pdfURL

  function render() {
    const { event, hours, items, total, code } = calculate(form)
    find('[data-code]').textContent = code
    find('.bq-event').textContent = 'Evento ' + event.toLowerCase() + ' · ' + hours + ' h'
    find('.bq-items').innerHTML = items
      .map(
        ({ count, title, price }) => `
      <div class="${count ? '' : 'bq-empty'}">
        <span>${count > 1 ? count + ' ' + title.toLowerCase() : title}</span>
        <span>${count ? money(count * price) : '—'}</span>
      </div>`,
      )
      .join('')
    const previous = output.textContent
    output.innerHTML = money(total) + ' <small>MXN</small>'
    if (
      previous &&
      previous !== output.textContent &&
      !document.body.classList.contains('paused') &&
      !matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      output.animate?.(
        [
          { transform: 'translateY(4px)', opacity: 0.45 },
          { transform: 'none', opacity: 1 },
        ],
        { duration: 180 },
      )
    }
  }
  form.addEventListener('change', render)
  render()
  unfoldOnEntry(find('.bq-ticket'))

  // Carga la biblioteca únicamente al solicitar una cotización.
  find('.bq-view').addEventListener('click', async () => {
    const quote = calculate(form)
    status.textContent = 'Preparando tu cotización…'
    modal.showModal()
    try {
      const { jsPDF } = await import('jspdf')
      if (!modal.open || pdfURL) return
      const blob = makePdf(jsPDF, quote)
      pdfURL = URL.createObjectURL(blob)
      frame.src = pdfURL + '#toolbar=0&view=FitH'
      find('[data-download]').download = 'Bravio-' + quote.code + '.pdf'
      find('[data-download]').href = find('[data-open]').href = pdfURL
      status.textContent = ''
    } catch (error) {
      console.error('No se pudo preparar el PDF', error)
      status.textContent = 'El PDF no se pudo crear. Cierra esta ventana y vuelve a intentarlo.'
    }
  })
  find('.bq-bar button').addEventListener('click', () => modal.close())
  modal.addEventListener('click', (e) => {
    if (e.target === modal) modal.close()
  })
  modal.addEventListener('close', () => {
    frame.removeAttribute('src')
    find('[data-download]').removeAttribute('href')
    find('[data-open]').removeAttribute('href')
    if (pdfURL) URL.revokeObjectURL(pdfURL)
    pdfURL = undefined
  })
}

// Carta, en puntos. El texto y los adornos son vectores para poder imprimirlos.
function makePdf(jsPDF, { event, hours, items, total, code }) {
  const pdf = new jsPDF({ unit: 'pt', format: 'letter', compress: true })
  pdf.setProperties({ title: 'Bravío | Cotización ' + code, author: 'Bravío' })
  const ink = '#201c18'
  const red = '#c63322'
  const paper = '#f5ebd4'
  const today = new Intl.DateTimeFormat('es-MX', {
    dateStyle: 'long',
    timeZone: 'America/Mexico_City',
  }).format(new Date())
  function label(
    str,
    x,
    y,
    size = 12,
    font = 'helvetica',
    weight = 'normal',
    color = ink,
    align = 'left',
  ) {
    pdf.setFont(font, weight).setFontSize(size).setTextColor(color).text(str, x, y, { align })
  }
  function rule(y, dashed = false) {
    pdf
      .setDrawColor(ink)
      .setLineWidth(dashed ? 0.7 : 1.5)
      .setLineDashPattern(dashed ? [3, 3] : [], 0)
    pdf.line(52, y, 560, y)
  }
  function emblem(cx, cy, radius) {
    const path = Array.from({ length: 10 }, (_, i) => {
      const a = (i * Math.PI) / 5
      const r = i % 2 ? radius * 0.45 : radius
      return { op: i ? 'l' : 'm', c: [cx + r * Math.sin(a), cy - r * Math.cos(a)] }
    })
    pdf.path([...path, { op: 'h', c: [] }]).fill()
  }
  pdf.setFillColor(paper).setDrawColor(ink).setLineWidth(2).rect(22, 22, 568, 748, 'FD')
  pdf.setFillColor(red)
  emblem(69, 66, 18)
  label('BRAVÍO', 98, 78, 34, 'times', 'bold', ink)
  label('RENTA DE TORO MECÁNICO', 560, 60, 12, 'courier', 'bold', ink, 'right')
  label('CIUDAD DE MÉXICO', 560, 78, 11, 'courier', 'normal', ink, 'right')
  rule(102)
  label('COTIZACIÓN', 50, 160, 48, 'helvetica', 'bold', red)
  label(code, 560, 137, 14, 'courier', 'bold', ink, 'right')
  label('Emitida el ' + today, 560, 158, 11, 'helvetica', 'normal', ink, 'right')
  label(
    'Evento ' + event.toLowerCase() + '  /  ' + hours + ' horas de juego',
    52,
    191,
    16,
    'helvetica',
    'bold',
  )
  rule(214)
  label('CONCEPTO', 52, 241, 11, 'courier', 'bold')
  for (const [name, x] of [
    ['PRECIO', 364],
    ['CANT.', 431],
    ['IMPORTE', 560],
  ]) {
    label(name, x, 241, 11, 'courier', 'bold', ink, 'right')
  }
  rule(255, true)
  items.forEach(({ title, price, count }, i) => {
    const y = 282 + 42 * i
    label(title, 52, y, 13)
    label(money(price), 364, y, 13, 'courier', 'normal', ink, 'right')
    label(String(count), 431, y, 13, 'courier', 'normal', ink, 'right')
    label(money(price * count), 560, y, 13, 'courier', 'bold', ink, 'right')
    rule(y + 15, true)
  })
  pdf.setFillColor(ink).rect(52, 440, 508, 73, 'F')
  label('TOTAL ESTIMADO', 70, 481, 15, 'courier', 'bold', paper)
  label(money(total) + ' MXN', 542, 486, 29, 'helvetica', 'bold', paper, 'right')
  label('Tu renta incluye', 52, 552, 17, 'helvetica', 'bold')
  label('Toro mecánico, inflable, operador con controles manuales y bocinas.', 52, 578, 13)
  label('Incluye traslado en CDMX, montaje y retiro. Otras zonas se cotizan aparte.', 52, 599, 13)
  label('El tiempo de juego empieza cuando el toro está listo para montar.', 52, 620, 13)
  rule(655, true)
  for (const x of [22, 590]) {
    pdf.setFillColor('#ffffff').setDrawColor(ink).setLineDashPattern([], 0).setLineWidth(2)
    pdf.circle(x, 655, 11, 'FD')
    pdf.setFillColor('#ffffff').rect(x === 22 ? 0 : 591, 643, 21, 24, 'F')
  }
  label('COTIZACIÓN DE EJEMPLO', 52, 690, 13, 'courier', 'bold', red)
  label('Precios ficticios en pesos mexicanos. Este documento no confirma', 52, 714)
  label('disponibilidad ni reserva una fecha.', 52, 733)
  pdf.setFillColor(red)
  emblem(534, 708, 25)
  return pdf.output('blob')
}
