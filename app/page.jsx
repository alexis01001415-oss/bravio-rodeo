import { MoveHorizontal, ArrowUpRight, ArrowUp, MapPin } from 'lucide-react'
import { QuoteProvider, Cotizador } from '../src/cotizador'
import { Contacto } from '../src/contacto'
import { Peques, Redes } from './Fiesta'
import Header from './Header'
import Motion from './Motion'
import Telefono from './Telefono'

const chapters = [
  [0, 'La bestia', 'por dentro', 'Del primer tornillo al último giro.'],
  [
    1.52,
    'Puro',
    'nervio',
    'Bajo la lona va el bastidor de acero. El eje transmite el giro y la inclinación a la montura. ¿Ya le agarraste el ritmo? Ahí te va la vuelta.',
  ],
  [
    2.577,
    'Caer es',
    'parte del plan',
    'Los canales de aire y el borde elevado de la lona de PVC ayudan a amortiguar la caída. Tu orgullo va por su cuenta.',
    'spread',
  ],
  [
    3.55,
    'Cuernos',
    'con estilo',
    'Bajo la cubierta de pelo bicolor, un cuerpo acolchado se inclina sobre el eje. Aquí la única piel que se eriza es la tuya.',
  ],
  [
    4.29,
    'Agárrate',
    'con ganas',
    'Montura baja de cuero, costuras reforzadas y agarre de cuerda. El operador te enseña dónde sujetarte antes de arrancar.',
  ],
  [
    5.124,
    'Tú marcas',
    'el ritmo',
    'Con la palanca y los mandos de giro y balanceo, el operador ajusta la intensidad. El paro queda al alcance de su mano.',
    'right',
  ],
  [
    5.8,
    'Porras a',
    'todo volumen',
    'Dos bocinas sobre tripié para la música y el llamado a pista. Tus cuates se encargan de los gritos.',
    'right',
  ],
  [
    6.572,
    'Pura',
    'bravura',
    'Primero cabecea, después se ladea y, cuando ya le agarraste el modo, da la vuelta. ¿Todavía muy gallito?',
  ],
  [
    7.995,
    'Que empiece',
    'el relajo',
    'Tú pones la banda. Nosotros llevamos el ruedo, el operador y todo el equipo para armar la fiesta.',
  ],
]

function Ruedo() {
  return (
    <>
      <div className="experience">
        <div id="toro"></div>
        <div className="stage">
          <section className="cover" aria-label="Bravío, renta de toro mecánico">
            <div className="valley" aria-hidden="true">
              <div className="weather" />
              <div className="daystar" />
              <div className="mesas" />
              <div className="land" />
              <div className="dusk" />
            </div>
            <div className="playbill">
              <p className="service">
                <i aria-hidden="true" /> Renta de toro mecánico <i aria-hidden="true" />
              </p>
              <h1>
                <span className="opening">Los únicos</span>{' '}
                <img
                  className="horn-type"
                  fetchPriority="high"
                  src="./art/cuernos.svg"
                  alt="cuernos"
                  width="1210"
                  height="228"
                />{' '}
                <span className="punchline">
                  que{' '}
                  <em>
                    sí
                    <svg aria-hidden="true" viewBox="0 0 100 14" preserveAspectRatio="none">
                      <path d="M2 10 Q43 -1 98 4 M9 13 Q40 7 82 8" pathLength="1" />
                    </svg>
                  </em>{' '}
                  vas a pedir.
                </span>
              </h1>
              <p className="location">
                <MapPin size={18} aria-hidden="true" /> Ciudad de México y área metropolitana
              </p>
            </div>
          </section>
          <div className="print-entry">
            <div className="hero-art" aria-hidden="true">
              <img
                className="hero-print"
                fetchPriority="high"
                src="./3d/portada.webp?v=11"
                srcSet="./3d/portada-m.webp?v=11 900w, ./3d/portada.webp?v=11 1800w"
                sizes="(max-width: 680px) 100vw, 145vw"
                width="1800"
                height="2000"
                alt=""
              />
            </div>
          </div>
          <section className="assembly" aria-label="Cómo se monta el toro">
            <div className="grid"></div>
            <div className="blue-glow"></div>
            <div className="arena-paper" />
            <div className="album-mount" aria-hidden="true" />
            <div
              className="model"
              tabIndex="0"
              role="group"
              aria-label="Toro mecánico en 3D. Arrastra o usa las flechas del teclado para girarlo."
            >
              <img
                className="kit-view"
                src="./3d/bravio.webp?v=11"
                loading="lazy"
                width="1600"
                height="1152"
                alt="Toro con cama de aire, consola y bocinas"
              />
            </div>
            {chapters.map(([at, first, last, copy, layout = 'left']) => {
              return (
                <div className="annotation" key={at} data-at={at} data-layout={layout}>
                  <h2>
                    {first} <br />
                    <span>{last}</span>.
                  </h2>
                  <p>{copy}</p>
                </div>
              )
            })}
            <div className="drag-note">
              <MoveHorizontal aria-hidden="true" /> Arrastra para girar
            </div>
          </section>
        </div>
      </div>
      <div className="assembly-notes">
        {chapters.slice(1, -1).map(([at, first, last, copy]) => (
          <div key={at}>
            <h3>
              {first} {last}.
            </h3>
            <p>{copy}</p>
          </div>
        ))}
      </div>
    </>
  )
}
function Eventos() {
  return (
    <section id="eventos" className="events" aria-labelledby="fiestas-title">
      <div className="gallery">
        <div className="festival-rings" aria-hidden="true" />
        <div className="track">
          <div className="lead">
            <div className="kicker">Un toro, cinco pretextos</div>
            <h2 id="fiestas-title">
              A ver quién
              <br />
              <em>se raja.</em>
            </h2>
          </div>
          <article className="scene family">
            <div className="photo">
              <div aria-hidden="true">
                <div className="lottie event-art" data-name="fiesta-familia"></div>
              </div>
            </div>
            <h3>En familia</h3>
            <p>
              Tu tío lleva años diciendo que en sus tiempos montaba toros. Llegó la hora de pedirle
              pruebas.
            </p>
          </article>
          <article className="scene wedding">
            <div className="photo">
              <div aria-hidden="true">
                <div className="lottie event-art" data-name="fiesta-boda"></div>
              </div>
            </div>
            <h3>Bodas</h3>
            <p>Que se juren amor eterno. Y que los únicos cuernos de la noche sean los nuestros.</p>
          </article>
          <article className="scene team">
            <div className="photo">
              <div aria-hidden="true">
                <div className="lottie event-art" data-name="fiesta-equipo"></div>
              </div>
            </div>
            <h3>Corporativos</h3>
            <p>
              Hoy sí puedes gritar «¡que caiga el jefe!». Armamos rondas por equipos para tu posada
              o fiesta de oficina.
            </p>
          </article>
          <article className="scene kids">
            <div className="photo">
              <div aria-hidden="true">
                <div className="lottie event-art" data-name="fiesta-peques"></div>
              </div>
            </div>
            <h3>Infantiles</h3>
            <p>
              El sombrero les queda grande. Las ganas de subirse, todavía más. Mira cómo va su
              turno.
            </p>
            <a href="#peques">
              Seguridad para peques <ArrowUpRight aria-hidden="true" />
            </a>
          </article>
          <article className="scene friends">
            <div className="photo">
              <div aria-hidden="true">
                <div className="lottie event-art" data-name="fiesta-cumple"></div>
              </div>
            </div>
            <h3>Cumpleaños</h3>
            <p>
              Ya soplaste las velas. Ahora agárrate fuerte y deja que tus amigos graben la
              evidencia.
            </p>
          </article>
        </div>
      </div>
    </section>
  )
}
function Montaje() {
  return (
    <section id="pista">
      <div className="kicker">De la llegada al último giro</div>
      <h2>
        Tú pon la <em>fecha.</em>
      </h2>
      <div className="illustrations">
        <svg className="trail" viewBox="0 0 1200 250" preserveAspectRatio="none" aria-hidden="true">
          <path pathLength="1" d="M82 192C222 -103 459 312 598 135S854 28 1107 145" />
        </svg>
        <article>
          <div className="lottie" data-name="sombrero" aria-hidden="true"></div>
          <h3>Llegamos</h3>
          <p>
            Revisamos el espacio, montamos el ruedo y probamos el equipo antes de que llegue la
            banda.
          </p>
        </article>
        <article>
          <div className="lottie" data-name="bota" aria-hidden="true"></div>
          <h3>¡A montar!</h3>
          <p>
            El operador lleva el ritmo y las bocinas ponen el ambiente. ¿Tu primera vez? Empezamos
            suave.
          </p>
        </article>
        <article>
          <div className="lottie" data-name="herradura" aria-hidden="true"></div>
          <h3>Recogemos</h3>
          <p>
            Nos llevamos el equipo y te dejamos las anécdotas. Lo que acabe en el chat de la familia
            ya es cosa tuya.
          </p>
        </article>
      </div>
    </section>
  )
}
function Preguntas() {
  return (
    <section id="preguntas" aria-labelledby="faq-title">
      <div>
        <div className="kicker">Preguntas frecuentes</div>
        <h2 id="faq-title">
          Sin rodeos<span>.</span>
        </h2>
        <div className="faq-stamp" aria-hidden="true">
          <img src="./art/dudas.svg" width="330" height="277" alt="" loading="lazy" />
        </div>
      </div>
      <div className="answers">
        <details>
          <summary>¿Qué incluye la renta?</summary>
          <p>
            Traslado en CDMX, montaje, toro mecánico, cama inflable, operador, consola de control,
            bocinas y retiro. Las horas contratadas son de juego. El montaje y el retiro van por
            nuestra cuenta. Si la fiesta es en el área metropolitana, revisamos el costo del
            traslado según la zona.
          </p>
        </details>
        <details>
          <summary>¿Cuánto cuesta y por cuánto tiempo?</summary>
          <p>
            Dos horas cuestan $3,900 MXN. Puedes sumar hasta cuatro horas por $900 MXN cada una. Las
            luces cuestan $600 MXN y el animador para concurso, $800 MXN por evento.
          </p>
        </details>
        <details id="menores">
          <summary>¿Pueden subir niñas y niños?</summary>
          <p>
            Depende del equipo y de cada participante. El operador verifica los requisitos de edad,
            estatura y peso del fabricante y pide la presencia y autorización de un adulto
            responsable.
          </p>
          <p>
            Se monta de uno en uno, con movimientos suaves, cama inflable y control de parada en
            manos del operador. Si el menor no cumple los requisitos, quiere bajar o hay alguna
            duda, se suspende el turno. Toda monta conlleva riesgo de caída.{' '}
            <a className="parent-link" href="#peques">
              Conoce el turno de los peques.
            </a>
          </p>
        </details>
        <details id="lugar">
          <summary>¿Cuánto espacio necesito?</summary>
          <p>
            En esta recreación, la cama ocupa unos 5.2 metros por lado. Confirmamos el espacio de tu
            evento antes de reservar. Hay que dejar espacio adicional para la consola, las bocinas,
            el acceso y el perímetro libre. También se revisan el terreno, la altura y la conexión
            eléctrica.
          </p>
        </details>
        <details>
          <summary>¿Y si llueve?</summary>
          <p>
            El operador detiene la actividad cuando las condiciones dejan de ser adecuadas. Podemos
            revisar un lugar cubierto con altura suficiente o buscar otra fecha.
          </p>
        </details>
        <details>
          <summary>¿Puedo pedir que le bajen?</summary>
          <p>
            Claro. El operador ajusta el giro y el balanceo a cada persona. Si quieres parar,
            díselo. Aquí se vale echarse para atrás.
          </p>
        </details>
        <details>
          <summary>¿Tengo que llevar a alguien para manejarlo?</summary>
          <p>
            Va un operador con el equipo. Él se ocupa de los mandos, explica cada turno y detiene la
            monta cuando se lo pidas.
          </p>
        </details>
        <details>
          <summary>¿Puedo armar un torneo por equipos?</summary>
          <p>
            Sí. Elige el animador al cotizar y cuéntanos cuántos equipos vienen. Organizamos las
            rondas y las porras. Tu jefe también puede perder.
          </p>
        </details>
        <details>
          <summary>¿Y si mi peque prefiere mirar?</summary>
          <p>
            También hay lugar en la porra. Puede elegir el nombre del equipo y animar desde fuera
            del ruedo, junto a su adulto responsable.
          </p>
        </details>
        <details>
          <summary>¿La cotización aparta mi fecha?</summary>
          <p>
            Bravío es un proyecto ficticio. Puedes calcular tu renta y guardar el PDF. La página no
            realiza cobros ni confirma reservas.
          </p>
        </details>
      </div>
    </section>
  )
}
function Footer() {
  return (
    <footer id="pie">
      <div className="sunset">
        <canvas className="dust" aria-hidden="true"></canvas>
        <div className="evening" aria-hidden="true"></div>
        <a className="final-mark" href="#inicio" aria-label="Volver al inicio">
          <img src="./art/bravio.svg" width="1170" height="330" alt="Bravío" />
        </a>
      </div>
      <div className="ranch-directory">
        <nav aria-label="Mapa del sitio">
          <h3>El ruedo</h3>
          <a href="#toro">El toro 3D</a>
          <a href="#eventos">Eventos</a>
          <a href="#peques">Para peques</a>
          <a href="#accion">En acción</a>
        </nav>
        <nav aria-label="Planear el evento">
          <h3>Tu fiesta</h3>
          <a href="#pista">Cómo funciona</a>
          <a href="#lugar">Espacio necesario</a>
          <a href="#cotizar">Cotizador</a>
          <a href="#preguntas">Preguntas</a>
        </nav>
        <address>
          <h3>La base</h3>
          <p>
            Privada del Estribo 27
            <br />
            Col. Rancho Estrella
            <br />
            Ciudad de México
          </p>
          <a href="#contacto">
            hola@bravio.example <ArrowUpRight size={16} />
          </a>
        </address>
        <div>
          <h3>La banda</h3>
          <Redes />
          <a className="ticket" href="#contacto">
            <span>Escríbenos</span>
            <ArrowUpRight size={18} />
          </a>
        </div>
      </div>
      <div className="credits">
        <span>© Bravío · Proyecto ficticio · Dirección y redes simuladas</span>
        <a href="#inicio">
          Volver arriba <ArrowUp aria-hidden="true" />
        </a>
      </div>
    </footer>
  )
}

export default function Home() {
  return (
    <QuoteProvider>
      <div className="prelude" aria-hidden="true">
        <div className="load-status">
          <span className="load-value">0%</span>
        </div>
      </div>
      <Header />
      <main>
        <Ruedo />
        <Eventos />
        <Peques />
        <Telefono />
        <Montaje />
        <Cotizador />
        <Preguntas />
      </main>
      <div id="cierre">
        <div className="form-wrap">
          <Contacto />
        </div>
        <Footer />
      </div>
      <Motion />
    </QuoteProvider>
  )
}
