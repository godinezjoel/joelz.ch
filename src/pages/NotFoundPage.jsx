import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { gsap } from 'gsap'
import GrainTrail from '../components/GrainTrail.jsx'
import { usePortal } from '../components/PagePortal.jsx'
import DecryptedText from '../components/reactbits/DecryptedText.jsx'
import Button from '../components/ui/Button.jsx'
import TextLink from '../components/ui/TextLink.jsx'
import './NotFoundPage.css'

const DIGITS = ['4', '0', '4']

const QUIPS = [
  'You’re definitely in the wrong place.',
  'Still nothing here. Just three feral numbers.',
  'Okay, now you’re just breaking the furniture.',
  'Nice spin. Still a 404 though.',
  'Bern is nice, this URL is not.',
]

/**
 * Playful 404 page: spring-physics digits you can fling and spin with the
 * cursor, cheeky copy, and a full-screen ink-circle portal wipe back home.
 */
export default function NotFoundPage() {
  const { pathname } = useLocation()
  const { go } = usePortal()
  const rootRef = useRef(null)
  const stageRef = useRef(null)
  const digitRefs = useRef([])
  const blurRef = useRef(null)
  const matrixRef = useRef(null)
  const copyRef = useRef(null)
  const leavingRef = useRef(false)
  const [quipIdx, setQuipIdx] = useState(0)
  const lastQuipRef = useRef(0)

  // Next joke, at most every 1.4 s (so one fling or bump = one new line)
  const nextQuip = () => {
    const now = performance.now()
    if (now - lastQuipRef.current < 1400) return
    lastQuipRef.current = now
    setQuipIdx((n) => (n + 1) % QUIPS.length)
  }

  // Keep this page out of search results
  useEffect(() => {
    const meta = document.createElement('meta')
    meta.name = 'robots'
    meta.content = 'noindex'
    document.head.appendChild(meta)
    return () => meta.remove()
  }, [])

  // Spring-physics interactive 404 digits
  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const els = digitRefs.current.filter(Boolean)
    const stage = stageRef.current
    if (!els.length || !stage) return

    // Entrance choreography
    if (!reduced) {
      gsap.fromTo(
        els,
        { y: -160, opacity: 0, rotation: (i) => (i - 1) * 28, scale: 0.7 },
        {
          y: 0,
          opacity: 1,
          rotation: (i) => [-6, 4, -5][i],
          scale: 1,
          duration: 1.05,
          stagger: 0.09,
          ease: 'elastic.out(1, 0.52)',
        }
      )
      gsap.fromTo(
        copyRef.current?.children || [],
        { y: 22, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.7, stagger: 0.08, delay: 0.35, ease: 'power3.out' }
      )
    }

    if (reduced) return

    // Per-digit bungee spring physics
    const restRot = [-6, 4, -5]
    const bodies = els.map((el, i) => ({
      el,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      r: restRot[i],
      vr: 0,
      restR: restRot[i],
      cx: 0,
      cy: 0,
    }))

    const measure = () => {
      for (const b of bodies) {
        const prev = b.el.style.transform
        b.el.style.transform = 'none'
        const rect = b.el.getBoundingClientRect()
        b.cx = rect.left + rect.width / 2
        b.cy = rect.top + rect.height / 2
        b.el.style.transform = prev
      }
    }

    const measureTimer = setTimeout(measure, 200)
    const ro = new ResizeObserver(measure)
    ro.observe(stage)

    const ptr = { x: -1e5, y: -1e5, lx: -1e5, ly: -1e5 }
    const onMove = (e) => {
      ptr.x = e.clientX
      ptr.y = e.clientY
    }
    const onLeave = () => {
      ptr.x = ptr.y = -1e5
    }

    // Fling a digit on click!
    const flingHandlers = bodies.map((b) => () => {
      const angle = Math.random() * Math.PI * 2
      const speed = 26 + Math.random() * 18
      b.vx += Math.cos(angle) * speed
      b.vy += Math.sin(angle) * speed - 10
      b.vr += (Math.random() > 0.5 ? 1 : -1) * (24 + Math.random() * 18)
      nextQuip()
    })
    bodies.forEach((b, i) => b.el.addEventListener('pointerdown', flingHandlers[i]))

    let readyForPhysics = false
    const physicsTimer = setTimeout(() => {
      measure()
      readyForPhysics = true
    }, 850)

    let filterOn = false
    const tick = () => {
      if (!readyForPhysics) return

      const pvx = ptr.lx < -1e4 || ptr.x < -1e4 ? 0 : ptr.x - ptr.lx
      const pvy = ptr.ly < -1e4 || ptr.y < -1e4 ? 0 : ptr.y - ptr.ly
      ptr.lx = ptr.x
      ptr.ly = ptr.y

      let maxEnergy = 0
      const repelRadius = Math.min(window.innerWidth * 0.24, 210)

      for (const b of bodies) {
        // Repulsion + swipe impulse from cursor
        const curX = b.cx + b.x
        const curY = b.cy + b.y
        const dx = curX - ptr.x
        const dy = curY - ptr.y
        const dist = Math.hypot(dx, dy)
        if (dist < repelRadius && dist > 1) {
          const strength = (1 - dist / repelRadius) ** 2
          const nx = dx / dist
          const ny = dy / dist
          b.vx += nx * strength * 1.1 + pvx * strength * 0.07
          b.vy += ny * strength * 1.1 + pvy * strength * 0.07
          b.vr += (nx * pvy - ny * pvx) * strength * 0.02 + (nx > 0 ? 1 : -1) * strength * 0.32
        }

        // Bungee spring back to resting position
        b.vx += -b.x * 0.04
        b.vy += -b.y * 0.04
        b.vr += (b.restR - b.r) * 0.045

        // Damping
        b.vx *= 0.85
        b.vy *= 0.85
        b.vr *= 0.86

        b.x += b.vx
        b.y += b.vy
        b.r += b.vr

        // Keep digits tethered inside viewport bounds
        const maxX = Math.min(window.innerWidth * 0.34, 320)
        const maxY = Math.min(window.innerHeight * 0.26, 220)
        if (b.x > maxX) { b.x = maxX; b.vx *= -0.6 }
        if (b.x < -maxX) { b.x = -maxX; b.vx *= -0.6 }
        if (b.y > maxY) { b.y = maxY; b.vy *= -0.6 }
        if (b.y < -maxY) { b.y = -maxY; b.vy *= -0.6 }

        const speed = Math.hypot(b.vx, b.vy) + Math.abs(b.vr) * 0.25
        maxEnergy = Math.max(maxEnergy, speed)

        b.el.style.transform = `translate3d(${b.x.toFixed(1)}px, ${b.y.toFixed(1)}px, 0) rotate(${b.r.toFixed(2)}deg)`
      }

      // A hard bump with the cursor also gets a new joke
      if (maxEnergy > 14) nextQuip()

      // Dynamic ink-bleed surge when digits fly fast or collide!
      const surge = Math.min(maxEnergy / 28, 1)
      const shouldFilter = surge > 0.06
      if (shouldFilter !== filterOn) {
        filterOn = shouldFilter
        stage.style.filter = shouldFilter ? 'url(#notfound-ink)' : 'none'
      }
      if (shouldFilter) {
        blurRef.current?.setAttribute('stdDeviation', (surge * 7.5).toFixed(2))
        const slope = 1 + 15 * surge
        const intercept = -(slope - 1) * 0.38
        matrixRef.current?.setAttribute(
          'values',
          `0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 ${slope.toFixed(2)} ${intercept.toFixed(2)}`
        )
      }
    }

    gsap.ticker.add(tick)
    window.addEventListener('pointermove', onMove, { passive: true })
    document.documentElement.addEventListener('pointerleave', onLeave)

    return () => {
      clearTimeout(measureTimer)
      clearTimeout(physicsTimer)
      ro.disconnect()
      gsap.ticker.remove(tick)
      window.removeEventListener('pointermove', onMove)
      document.documentElement.removeEventListener('pointerleave', onLeave)
      bodies.forEach((b, i) => b.el.removeEventListener('pointerdown', flingHandlers[i]))
      stage.style.filter = 'none'
    }
  }, [])

  // Portal ink-circle transition back to Home (persists across route change in App)
  const goHome = (e) => {
    e.preventDefault()
    if (leavingRef.current) return
    leavingRef.current = true

    const r = e.currentTarget.getBoundingClientRect()
    const origin = { x: r.left + r.width / 2, y: r.top + r.height / 2 }

    go('/', origin)
  }

  return (
    <section ref={rootRef} className="notfound" aria-labelledby="notfound-title">
      <GrainTrail rgb={[12, 12, 11]} alpha={0.55} avoidInteractive />

      <div className="notfound__inner">
        <p className="notfound__code">
          <code className="notfound__path">
            <DecryptedText
              key={pathname}
              text={pathname}
              animateOn="view"
              sequential
              speed={30}
              maxIterations={8}
            />
          </code>
        </p>

        <div className="notfound__stage">
          <div ref={stageRef} className="notfound__digits" aria-hidden="true">
            {DIGITS.map((d, i) => (
              <button
                key={i}
                ref={(el) => (digitRefs.current[i] = el)}
                type="button"
                className="notfound__digit"
                tabIndex={-1}
                title="Poke me"
              >
                {d}
              </button>
            ))}
          </div>
        </div>

        <div ref={copyRef} className="notfound__copy">
          <h1 id="notfound-title" className="notfound__title" aria-label={QUIPS[quipIdx]}>
            <DecryptedText
              key={quipIdx}
              text={QUIPS[quipIdx]}
              animateOn="view"
              sequential
              speed={20}
              maxIterations={5}
            />
          </h1>
          <p className="notfound__sub">
            Throw the numbers around, or try my{' '}
            <TextLink as={Link} variant="inline" to="/#work">
              work
            </TextLink>{' '}
            or the{' '}
            <TextLink as={Link} variant="inline" to="/about">
              about page
            </TextLink>
            .
          </p>

          <div className="notfound__actions">
            <Button as="a" size="lg" href="/" onClick={goHome}>
              Take me home
            </Button>
          </div>
        </div>
      </div>

      {/* Dynamic ink-bleed SVG filter triggered when digits fly fast */}
      <svg className="notfound__defs" aria-hidden="true" focusable="false">
        <filter
          id="notfound-ink"
          x="-30%"
          y="-30%"
          width="160%"
          height="160%"
          colorInterpolationFilters="sRGB"
        >
          <feGaussianBlur ref={blurRef} in="SourceAlpha" stdDeviation="0" result="blur" />
          <feColorMatrix
            ref={matrixRef}
            in="blur"
            type="matrix"
            values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0"
            result="goo"
          />
          <feFlood style={{ floodColor: 'var(--ink)' }} result="ink" />
          <feComposite in="ink" in2="goo" operator="in" />
        </filter>
      </svg>
    </section>
  )
}
