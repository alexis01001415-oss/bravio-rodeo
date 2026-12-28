import { MoveHorizontal, ArrowUpRight, Timer, ArrowUp } from 'lucide-react'
import { QuoteProvider, Cotizador } from '../src/cotizador'
import { Contacto } from '../src/contacto'
import Header from './Header'
import Motion from './Motion'
import Telefono from './Telefono'

const chapters = [
  [0, 'La bestia', 'por dentro', 'Del primer tornillo al último giro.'],
  [
    1.52,
    'Puro',
    'nervio',
    'Un eje de acero, dos movimientos. El motor combina giros y balanceos para que no le agarres el modo.',
  ],
  [
    2.47,
    'Caer es',
    'parte del plan',
    'Los canales de aire y el borde elevado de la lona de PVC ayudan a amortiguar la caída. Tu orgullo va por su cuenta.',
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
    4.97,
    'Tú marcas',
    'el ritmo',
    'La consola permite ajustar el giro y parar la monta. Dos bocinas para que se oigan las porras. Y los gritos.',
  ],
]

function Ruedo() {
  return (
    <>
      <div className="experience">
        <div id="toro"></div>
        <div className="stage">
          <section className="cover" aria-label="Bravío, renta de toro mecánico">
            <img
              className="hero-print"
              fetchPriority="high"
              src="./3d/portada.webp"
              srcSet="./3d/portada-m.webp 960w, ./3d/portada.webp 1700w"
              sizes="(max-width: 680px) 108vw, 105vh"
              width="1700"
              height="1530"
              alt=""
            />
            <div className="playbill">
              <h1>
                <span className="opening">
                  <i></i>Los únicos<i></i>
                </span>
                <img
                  className="horn-type"
                  fetchPriority="high"
                  src="./art/cuernos.svg"
                  alt="cuernos"
                  width="1250"
                  height="235"
                />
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
              <p className="service">
                Renta de
                <br />
                <strong>toro mecánico</strong>
              </p>
              <p className="location">
                Ciudad de México
                <br />
                <strong>y área metropolitana</strong>
              </p>
            </div>
          </section>
          <section className="assembly" aria-label="Cómo se monta el toro">
            <div className="grid"></div>
            <div className="blue-glow"></div>
            <div className="arena-paper"></div>
            <div
              className="model"
              tabIndex="0"
              role="group"
              aria-label="Toro mecánico en 3D. Arrastra o usa las flechas del teclado para girarlo."
            >
              <img
                className="kit-view"
                src="./3d/bravio.webp"
                loading="lazy"
                width="1600"
                height="1152"
                alt="Toro con cama de aire, consola y bocinas"
              />
            </div>
            {chapters.map(([at, first, last, copy]) => {
              return (
                <div className="annotation" key={at} data-at={at}>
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
        <div className="track">
          <div className="lead">
            <div className="kicker">Un toro para cada fiesta</div>
            <h2 id="fiestas-title">
              A ver quién
              <br />
              <em>se raja.</em>
            </h2>
          </div>
          <article className="scene family">
            <div className="photo">
              <div aria-hidden="true"></div>
            </div>
            <h3>En familia</h3>
            <p>
              Tu tío lleva años diciendo que en sus tiempos montaba toros. Llegó la hora de pedirle
              pruebas.
            </p>
          </article>
          <article className="scene wedding">
            <div className="photo">
              <div aria-hidden="true"></div>
            </div>
            <h3>Bodas</h3>
            <p>Que se juren amor eterno. Y que los únicos cuernos de la noche sean los nuestros.</p>
          </article>
          <article className="scene team">
            <div className="photo">
              <div aria-hidden="true"></div>
            </div>
            <h3>Corporativos</h3>
            <p>
              Hoy sí puedes gritar «¡que caiga el jefe!». Armamos rondas por equipos para tu posada
              o fiesta de oficina.
            </p>
          </article>
          <article className="scene kids">
            <div className="photo">
              <div aria-hidden="true"></div>
            </div>
            <h3>Infantiles</h3>
            <p>
              Un turno a la vez, modo suave y un adulto presente. El operador verifica los límites
              del equipo antes de cada monta.
            </p>
            <a href="#menores">
              Seguridad para peques <ArrowUpRight aria-hidden="true" />
            </a>
          </article>
          <article className="scene friends">
            <div className="photo">
              <div aria-hidden="true"></div>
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
            duda, se suspende el turno. Toda monta conlleva riesgo de caída.
          </p>
        </details>
        <details>
          <summary>¿Cuánto espacio necesito?</summary>
          <p>
            La cama cuadrada de este modelo mide unos 5.2 metros por lado. Hay que dejar espacio
            adicional para la consola, las bocinas, el acceso y el perímetro libre. También se
            revisan el terreno, la altura y la conexión eléctrica.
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
      <canvas className="dust" aria-hidden="true"></canvas>
      <a className="final-mark" href="#inicio" aria-label="Volver al inicio">
        <img src="./art/bravio.svg" width="1170" height="330" alt="Bravío" />
      </a>
      <div className="ender">
        <button className="challenge">
          ¿Aguantas 8 segundos? <Timer aria-hidden="true" />
        </button>
        <a href="#inicio">
          Volver arriba <ArrowUp aria-hidden="true" />
        </a>
      </div>
      <div className="credits">
        <span>Bravío · CDMX y área metropolitana · Proyecto ficticio</span>
        <a href="https://github.com/alexis01001415-oss/bravio-rodeo" target="_blank" rel="noopener">
          Código y fuentes ↗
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
          <span className="load-rail">
            <i></i>
          </span>
          <span className="load-value">0%</span>
        </div>
      </div>
      <Header />
      <main>
        <Ruedo />
        <Eventos />
        <Telefono />
        <Montaje />
        <Cotizador />
        <Preguntas />
        <Contacto />
      </main>
      <Footer />
      <Motion />
    </QuoteProvider>
  )
}
