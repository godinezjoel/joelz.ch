import Lenis from 'lenis'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

let lenis = null

/** Heavy, weighted exp-out curve for programmatic glides */
export const scrollEase = (t) => (t === 1 ? 1 : 1 - Math.pow(2, -10 * t))

export const getLenis = () => lenis

/**
 * One smooth-scroll engine for the whole app (Lenis synced with GSAP's
 * ScrollTrigger). Uses low-lerp inertia (`lerp: 0.068`, `wheelMultiplier: 0.72`)
 * for a weighted, luxury glide. Skipped for reduced motion.
 */
export function initSmoothScroll() {
  if (lenis || typeof window === 'undefined') return
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

  lenis = new Lenis({
    lerp: 0.068,
    smoothWheel: true,
    wheelMultiplier: 0.72,
    touchMultiplier: 1.15,
  })
  lenis.on('scroll', ScrollTrigger.update)
  gsap.ticker.add((time) => lenis?.raf(time * 1000))
  gsap.ticker.lagSmoothing(0)
}

/** Jump (or glide) to a scroll position, whichever engine is active. */
export function scrollToY(y, { immediate = false, duration = 1.45 } = {}) {
  if (lenis) {
    lenis.scrollTo(y, { immediate, duration, easing: scrollEase, force: true })
  } else {
    window.scrollTo({ top: y, behavior: immediate ? 'auto' : 'smooth' })
  }
}

/** Freeze / release scrolling (drawers, modals). */
export function lockScroll(locked) {
  if (!lenis) return
  if (locked) lenis.stop()
  else lenis.start()
}
