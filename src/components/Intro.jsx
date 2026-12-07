import { useLayoutEffect, useRef } from 'react'
import { gsap } from 'gsap'
import './Intro.css'

const SEEN_KEY = 'joelz:intro-seen'

/** Once per tab session, never with reduced motion (same rule as the inline script in index.html). */
export function shouldPlayIntro() {
  try {
    if (sessionStorage.getItem(SEEN_KEY)) return false
  } catch {
    /* storage blocked: still play */
  }
  return !window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

/**
 * Opening scene: JOELZ arched over a rising cream circle on navy.
 * The circle then spreads over the whole screen while the letters
 * straighten, shrink and land in the header logo (top-left).
 *
 * The letters ARE the header logo spans (.logo__char): we offset them
 * onto the arc first, then tween every transform back to zero.
 */
export default function Intro({ onDone }) {
  const rootRef = useRef(null)
  const circleRef = useRef(null)
  const glowRef = useRef(null)

  useLayoutEffect(() => {
    const chars = [...document.querySelectorAll('.logo__char')]
    const navLinks = [...document.querySelectorAll('.nav__link, .contact-btn')]
    const root = rootRef.current
    const circle = circleRef.current
    let tl
    let cancelled = false
    let skipped = false
    let isReady = false

    const windowLoaded =
      document.readyState === 'complete'
        ? Promise.resolve()
        : new Promise((resolve) => window.addEventListener('load', resolve, { once: true }))

    // Wait for page load + display/body fonts before lifting the curtain (capped at 3s)
    const siteReady = Promise.race([
      Promise.all([
        windowLoaded,
        document.fonts?.ready ?? Promise.resolve(),
        document.fonts?.load('700 100px "Poppins"').catch(() => {}),
      ]),
      new Promise((resolve) => setTimeout(resolve, 3000)),
    ])
    siteReady.then(() => {
      isReady = true
    })

    const finish = () => {
      try {
        sessionStorage.setItem(SEEN_KEY, '1')
      } catch {
        /* ignore */
      }
      document.documentElement.classList.remove('intro-pending')
      onDone?.()
    }

    // hide the logo until it has been placed on the arc
    gsap.set(chars, { autoAlpha: 0 })
    gsap.set(navLinks, { autoAlpha: 0 })

    // wait for the statement font so letter sizes are measured correctly
    const fontReady = Promise.race([
      document.fonts.load('400 100px "Chewy"'),
      new Promise((r) => setTimeout(r, 1500)),
    ])

    fontReady.then(() => {
      if (cancelled) return

      const css = getComputedStyle(document.documentElement)
      const cream = css.getPropertyValue('--cream').trim()
      const ink = css.getPropertyValue('--ink').trim()

      const w = window.innerWidth
      const h = window.innerHeight
      const portrait = w < h

      // Circle: centred, sitting just below the bottom edge (like the reference)
      const R = portrait ? Math.min(w * 0.4, h * 0.3) : Math.min(w * 0.37, h * 0.62)
      const cx = w / 2
      const cy = portrait ? h * 0.64 : h + R * 0.12
      gsap.set(circle, { width: R * 2, height: R * 2, left: cx - R, top: cy - R })
      // scale needed to cover the farthest (top) corner
      const cover = (Math.hypot(Math.max(cx, w - cx), cy) / R) * 1.04

      // Arc for the letters
      const maxSpread = ((portrait ? 50 : 66) * Math.PI) / 180 // max radians, centre → outer letter
      const finalSize = parseFloat(getComputedStyle(chars[0]).fontSize)

      // measure the resting (header) positions before moving anything
      const rects = chars.map((el) => el.getBoundingClientRect())

      // Letters hug the circle: their bottoms sit just above its edge, and they
      // are spaced along that inner edge (where they crowd) by their real widths.
      const gap = finalSize * 0.12
      const layout = (s) => {
        const glyphH = finalSize * s * 0.8 // visible letter height
        const arcR = R * 1.09 + glyphH / 2 // radius through the letter centres
        const inner = arcR - glyphH / 2 // radius along the letter bottoms
        const total = rects.reduce((sum, r) => sum + r.width * s, 0) + gap * s * (rects.length - 1)
        return { arcR, inner, total: total / inner }
      }
      let scale = (R * (portrait ? 0.68 : 0.78)) / finalSize
      for (let i = 0; i < 30 && layout(scale).total > 2 * maxSpread; i++) scale *= 0.96
      const { arcR, inner, total } = layout(scale)

      let cursor = -total / 2
      const angles = rects.map((r) => {
        const wA = (r.width * scale) / inner
        const mid = cursor + wA / 2
        cursor += wA + (gap * scale) / inner
        return mid
      })

      chars.forEach((el, i) => {
        const a = angles[i]
        const deg = (a * 180) / Math.PI
        const tx = cx + arcR * Math.sin(a)
        const ty = cy - arcR * Math.cos(a)
        const r = rects[i]
        gsap.set(el, {
          x: tx - (r.left + r.width / 2),
          y: ty - (r.top + r.height / 2),
          rotation: deg * 0.55,
          scale,
          color: cream,
          transformOrigin: '50% 50%',
        })
      })

      tl = gsap.timeline({
        onComplete: () => {
          gsap.set(chars, { clearProps: 'transform,color,opacity,visibility' })
          gsap.set(navLinks, { clearProps: 'transform,opacity,visibility' })
          finish()
        },
      })

      // dev only: scrub with window.__introTl.pause().seek(1)
      if (import.meta.env.DEV) window.__introTl = tl

      // 1. Arrive: circle rises, letters pop in one by one
      tl.fromTo(circle, { y: R * 0.7 }, { y: 0, duration: 1.05, ease: 'expo.out' }, 0)
        .fromTo(
          chars,
          { autoAlpha: 0, scale: scale * 0.6 },
          { autoAlpha: 1, scale, duration: 0.75, stagger: 0.075, ease: 'back.out(1.8)' },
          0.15
        )

      // Hold ~0.5s as a loading beat; if fonts or page assets are still loading,
      // wait smoothly here until siteReady resolves before spreading open.
      tl.call(
        () => {
          if (!isReady && !skipped) {
            tl.pause()
            siteReady.then(() => {
              if (!cancelled && !skipped) tl.play()
            })
          }
        },
        null,
        1.6
      )

      // 2. Spread: circle floods the screen, glow melts into flat cream
      tl.to(circle, { scale: cover, duration: 1.35, ease: 'expo.inOut' }, 1.6)
        .to(glowRef.current, { opacity: 0, duration: 0.9, ease: 'power2.inOut' }, 1.7)

      // 3. Settle: letters straighten, shrink and fly to the top-left logo
      tl.to(
        chars,
        { x: 0, y: 0, rotation: 0, scale: 1, duration: 1.25, ease: 'expo.inOut', stagger: 0.035 },
        1.75
        // turn black as the spreading cream reaches them
      ).to(chars, { color: ink, duration: 0.4, ease: 'power2.in' }, 1.85)
        // navigation and the Contact button slide in as the logo settles
        .fromTo(
          navLinks,
          { autoAlpha: 0, y: -8 },
          { autoAlpha: 1, y: 0, duration: 0.6, ease: 'power3.out', stagger: 0.06 },
          2.75
        )

      // 4. Hand over: the screen is fully cream now, so the overlay can just go.
      // Switch the page itself from black to cream in the same frame so nothing flashes.
      const revealPage = () => document.documentElement.classList.remove('intro-pending')
      tl.call(revealPage, null, 3.05)
      tl.set(root, { autoAlpha: 0 }, 3.05)
      tl.to({}, { duration: 0 }, 3.35) // let the nav finish before onComplete
    })

    // click or any key skips to the end state
    const skip = () => {
      skipped = true
      tl?.progress(1)
    }
    root.addEventListener('pointerdown', skip)
    window.addEventListener('keydown', skip)

    return () => {
      cancelled = true
      root.removeEventListener('pointerdown', skip)
      window.removeEventListener('keydown', skip)
      tl?.kill()
      gsap.set(chars, { clearProps: 'transform,color,opacity,visibility' })
      gsap.set(navLinks, { clearProps: 'transform,opacity,visibility' })
    }
  }, [onDone])

  return (
    <div ref={rootRef} className="intro" aria-hidden="true">
      <div ref={circleRef} className="intro__circle">
        <div ref={glowRef} className="intro__glow" />
      </div>
    </div>
  )
}
