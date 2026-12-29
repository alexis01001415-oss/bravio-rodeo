import '../src/style.css'
import '../src/sections.css'
import '../src/mobile.css'
import '../src/cotizador.css'
import '../src/rancho.css'
import '../src/iphone.css'
import '../src/verbena.css'
import '../src/camara.css'
import '../src/ocaso.css'
import '../src/estreno.css'
import '../src/nav.css'

const url = 'https://alexis01001415-oss.github.io/bravio-rodeo/'
const title = 'Bravío — Renta de toro mecánico en CDMX'
const description =
  'Bravío lleva el toro mecánico a tu fiesta en Ciudad de México y área metropolitana. Descubre el montaje en 3D, conoce el equipo y cotiza tu evento en pesos mexicanos.'
export const metadata = {
  title,
  description,
  alternates: { canonical: url },
  icons: { icon: (process.env.NEXT_PUBLIC_BASE_PATH || '') + '/art/mark.svg' },
  openGraph: {
    title,
    description,
    url,
    locale: 'es_MX',
    type: 'website',
    images: [url + 'media/rodeo.jpg'],
  },
}
export const viewport = { themeColor: '#231116' }
export default function RootLayout({ children }) {
  return (
    <html lang="es-MX" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `if((!location.hash || location.hash==='#inicio')&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
          document.documentElement.classList.add('loading')
          window.bravioRelease=setTimeout(()=>document.documentElement.classList.remove('loading','drawing'), 6500)
        }`,
          }}
        />
      </head>
      <body id="inicio">{children}</body>
    </html>
  )
}
