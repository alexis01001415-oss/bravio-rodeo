// Tiempo de scroll, azimut, elevación, encuadre mínimo en metros (ancho y alto),
// punto de interés (y,x,z), focal expresada como FOV vertical y alabeo en grados.
// El primer punto coincide con el render del cartel estático.
const path = [
  [0, -1.223, 0.065, 2.37, 1.27, 1.379, -0.76, 0, 34, 0],
  [0.1, -1.48, 0.029, 2.27, 1.32, 1.401, -0.862, 0, 32, -0.75],
  [0.242, -1.59, 0.147, 3.68, 3.28, 1.14, -0.14, 0, 28, 1.05],
  [0.343, -2.156, 0.116, 3.18, 2.87, 1.21, -0.17, 0, 25, 0.72],
  [0.48, -3.16, 0.19, 3.13, 2.54, 1.23, -0.125, 0, 22, -1.1],
  [0.72, -5.04, 0.55, 5.46, 3.98, 1.05, 0, 0, 29, 1.75],
  [0.99, -0.43, 0.393, 8.42, 5.96, 1.12, 0, 0, 27, 0],
  [1.24, -0.32, 0.457, 8.18, 5.87, 1.12, 0, 0, 26, 0],
  // El ojo sigue el plato del motor al separarse la cubierta.
  [1.56, -0.39, 0.295, 5.0, 3.7, 0.645, 0, 0, 32, -0.95],
  [1.93, -0.724, 0.298, 2.51, 1.94, 0.495, 0, 0, 25, 0],
  [2.23, -0.968, 0.36, 2.38, 1.88, 0.48, 0, 0, 23, 0.2],
  [2.56, -0.79, 0.94, 4.45, 3.96, 0.48, 0, 0, 31, 2.1],
  [2.92, -0.078, 1.196, 7.86, 7.12, 0.64, 0, 0, 24, 0.15],
  [3.17, 0.04, 1.073, 7.69, 6.88, 0.73, 0, 0, 24, 0],
  [3.54, -0.35, 0.488, 5.06, 3.97, 1.17, -0.1, 0, 32, -1.45],
  [3.93, -1.033, 0.219, 3.72, 2.6, 1.32, -0.22, 0, 25, 0.15],
  [4.16, -1.23, 0.194, 3.4, 2.39, 1.37, -0.255, 0, 24, 0],
  // Subimos a la altura de la cuerda y cruzamos la valla por arriba.
  [4.6, -0.53, 0.484, 2.52, 1.96, 1.57, -0.125, 0, 25, 0],
  [4.81, -0.27, 0.555, 2.18, 1.74, 1.568, -0.025, 0, 24, 0.6],
  [5.096, -0.062, 0.824, 3.79, 2.95, 1.14, 1.58, 0.665, 30, -2.35],
  [5.4, -0.411, 0.625, 1.51, 1.33, 1.05, 2.973, 1.023, 23, -0.4],
  [5.625, -0.295, 0.662, 1.43, 1.222, 1.065, 2.973, 1.023, 22, 0.2],
  [5.876, 0.303, 0.4, 2.36, 2.76, 1.13, 2.954, -0.245, 29, 1.35],
  [6.13, 0.305, 0.205, 1.52, 2.47, 1.13, 2.969, -1.716, 24, 0],
  [6.363, 0.45, 0.144, 1.465, 2.36, 1.14, 2.969, -1.716, 23, -0.3],
  // Cruce alto sobre la barandilla. La cámara sigue la cuerda y baja hasta los ojos.
  [6.564, 0.285, 0.469, 3.18, 3.54, 1.55, 1.58, -0.713, 31, 1.3],
  [6.687, -0.565, 0.536, 1.72, 1.5, 2.007, -0.15, 0.049, 29, -0.3],
  [6.797, -0.995, 0.421, 0.767, 0.61, 1.94, -0.2, 0.029, 26, -1.05],
  [6.875, -1.12, 0.366, 0.692, 0.536, 1.926, -0.201, 0.023, 25, -0.84],
  [6.954, -1.266, 0.286, 1.419, 1.15, 1.99, -0.155, 0.025, 28, 0.18],
  [7.117, -1.74, 0.16, 2.84, 2.32, 1.54, -0.08, 0, 28, -1.6],
  [7.4, -1.32, 0.136, 2.69, 2.17, 1.48, -0.03, 0, 26, 1.4],
  [7.7, -0.9, 0.171, 3.19, 2.61, 1.43, -0.08, 0, 27, -0.9],
  [7.954, -0.6, 0.327, 6.09, 4.82, 1.47, -0.02, 0, 30, -0.45],
  [8.23, -0.25, 0.48, 9.27, 6.52, 1.17, 0, 0, 26, 0],
  [8.45, -0.39, 0.405, 9.38, 6.6, 1.2, 0, 0, 25, 0],
  [8.94, -0.774, 0.289, 8.3, 6.05, 1.27, 0, 0, 23, 0],
]

export const stops = path.map((row) => row[0])
// El ángulo no rebota en el meridiano. Interpolar el logaritmo mantiene un
// cambio relativo de tamaño regular tanto en la vista aérea como en el detalle.
const keys = path.map(([p, a, b, w, h, ...rest]) => [
  p,
  p < 0.99 ? a : a - 2 * Math.PI,
  b,
  Math.log(w),
  Math.log(h),
  ...rest,
])

// Hermite monótona para intervalos de duración desigual. Cada nudo comparte
// tangente a ambos lados, sin adelantar el giro o atravesar el objeto al frenar.
const slopes = keys.map((row, i) =>
  row.map((v, k) => {
    const prev = keys[i - 1],
      next = keys[i + 1]
    if (!prev || !next) return 0
    const h = row[0] - prev[0],
      j = next[0] - row[0]
    const l = (v - prev[k]) / h,
      r = (next[k] - v) / j
    if (l * r <= 0) return 0
    return (3 * (h + j)) / ((2 * j + h) / l + (2 * h + j) / r)
  }),
)

export function pose(p, out = []) {
  const i = Math.min(
    keys.length - 2,
    Math.max(
      0,
      stops.findLastIndex((t) => t <= p),
    ),
  )
  const a = keys[i],
    b = keys[i + 1],
    h = b[0] - a[0]
  const t = Math.min(1, Math.max(0, (p - a[0]) / h)),
    u = 1 - t
  for (let k = 1; k < a.length; ++k) {
    const v =
      a[k] +
      (b[k] - a[k]) * t * t * (1 + 2 * u) +
      h * u * t * (u * slopes[i][k] - t * slopes[i + 1][k])
    out[k - 1] = k === 3 || k === 4 ? Math.exp(v) : v
  }
  return out
}

// El giro inicial dura dos pantallas. Una aceleración corta une ambas
// escalas temporales sin un cambio brusco de velocidad al llegar al plano.
export function progressAt(t) {
  if (t <= 1.8) return 0.5 * t
  if (t >= 2.2) return t - 1
  const v = (t - 1.8) / 0.4
  return t * 0.5 + 0.1 * v * v
}

// GSAP puede estar compensando aún el desplazamiento de la escena anterior.
// Fundir el movimiento de salida evita un salto si el álbum ya está en marcha.
export function albumPosition(p, exit) {
  const t = Math.min(1, Math.max(0, (p - 8.2) / 0.25))
  return p + 0.49 * exit * t * t * (3 - 2 * t)
}

// Dos alturas adicionales alrededor del detalle y del balanceo. La integral
// de una rampa lineal preserva la velocidad en ambas uniones con el montaje.
export const scrollSpan = 11.45
export const filmSpan = 9.45
function ramp(x) {
  if (x <= 0) return 0
  return x < 0.4 ? (x * x) / 0.8 : x - 0.2
}

export function filmTime(scroll) {
  return scroll - (2 / 3.3) * (ramp(scroll - 7.37) - ramp(scroll - 10.67))
}
