'use client'

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { animate, stagger } from 'animejs'
import { gsap } from 'gsap'
import { ArrowUpRight, X } from 'lucide-react'

function reducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

function Emblem({ onNavigate }) {
  const fire = useRef(null)
  useEffect(() => () => fire.current?.revert(), [])

  function flare(e) {
    if (reducedMotion() || document.documentElement.classList.contains('loading')) return
    const badge = e.currentTarget
    const bull = badge.querySelector('.skull-mark')
    const flares = bull.querySelector('.flares')
    const sparks = bull.querySelector('.sparks')
    fire.current?.revert()
    fire.current = gsap
      .timeline()
      .fromTo(
        bull,
        { rotate: -6, scale: 0.94 },
        { rotate: 0, scale: 1.12, duration: 0.34, ease: 'back.out(2)' },
      )
      .fromTo(
        flares,
        { opacity: 0, scaleY: 0.01 },
        { opacity: 1, scaleY: 1, duration: 0.27, ease: 'power2.out' },
        0.08,
      )
      .to(flares, { scaleY: 0.73, scaleX: 1.12, repeat: 5, yoyo: true, duration: 0.095 }, 0.32)
      .fromTo(sparks, { opacity: 1, y: 0 }, { opacity: 0, y: 10, repeat: 2, duration: 0.31 }, 0.2)
      .to(flares, { scaleY: 0.1, opacity: 0, duration: 0.21 }, 0.95)
      .to(bull, { scale: 1, duration: 0.33 }, 0.88)
  }

  return (
    <a
      className="emblem"
      href="#inicio"
      aria-label="Bravío, volver al inicio"
      onClick={onNavigate}
      onPointerEnter={flare}
      onPointerDown={flare}
      onFocus={(e) => {
        if (e.currentTarget.matches(':focus-visible')) flare(e)
      }}
    >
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

function MenuLink({ href, className, children }) {
  return (
    <a href={href} className={className}>
      {children}
      <ArrowUpRight aria-hidden="true" />
    </a>
  )
}

function Navigation({ open, onClose, onPlay }) {
  const menu = useRef(null)

  useLayoutEffect(() => {
    if (!open) return
    const nav = menu.current
    nav.scrollTop = 0
    document.body.classList.add('menu-open')
    const background = document.querySelectorAll('main:not([inert]), footer:not([inert])')
    background.forEach((node) => {
      node.inert = true
    })

    function onKeyDown(e) {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKeyDown)
    const opening =
      !reducedMotion() &&
      animate(nav.querySelectorAll('.bento > *'), {
        opacity: [0, 1],
        translateY: [30, 0],
        scale: [0.94, 1],
        duration: 480,
        ease: 'outQuart',
        delay: stagger(43),
      })

    return () => {
      if (opening) opening.revert()
      document.removeEventListener('keydown', onKeyDown)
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
        <MenuLink href="#toro" className="nav-bull">
          <img src="./3d/bravio.webp?v=2" loading="lazy" width="1600" height="1152" alt="" />
          <span>El toro 3D</span>
        </MenuLink>
        <MenuLink href="#eventos" className="nav-events">
          <span>Eventos</span>
        </MenuLink>
        <MenuLink href="#accion" className="nav-film">
          <span>En acción</span>
        </MenuLink>
        <MenuLink href="#pista" className="nav-how">
          <span className="lottie" aria-hidden="true" data-name="sombrero" />
          <span>Cómo funciona</span>
        </MenuLink>
        <MenuLink href="#cotizar" className="nav-price">
          <span>Cotizar</span>
        </MenuLink>
        <MenuLink href="#preguntas" className="nav-faq">
          <span>Preguntas</span>
        </MenuLink>
        <button
          type="button"
          className="challenge"
          aria-label="Jugar al reto de los ocho segundos"
          aria-haspopup="dialog"
          aria-controls="juego"
          onClick={onPlay}
        >
          <span className="lottie" aria-hidden="true" data-name="herradura" />
          <span>Reto de 8 s</span>
        </button>
        <MenuLink href="#contacto" className="nav-talk">
          <span>Contacto</span>
        </MenuLink>
      </div>
    </nav>
  )
}

function score(time) {
  const difference = Math.abs(800 - time)
  const seconds = (difference / 100).toFixed(2)
  if (difference <= 5) return '¡Campeón del rodeo!'
  if (difference < 25) return '¡Por un pelo! A ' + seconds + ' s del récord.'
  return (time > 800 ? 'Te pasaste por ' : 'Te faltaron ') + seconds + ' s.'
}

function Game({ open, onClose }) {
  const modal = useRef(null)
  const start = useRef(null)
  const [startedAt, setStartedAt] = useState(null)
  const [time, setTime] = useState(null)
  const running = startedAt !== null

  useEffect(() => {
    if (!open) return
    const dialog = modal.current
    dialog.showModal()
    start.current.focus({ preventScroll: true })
    if (reducedMotion()) return
    const entrance = animate(dialog, {
      scale: [0.82, 1],
      rotate: [-5, 0],
      duration: 520,
      ease: 'outBack',
    })
    return () => entrance.revert()
  }, [open])

  // El contador usa centésimas. Cuando se oculta, deja de dibujar fotogramas.
  useEffect(() => {
    if (startedAt === null) return
    let frame
    function tick() {
      const elapsed = performance.now() - startedAt
      setTime(Math.round(elapsed / 10))
      if (elapsed < 3000) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    const limit = setTimeout(
      () => {
        setTime(3000)
        setStartedAt(null)
      },
      Math.max(0, startedAt + 30000 - performance.now()),
    )
    return () => {
      cancelAnimationFrame(frame)
      clearTimeout(limit)
    }
  }, [startedAt])

  function toggleTimer() {
    const now = performance.now()
    if (running) {
      setTime(Math.min(3000, Math.round((now - startedAt) / 10)))
      setStartedAt(null)
    } else {
      setTime(0)
      setStartedAt(now)
    }
  }

  return (
    <dialog
      ref={modal}
      id="juego"
      aria-labelledby="challenge-title"
      aria-describedby="challenge-rules"
      onClose={() => {
        setStartedAt(null)
        setTime(null)
        onClose()
      }}
      onClick={(e) => {
        if (e.currentTarget !== e.target) return
        const rect = e.currentTarget.getBoundingClientRect()
        if (
          e.clientX < rect.left ||
          e.clientX > rect.right ||
          e.clientY < rect.top ||
          e.clientY > rect.bottom
        )
          e.currentTarget.close()
      }}
    >
      <button
        type="button"
        aria-label="Cerrar reto"
        className="game-close"
        onClick={() => modal.current.close()}
      >
        <X aria-hidden="true" />
      </button>
      <div className="kicker">Reto Bravío</div>
      <h2 id="challenge-title">
        Clava los <em>8 s.</em>
      </h2>
      <p id="challenge-rules">
        Arranca el reloj y páralo a los 8 segundos. Después del segundo 3, cuenta de memoria.
      </p>
      <output className="counter" aria-live="off">
        {running && time >= 300 ? '?.??' : ((time ?? 0) / 100).toFixed(2)}
      </output>
      <div className="result" aria-live="polite">
        {running
          ? 'Detén el reloj a los 8 segundos'
          : time === null
            ? '¿Listo para la monta?'
            : score(time)}
      </div>
      <button ref={start} type="button" className="ticket game-start" onClick={toggleTimer}>
        <span>{running ? '¡Parar!' : time === null ? 'Iniciar reto' : 'Otra vuelta'}</span>
      </button>
    </dialog>
  )
}

export default function Header() {
  const toggle = useRef(null)
  const [scrolled, setScrolled] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [gameOpen, setGameOpen] = useState(false)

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

  useEffect(() => {
    const challenge = document.querySelector('#pie .challenge')
    const play = () => setGameOpen(true)
    challenge?.addEventListener('click', play)
    return () => challenge?.removeEventListener('click', play)
  }, [])

  const closeMenu = useCallback(() => {
    setMenuOpen(false)
    toggle.current.focus({ preventScroll: true })
  }, [])
  function navigate() {
    setMenuOpen(false)
  }

  return (
    <>
      <header id="cabecera" className={scrolled ? 'scrolled' : undefined}>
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
        <Emblem onNavigate={navigate} />
        <div className="tools">
          <a className="ticket compact" href="#cotizar" onClick={navigate}>
            <span>Cotizar</span>
          </a>
        </div>
        <Navigation
          open={menuOpen}
          onClose={closeMenu}
          onPlay={() => {
            closeMenu()
            setGameOpen(true)
          }}
        />
      </header>
      <Game open={gameOpen} onClose={() => setGameOpen(false)} />
    </>
  )
}
