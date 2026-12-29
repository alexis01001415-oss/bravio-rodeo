'use client'

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { ArrowUpRight, CircleHelp, Copy, Mail, X } from 'lucide-react'
import { useQuote, money } from '../src/cotizador'

function Emblem({ onNavigate }) {
  return (
    <a className="emblem" href="#inicio" aria-label="Bravío, volver al inicio" onClick={onNavigate}>
      <svg
        className="skull-mark"
        aria-hidden="true"
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 116 72"
      >
        <path
          className="skull"
          fill="currentColor"
          fillRule="evenodd"
          d="M0 0Q13 23 40 16L43 10L53 14L58 7L64 14L74 10L77 16Q103 23 116 0Q113 28 82 30L97 33Q90 41 78 39L70 55L73 61L65 71H51L43 61L46 55L38 39Q26 41 19 33L34 30Q3 28 0 0ZM37 28L54 37L45 37ZM79 28L62 37L71 37ZM49 57L48 61L55 62ZM67 57L68 61L61 62Z"
        />
        <g className="blaze">
          <path className="eyes" d="M35 27L55 37L44 38ZM81 27L61 37L72 38Z" />
          <g className="flares">
            <path
              className="flame"
              d="M48 59Q35 58 35 72Q33 78 25 77Q31 84 38 81Q34 88 23 89Q45 96 47 81Q45 74 48 71Q42 74 42 77Q39 69 48 59Z"
            />
            <path
              className="flame"
              d="M68 59Q81 58 81 72Q83 78 91 77Q85 84 78 81Q82 88 93 89Q71 96 69 81Q71 74 68 71Q74 74 74 77Q77 69 68 59Z"
            />
            <path
              fill="#ffcd49"
              d="M46 63Q38 68 39 76L35 75L38 80L34 85Q45 82 42 76Q40 72 46 63ZM70 63Q78 68 77 76L81 75L78 80L82 85Q71 82 74 76Q76 72 70 63Z"
            />
            <g className="sparks">
              <path d="M20 72l6-5-2 8zM13 86l6-3-3 6zM96 72l-6-5 2 8zM103 86l-6-3 3 6z" />
            </g>
          </g>
        </g>
      </svg>
      <svg
        className="wordmark"
        aria-hidden="true"
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 1170 330"
        preserveAspectRatio="none"
      >
        <g fill="currentColor" fillRule="evenodd">
          <path d="M0 50H166L196 80V157L173 179L199 203V293L164 328H0V290L14 283V95L0 88ZM92 105V158H118V105ZM92 208V271H120V208Z" />
          <path d="M212 50H378L410 81V169L384 193L407 214V284L420 291V328H333V220L325 214H304V283L316 290V328H212V290L225 283V94L212 88ZM304 106V159H332V106Z" />
          <path d="M468 50H583L624 284L637 291V328H534V289L548 283L545 254H503L500 283L514 289V328H423V291L435 284ZM523 107L509 201H538L526 107Z" />
          <path d="M598 50H703V88L689 95L711 253H714L735 95L720 88V50H819V89L807 96L765 328H655L613 96L598 89Z" />
          <path d="M828 50H938V88L924 96V282L938 290V328H828V290L842 282V96L828 88ZM893 0H972L907 36H851Z" />
          <path d="M990 48H1131L1169 85V294L1131 330H990L952 294V85ZM1046 104L1034 115V261L1046 273H1076L1087 261V115L1076 104Z" />
        </g>
      </svg>
    </a>
  )
}

function MenuLink({ href, className, title, copy, children }) {
  function origin({ currentTarget, clientX, clientY, pointerType }) {
    if (pointerType === 'touch') return
    const rect = currentTarget.getBoundingClientRect()
    currentTarget.style.setProperty('--entry-x', clientX - rect.left + 'px')
    currentTarget.style.setProperty('--entry-y', clientY - rect.top + 'px')
  }
  return (
    <a href={href} className={className} onPointerEnter={origin}>
      {children}
      <div className="menu-copy">
        <strong>{title}</strong>
        <small>{copy}</small>
      </div>
    </a>
  )
}

function Navigation({ open, onClose }) {
  const menu = useRef(null)

  useLayoutEffect(() => {
    if (!open) return
    menu.current.scrollTop = 0
    document.body.classList.add('menu-open')
    const background = document.querySelectorAll('main:not([inert]), #cierre:not([inert])')
    background.forEach((node) => {
      node.inert = true
    })
    const escape = (e) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('keydown', escape)
      document.body.classList.remove('menu-open')
      background.forEach((node) => {
        node.inert = false
      })
    }
  }, [open, onClose])

  return (
    <nav
      id="menu"
      ref={menu}
      hidden={!open}
      aria-label="Explorar Bravío"
      onClick={(e) => {
        if (e.target === e.currentTarget || e.target.closest('a')) onClose()
      }}
    >
      <div className="bento">
        <MenuLink
          href="#toro"
          className="nav-bull"
          title="El toro 3D"
          copy="Gíralo y descubre cómo se arma."
        >
          {open && <img src="./3d/bravio.webp?v=11" width="1600" height="1152" alt="" />}
        </MenuLink>
        <MenuLink
          href="#eventos"
          className="nav-events"
          title="Eventos"
          copy="Cinco pretextos para montar."
        />
        <MenuLink
          href="#accion"
          className="nav-film"
          title="En acción"
          copy="Mira al toro en el patio."
        />
        <MenuLink
          href="#pista"
          className="nav-how"
          title="Cómo funciona"
          copy="Del montaje al último giro."
        >
          <span className="lottie" aria-hidden="true" data-name="sombrero" />
        </MenuLink>
        <MenuLink
          href="#cotizar"
          className="nav-price"
          title="Cotizar"
          copy="Elige tus horas y baja el PDF."
        />
        <MenuLink
          href="#preguntas"
          className="nav-faq"
          title="Preguntas"
          copy="Precios, espacio y requisitos."
        />
        <MenuLink
          className="nav-kids"
          href="#peques"
          title="Para peques"
          copy="Cómo cuidamos cada turno."
        >
          <span className="lottie" aria-hidden="true" data-name="herradura" />
        </MenuLink>
        <MenuLink
          href="#contacto"
          className="nav-talk"
          title="Contacto"
          copy="Cuéntanos tu plan de fiesta."
        />
      </div>
    </nav>
  )
}

function WhatsAppIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor" width="24" height="24">
      <path
        fill="none"
        stroke="currentColor"
        strokeWidth="1.85"
        strokeLinejoin="round"
        d="M3.52 16.94 2.15 22l5.16-1.34A9.67 9.67 0 1 0 3.52 16.94Z"
      />
      <path d="M8.8 6.59c.36 0 .48.08.64.47l1.04 2.44c.14.33.08.6-.14.86l-.7.8c-.16.17-.18.32-.04.54a8.61 8.61 0 0 0 3.96 3.39c.28.11.4.04.55-.15l1.02-1.25c.21-.25.47-.3.8-.16l2.08 1.01c.37.18.49.32.4.81-.28 1.67-1.5 2.41-2.88 2.34-1.67-.09-3.95-1.11-5.95-3.01-1.88-1.79-3.04-3.58-3.05-5.27a3.22 3.22 0 0 1 1.28-2.6c.24-.19.57-.22.99-.22Z" />
    </svg>
  )
}

function Message({ modal }) {
  const { quote } = useQuote()
  const input = useRef(null)
  const [status, setStatus] = useState('')
  const extra = quote.items
    .filter((item) => item.id && item.count)
    .map((item) => item.title.toLowerCase())
  const suggestion =
    '¡Hola, Bravío! Me interesa el toro para un evento ' +
    quote.event.toLowerCase() +
    ' de ' +
    quote.hours +
    ' horas' +
    (extra.length ? ' con ' + extra.join(' y ') : '') +
    '. Mi cotización es de ' +
    money(quote.total) +
    ' MXN. ¿Qué fechas tienen libres?'
  async function copy() {
    try {
      await navigator.clipboard.writeText(input.current.value)
      setStatus('¡Listo! Ya puedes pegarlo en tu chat.')
    } catch {
      if (!modal.current?.open) return
      input.current.focus()
      input.current.select()
      setStatus('Seleccionamos el texto para que lo copies.')
    }
  }
  return (
    <dialog
      ref={modal}
      id="wa-message"
      aria-labelledby="wa-heading"
      aria-describedby="wa-intro"
      onClose={() => setStatus('')}
      onClick={(e) => {
        if (e.target === e.currentTarget) e.currentTarget.close()
      }}
    >
      <div>
        <button
          type="button"
          className="dialog-close"
          aria-label="Cerrar borrador"
          onClick={() => modal.current.close()}
        >
          <X aria-hidden="true" />
        </button>
        <div className="kicker">
          <WhatsAppIcon /> WhatsApp
        </div>
        <h2 id="wa-heading">Arma tu mensaje.</h2>
        <p id="wa-intro">
          Edita y copia tu cotización para compartirla. Esta demo no envía mensajes.
        </p>
        <textarea
          key={quote.code}
          ref={input}
          aria-label="Borrador de WhatsApp"
          rows={5}
          defaultValue={suggestion}
          onChange={() => setStatus('')}
        />
        <button type="button" className="ticket" onClick={copy}>
          Copiar mensaje <Copy size={17} aria-hidden="true" />
        </button>
        <p role="status">{status}</p>
      </div>
    </dialog>
  )
}

// Detecta únicamente controles que cruzan la esquina. No mide la página
// en cada evento de desplazamiento.
function FloatingChat({ onOpen }) {
  const dock = useRef(null)
  useEffect(() => {
    if (!window.IntersectionObserver) return
    const button = dock.current
    let observer
    function watch() {
      observer?.disconnect()
      button.classList.remove('at-edge')
      if (innerWidth > 1200) return
      const occupied = new Set()
      observer = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting) occupied.add(entry.target)
            else occupied.delete(entry.target)
          }
          button.classList.toggle('at-edge', occupied.size > 0)
        },
        { rootMargin: 74 - innerHeight + 'px 0px 0px ' + (68 - innerWidth) + 'px' },
      )
      document
        .querySelectorAll(':is(main, #cierre) :is(a, button, label, input, textarea, summary)')
        .forEach((el) => observer.observe(el))
    }
    watch()
    window.addEventListener('resize', watch)
    return () => {
      window.removeEventListener('resize', watch)
      observer?.disconnect()
    }
  }, [])
  return (
    <button
      ref={dock}
      className="wa-dock"
      type="button"
      aria-label="Preparar mensaje de WhatsApp"
      title="WhatsApp"
      aria-haspopup="dialog"
      aria-controls="wa-message"
      onClick={onOpen}
    >
      <WhatsAppIcon />
    </button>
  )
}

export default function Header() {
  const toggle = useRef(null)
  const modal = useRef(null)
  const [scrolled, setScrolled] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)

  useEffect(() => {
    function update() {
      setScrolled(window.scrollY > window.innerHeight * 0.32)
    }
    update()
    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    return () => {
      window.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
    }
  }, [])

  const closeMenu = useCallback(() => {
    setMenuOpen(false)
    toggle.current.focus({ preventScroll: true })
  }, [])
  function navigate() {
    setMenuOpen(false)
  }
  function openChat() {
    navigate()
    modal.current.showModal()
  }
  return (
    <>
      <header id="cabecera" className={scrolled ? 'scrolled' : undefined}>
        <Emblem onNavigate={navigate} />
        <div className="tools">
          <a
            className="quick-link"
            href="#contacto"
            aria-label="Contacto"
            title="Contacto"
            onClick={navigate}
          >
            <Mail aria-hidden="true" size={21} />
            <span>Contacto</span>
          </a>
          <a
            className="quick-link"
            href="#preguntas"
            aria-label="Preguntas frecuentes"
            title="Preguntas frecuentes"
            onClick={navigate}
          >
            <CircleHelp aria-hidden="true" size={22} />
            <span>Preguntas frecuentes</span>
          </a>
          <button
            type="button"
            className="wa-header"
            aria-label="WhatsApp"
            title="WhatsApp"
            aria-haspopup="dialog"
            aria-controls="wa-message"
            onClick={openChat}
          >
            <WhatsAppIcon />
          </button>
          <a className="ticket compact" href="#cotizar" onClick={navigate}>
            <span>Cotizar</span>
            <ArrowUpRight size={19} aria-hidden="true" />
          </a>
          <button
            ref={toggle}
            type="button"
            className="menu-toggle"
            aria-label={menuOpen ? 'Cerrar menú' : 'Menú'}
            aria-expanded={menuOpen}
            aria-controls="menu"
            onClick={() => setMenuOpen((previous) => !previous)}
          >
            <span className="burger" />
            <span>{menuOpen ? 'Cerrar' : 'Menú'}</span>
          </button>
        </div>
        <Navigation open={menuOpen} onClose={closeMenu} />
      </header>
      <FloatingChat onOpen={openChat} />
      <Message modal={modal} />
    </>
  )
}
