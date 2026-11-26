import { useEffect, useRef } from 'react'
import { gsap, lenis, prefersReducedMotion } from '../lib/smoothScroll.js'

/**
 * Global Oakley-inspired directional scroll-velocity blur.
 * Drives vertical SVG feGaussianBlur filters (#oakley-scroll-blur for media frames,
 * #oakley-scroll-text-blur at softer strength for display type) and --scroll-skew
 * from Lenis velocity on every GSAP tick. Inactive at rest for zero GPU cost.
 */
export default function MotionBlurDefs() {
  const mediaBlurRef = useRef(null)
  const textBlurRef = useRef(null)

  useEffect(() => {
    if (prefersReducedMotion()) return

    const root = document.documentElement
    let currentBlur = 0
    let currentSkew = 0
    let wasActive = false

    const tick = () => {
      const mediaNode = mediaBlurRef.current
      const textNode = textBlurRef.current
      if (!mediaNode || !textNode) return

      const rawVel = lenis?.velocity ?? 0
      const absVel = Math.abs(rawVel)
      const threshold = 14
      const excess = Math.max(0, absVel - threshold)
      const norm = Math.min(1, excess / 40)
      const targetBlur = excess > 0 ? Math.pow(norm, 1.35) * 24 : 0
      const targetSkew =
        excess > 0
          ? Math.sign(rawVel) * Math.min(2.2, Math.pow(norm, 1.2) * 2.2)
          : 0

      currentBlur += (targetBlur - currentBlur) * 0.24
      currentSkew += (targetSkew - currentSkew) * 0.24

      const active = currentBlur > 0.08 || targetBlur > 0
      if (active) {
        mediaNode.setAttribute('stdDeviation', `0 ${currentBlur.toFixed(2)}`)
        textNode.setAttribute('stdDeviation', `0 ${(currentBlur * 0.48).toFixed(2)}`)
        root.style.setProperty('--scroll-skew', `${currentSkew.toFixed(3)}deg`)
        if (!wasActive) {
          root.classList.add('is-streaking')
          wasActive = true
        }
      } else if (wasActive) {
        currentBlur = 0
        currentSkew = 0
        mediaNode.setAttribute('stdDeviation', '0 0')
        textNode.setAttribute('stdDeviation', '0 0')
        root.style.setProperty('--scroll-skew', '0deg')
        root.classList.remove('is-streaking')
        wasActive = false
      }
    }

    gsap.ticker.add(tick)
    return () => {
      gsap.ticker.remove(tick)
      root.classList.remove('is-streaking')
      root.style.removeProperty('--scroll-skew')
    }
  }, [])

  return (
    <svg
      width="0"
      height="0"
      aria-hidden="true"
      focusable="false"
      style={{
        position: 'fixed',
        width: 0,
        height: 0,
        overflow: 'hidden',
        pointerEvents: 'none',
      }}
    >
      <defs>
        <filter
          id="oakley-scroll-blur"
          x="-5%"
          y="-25%"
          width="110%"
          height="150%"
          colorInterpolationFilters="sRGB"
        >
          <feGaussianBlur
            ref={mediaBlurRef}
            in="SourceGraphic"
            stdDeviation="0 0"
            edgeMode="duplicate"
          />
        </filter>
        <filter
          id="oakley-scroll-text-blur"
          x="-5%"
          y="-30%"
          width="110%"
          height="160%"
          colorInterpolationFilters="sRGB"
        >
          <feGaussianBlur
            ref={textBlurRef}
            in="SourceGraphic"
            stdDeviation="0 0"
          />
        </filter>
      </defs>
    </svg>
  )
}
