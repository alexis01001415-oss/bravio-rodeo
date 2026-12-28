import { jsPDF } from 'jspdf'

// Carta, en puntos. El texto y los adornos son vectores para poder imprimirlos.
export function makePdf({ event, hours, items, total, code }, money) {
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
