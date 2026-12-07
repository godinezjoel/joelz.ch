import { useEffect, useRef } from 'react'
import { gsap } from 'gsap'
import LocalTime from './LocalTime.jsx'
import GrainTrail from './GrainTrail.jsx'
import './Hero.css'

/** The titles the hero cycles through: tightly stacked lowercase lines. */
const STATES = [
  ['joel', 'godinez'],
  ['full stack', 'developer'],
]

const HOLD = 4.6 // seconds each title rests crisp before morphing

/** Small top line: what I do, right under the Contact button. */
const DOING = ['Development', 'Apps', 'Design']

/**
 * Single-stage hero title driven by one GSAP ticker and one unified SVG
 * ink-bleed filter (#hero-ink). At rest the filter is disabled for native
 * subpixel sharpness; on hover or during transitions it ramps smoothly from
 * identity (slope=1, blur=0) into swollen metaball ink with fine paper grain.
 */
export default function Hero({ ready }) {
  const titleRef = useRef(null)
  const stageRef = useRef(null)
  const blurRef = useRef(null)
  const grainCompRef = useRef(null)
  const matrixRef = useRef(null)
  const triggerMorphRef = useRef(null)

  useEffect(() => {
    const title = titleRef.current
    const stage = stageRef.current
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches
    const q = (sel) => [...stage.querySelectorAll(sel)]

    // ---- model -------------------------------------------------------------
    const states = STATES.map((_, s) => {
      const layerEl = stage.querySelector(`.hero__layer[data-state="${s}"]`)
      const charEls = q(`.hero__layer[data-state="${s}"] .hero__char`)
      const letters = charEls.map((el) => ({
        el,
        cx: 0,
        cy: 0,
        ox: 0, // vector from lockup centre -> letter (for inward morph pull)
        oy: 0,
        hover: 0,
        dx: 0,
        dy: 0,
        isSpace: el.dataset.space === '1',
      }))
      return { el: layerEl, o: 0, scale: 1, letters }
    })

    let activeState = 0
    let isMorphing = false
    let size = 120
    let radius = 180
    let lockupCx = 0
    let lockupCy = 0
    let lockupW = 600
    let lockupH = 260

    const measure = () => {
      const stageRect = stage.getBoundingClientRect()
      lockupCx = stageRect.left + stageRect.width / 2 + window.scrollX
      lockupCy = stageRect.top + stageRect.height / 2 + window.scrollY
      lockupW = stageRect.width
      lockupH = stageRect.height
      size = parseFloat(getComputedStyle(title).fontSize) || 120
      radius = size * 1.45

      for (const st of states) {
        // Temporarily clear transforms on measurement if needed? No — resting
        // layout boxes are stable because letters only use GPU transforms and
        // we subtract current rendered offset if mid-hover via offsetLeft/Top,
        // or simply measure when idle. Using getBoundingClientRect while reset:
        const prevTransform = st.el.style.transform
        st.el.style.transform = 'none'
        for (const c of st.letters) {
          const prevChar = c.el.style.transform
          c.el.style.transform = 'none'
          const r = c.el.getBoundingClientRect()
          c.cx = r.left + r.width / 2 + window.scrollX
          c.cy = r.top + r.height / 2 + window.scrollY
          c.ox = c.cx - lockupCx
          c.oy = c.cy - lockupCy
          c.el.style.transform = prevChar
        }
        st.el.style.transform = prevTransform
      }
    }

    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(title)
    document.fonts?.ready.then(measure)

    // ---- pointer tracking --------------------------------------------------
    const pointer = { x: -1e5, y: -1e5, active: false }
    const onMove = (e) => {
      pointer.x = e.pageX
      pointer.y = e.pageY
      pointer.active = true
    }
    const onLeave = () => {
      pointer.x = pointer.y = -1e5
      pointer.active = false
    }
    if (canHover && !reduced) {
      window.addEventListener('pointermove', onMove, { passive: true })
      document.documentElement.addEventListener('pointerleave', onLeave)
    }

    // ---- animation state ---------------------------------------------------
    // morph.bleed:  0..1 overall ink-bleed intensity during reveal/transitions
    // morph.peak:   0..1 extra blur depth right at the cross-morph midpoint
    // morph.soften: 0..1 relaxes threshold slope at midpoint for liquid crossfade
    // morph.pull:   0..1 draws letters subtly closer together so they kiss & merge
    const morph = { bleed: 0, peak: 0, soften: 0, pull: 0 }
    let hoverBleed = 0
    let filterActive = false
    let lastCssBleed = -1

    const applyFilter = (bleed, peak, soften) => {
      const roundedBleed = Math.round(bleed * 100) / 100
      if (roundedBleed !== lastCssBleed) {
        lastCssBleed = roundedBleed
        document.documentElement.style.setProperty('--hero-bleed', roundedBleed.toFixed(2))
      }

      const shouldFilter = bleed > 0.004
      if (shouldFilter !== filterActive) {
        filterActive = shouldFilter
        stage.style.filter = shouldFilter ? 'url(#hero-ink)' : 'none'
      }
      if (!shouldFilter) return

      // Blur grows smoothly from 0 -> swollen bridge -> deep morph pool
      const stdDev = size * (0.028 + 0.032 * peak) * bleed
      blurRef.current.setAttribute('stdDeviation', stdDev.toFixed(2))

      // Fine edge grain multiplied by blurred alpha -> 0 in background, solid ink core
      const grain = 0.78 * bleed * (1 - soften * 0.5)
      const k1 = grain
      const k2 = 1 - grain * 0.44
      grainCompRef.current.setAttribute('k1', k1.toFixed(3))
      grainCompRef.current.setAttribute('k2', k2.toFixed(3))

      // Metaball contrast ramp: identity (1, 0) at bleed=0 -> crisp swollen ink at bleed=1
      const targetSlope = 17.5 - 8.0 * soften
      const slope = 1 + (targetSlope - 1) * bleed
      const intercept = -(slope - 1) * 0.365
      matrixRef.current.setAttribute(
        'values',
        `0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 ${slope.toFixed(2)} ${intercept.toFixed(2)}`
      )
    }

    // ---- per-frame render --------------------------------------------------
    const tick = () => {
      // Suppress hover cleanly while a morph transition is underway
      const hoverMask = Math.max(0, 1 - morph.bleed * 1.35)

      // Smoothly sense whether pointer is over / near the title lockup
      let targetHoverBleed = 0
      if (pointer.active && hoverMask > 0.01 && !reduced) {
        const padX = lockupW * 0.52 + size * 0.45
        const padY = lockupH * 0.52 + size * 0.35
        const nx = Math.abs(pointer.x - lockupCx) / padX
        const ny = Math.abs(pointer.y - lockupCy) / padY
        const d = Math.hypot(Math.max(0, nx - 0.55), Math.max(0, ny - 0.55))
        const prox = Math.max(0, 1 - d / 0.65)
        targetHoverBleed = prox * prox * (3 - 2 * prox) * hoverMask
      }
      hoverBleed += (targetHoverBleed - hoverBleed) * (targetHoverBleed > hoverBleed ? 0.12 : 0.055)
      if (hoverBleed < 0.002) hoverBleed = 0

      // Update each state layer and its letters
      for (let s = 0; s < states.length; s++) {
        const st = states[s]
        const visible = st.o > 0.003
        st.el.style.visibility = visible ? 'visible' : 'hidden'
        st.el.style.opacity = visible ? st.o.toFixed(3) : '0'
        st.el.style.transform =
          visible && Math.abs(st.scale - 1) > 0.0005 ? `scale(${st.scale.toFixed(4)})` : ''

        if (!visible) {
          // Reset residual hover smoothly when hidden so it never leaks back in
          for (const c of st.letters) {
            c.hover = 0
            c.dx = 0
            c.dy = 0
            if (c.el.style.transform) c.el.style.transform = ''
          }
          continue
        }

        const allowLetterHover = s === activeState && hoverMask > 0.01 && !reduced
        for (const c of st.letters) {
          if (c.isSpace) continue

          let targetH = 0
          let targetDx = 0
          let targetDy = 0

          if (allowLetterHover && pointer.active) {
            const dx = pointer.x - c.cx
            const dy = pointer.y - c.cy
            const dist = Math.hypot(dx, dy)
            const t = 1 - dist / radius
            if (t > 0) {
              targetH = t * t * (3 - 2 * t) * hoverMask
              // Pull hovered letters very subtly toward pointer so neighbouring edges kiss
              const pull = targetH * size * 0.014
              const inv = dist > 1 ? 1 / dist : 0
              targetDx = dx * inv * pull
              targetDy = dy * inv * pull
            }
          }

          const rate = targetH > c.hover ? 0.09 : 0.045
          c.hover += (targetH - c.hover) * rate
          c.dx += (targetDx - c.dx) * rate
          c.dy += (targetDy - c.dy) * rate
          if (c.hover < 0.002) {
            c.hover = 0
            c.dx = 0
            c.dy = 0
          }

          // Combine subtle inward pull during morph with cursor pull on hover
          const morphPullX = -c.ox * morph.pull * 0.055
          const morphPullY = -c.oy * morph.pull * 0.08
          const tx = c.dx + morphPullX
          const ty = c.dy + morphPullY
          const sc = 1 + c.hover * 0.035 + morph.pull * 0.035

          if (Math.abs(tx) > 0.08 || Math.abs(ty) > 0.08 || Math.abs(sc - 1) > 0.001) {
            c.el.style.transform = `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0) scale(${sc.toFixed(4)})`
          } else if (c.el.style.transform) {
            c.el.style.transform = ''
          }
        }
      }

      const bleed = Math.max(morph.bleed, hoverBleed * 0.88)
      applyFilter(bleed, morph.peak, morph.soften)
    }

    gsap.ticker.add(tick)

    // ---- unified Ink-Bleed Morph transition --------------------------------
    let tl
    let holdCall

    const scheduleNext = () => {
      holdCall?.kill()
      if (reduced) return
      holdCall = gsap.delayedCall(HOLD, () => morphTo((activeState + 1) % STATES.length))
    }

    const morphTo = (next) => {
      if (isMorphing || next === activeState) return
      holdCall?.kill()

      if (reduced) {
        states[activeState].o = 0
        states[next].o = 1
        states[next].scale = 1
        activeState = next
        return
      }

      isMorphing = true
      const from = activeState
      const outSt = states[from]
      const inSt = states[next]

      inSt.o = 0
      inSt.scale = 0.94

      tl?.kill()
      tl = gsap.timeline({
        onComplete: () => {
          outSt.o = 0
          outSt.scale = 1
          inSt.o = 1
          inSt.scale = 1
          morph.bleed = 0
          morph.peak = 0
          morph.soften = 0
          morph.pull = 0
          activeState = next
          isMorphing = false
          scheduleNext()
        },
      })

      // 1. Swell & touch: letters pull subtly closer and bleed into connected ink
      tl.to(morph, { bleed: 1, pull: 1, duration: 0.62, ease: 'power2.inOut' }, 0)
        .to(morph, { peak: 1, soften: 1, duration: 0.45, ease: 'power2.in' }, 0.25)
        // 2. Cross-morph inside the wet ink pool (both centred in the same footprint)
        .to(outSt, { o: 0, scale: 0.95, duration: 0.46, ease: 'power2.inOut' }, 0.44)
        .to(inSt, { o: 1, scale: 1.02, duration: 0.52, ease: 'power2.out' }, 0.48)
        // 3. Absorb & sharpen back to crisp paper-print typography
        .to(morph, { peak: 0, soften: 0, duration: 0.48, ease: 'power2.out' }, 0.78)
        .to(morph, { bleed: 0, pull: 0, duration: 0.72, ease: 'expo.out' }, 0.86)
        .to(inSt, { scale: 1, duration: 0.68, ease: 'expo.out' }, 0.9)
    }

    triggerMorphRef.current = () => {
      if (!ready) return
      morphTo((activeState + 1) % STATES.length)
    }

    if (import.meta.env.DEV) {
      window.__hero = { gsap, states, morph, morphTo, pointer }
    }

    // ---- initial reveal ----------------------------------------------------
    if (ready) {
      if (reduced) {
        states[0].o = 1
        states[0].scale = 1
      } else {
        // First reveal blooms smoothly out of wet ink using the same visual language
        states[0].o = 0
        states[0].scale = 0.95
        morph.bleed = 0.92
        morph.peak = 0.7
        morph.soften = 0.75
        morph.pull = 0.65

        tl = gsap.timeline({
          onComplete: () => {
            morph.bleed = 0
            morph.peak = 0
            morph.soften = 0
            morph.pull = 0
            scheduleNext()
          },
        })
        tl.to(states[0], { o: 1, scale: 1, duration: 0.85, ease: 'expo.out' }, 0.05)
          .to(morph, { peak: 0, soften: 0, duration: 0.6, ease: 'power2.out' }, 0.2)
          .to(morph, { bleed: 0, pull: 0, duration: 0.95, ease: 'expo.out' }, 0.28)
      }
    }

    return () => {
      holdCall?.kill()
      tl?.kill()
      gsap.killTweensOf([...states, morph])
      gsap.ticker.remove(tick)
      ro.disconnect()
      window.removeEventListener('pointermove', onMove)
      document.documentElement.removeEventListener('pointerleave', onLeave)
      document.documentElement.style.removeProperty('--hero-bleed')
      stage.style.filter = 'none'
    }
  }, [ready])

  // End "Development · Apps · Design" a small gap before the first nav link
  // ("Work"). The nav width depends on the font, so measure where it starts;
  // the gap itself lives in Hero.css (--top-gap).
  const topRef = useRef(null)
  useEffect(() => {
    const top = topRef.current
    const link = document.querySelector('.nav__link')
    if (!top || !link) return
    const align = () => {
      const inset = top.getBoundingClientRect().right - link.getBoundingClientRect().left
      top.style.setProperty('--work-inset', `${Math.max(0, inset).toFixed(1)}px`)
    }
    align()
    const ro = new ResizeObserver(align)
    ro.observe(top)
    ro.observe(link.closest('.nav') ?? link)
    document.fonts?.ready.then(align)
    window.addEventListener('load', align)
    return () => {
      ro.disconnect()
      window.removeEventListener('load', align)
    }
  }, [])

  return (
    <section className={`hero${ready ? ' is-ready' : ''}`} aria-labelledby="hero-title">
      {/* dark spray trail on the cream hero (pauses over links/buttons for readability) */}
      <GrainTrail rgb={[12, 12, 11]} alpha={0.55} avoidInteractive fadeBottom={220} />

      <div ref={topRef} className="hero__top">
        <p className="hero__doing">{DOING.join(' · ')}</p>
      </div>

      <h1 id="hero-title" className="sr-only">
        Joel Godinez, full-stack developer, based in Bern, Switzerland
      </h1>

      <div
        ref={titleRef}
        className="hero__title"
        aria-hidden="true"
        onClick={() => triggerMorphRef.current?.()}
      >
        <span ref={stageRef} className="hero__stage">
          {STATES.map((lines, s) => (
            <span key={s} className="hero__layer" data-state={s}>
              {lines.map((line, l) => (
                <span key={l} className={`hero__line hero__line--${l}`}>
                  {[...line].map((ch, i) => (
                    <span
                      key={i}
                      className="hero__char"
                      data-space={ch === ' ' ? '1' : undefined}
                    >
                      {ch === ' ' ? '\u00A0' : ch}
                    </span>
                  ))}
                </span>
              ))}
            </span>
          ))}
        </span>
      </div>

      <div className="hero__meta">
        <p className="hero__place">
          Based in Bern,
          <br />
          Switzerland
        </p>
        <p className="hero__time">
          <span className="hero__time-label">Local time</span>
          <LocalTime />
        </p>
      </div>

      {/*
        Unified ink-bleed metaball filter:
        1. Blur alpha so neighbouring letters & lines overlap.
        2. Multiply blurred alpha with static fine grain (0 in background, solid core, speckled perimeter).
        3. Ramp alpha contrast smoothly from identity (1, 0) to swollen liquid bridges.
        4. Tint with brand navy.
      */}
      <svg className="hero__defs" aria-hidden="true" focusable="false">
        <filter
          id="hero-ink"
          x="-20%"
          y="-35%"
          width="140%"
          height="170%"
          colorInterpolationFilters="sRGB"
        >
          <feGaussianBlur ref={blurRef} in="SourceAlpha" stdDeviation="0" result="blur" />
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.68"
            numOctaves="2"
            seed="7"
            result="grain"
          />
          <feComposite
            ref={grainCompRef}
            in="blur"
            in2="grain"
            operator="arithmetic"
            k1="0"
            k2="1"
            k3="0"
            k4="0"
            result="grainy"
          />
          <feColorMatrix
            ref={matrixRef}
            in="grainy"
            type="matrix"
            values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0"
            result="inkMask"
          />
          <feFlood style={{ floodColor: 'var(--ink)' }} result="ink" />
          <feComposite in="ink" in2="inkMask" operator="in" />
        </filter>
      </svg>
    </section>
  )
}
