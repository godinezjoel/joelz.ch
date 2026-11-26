import { useEffect, useRef } from 'react'
import { prefersReducedMotion } from '../lib/smoothScroll.js'
import './CustomCursor.css'

const TARGET_SELECTOR = [
  'button:not(.poster):not(.zportrait):not(.cdrawer__copy):not(.exp-item__header)',
  '.btn',
  '.nav__link',
].join(', ')

const MAX_PULL = 3.5

/**
 * Custom yellow dot cursor (1:1 with pointer, zero lag/fade).
 * Hides the native OS cursor on desktop fine-pointer devices and pairs with
 * subtle sticky magnetic pull + yellow fills on hovered buttons/links.
 */
export default function CustomCursor() {
  const cursorRef = useRef(null)

  useEffect(() => {
    if (typeof window === 'undefined') return
    if (prefersReducedMotion()) return
    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)')
    if (!finePointer.matches) return

    const el = cursorRef.current
    if (!el) return

    document.documentElement.classList.add('has-custom-cursor')

    let activeTarget = null
    let prevPullX = 0
    let prevPullY = 0

    const releaseTarget = () => {
      if (!activeTarget) return
      activeTarget.classList.remove('is-cursor-active')
      activeTarget.style.transform = ''
      activeTarget = null
      prevPullX = 0
      prevPullY = 0
      el.classList.remove('is-over-button')
    }

    const updateTargetPull = (x, y) => {
      if (!activeTarget) return
      const rect = activeTarget.getBoundingClientRect()
      const cx = rect.left + rect.width / 2 - prevPullX
      const cy = rect.top + rect.height / 2 - prevPullY
      const pullX = Math.max(-MAX_PULL, Math.min(MAX_PULL, (x - cx) * 0.08))
      const pullY = Math.max(-MAX_PULL, Math.min(MAX_PULL, (y - cy) * 0.08))
      activeTarget.style.transform = `translate3d(${pullX.toFixed(2)}px, ${pullY.toFixed(2)}px, 0)`
      prevPullX = pullX
      prevPullY = pullY
    }

    const onPointerMove = (e) => {
      const x = e.clientX
      const y = e.clientY

      // Exact 1:1 cursor position — no easing or lag
      el.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%)`
      el.classList.add('is-visible')

      const target = e.target instanceof Element ? e.target.closest(TARGET_SELECTOR) : null

      if (target !== activeTarget) {
        releaseTarget()
        if (target) {
          activeTarget = target
          activeTarget.classList.add('is-cursor-active')
          el.classList.add('is-over-button')
        }
      }

      if (activeTarget && !document.contains(activeTarget)) {
        releaseTarget()
      } else {
        updateTargetPull(x, y)
      }
    }

    const onPointerLeave = () => {
      el.classList.remove('is-visible')
      releaseTarget()
    }

    const onPointerDown = () => el.classList.add('is-pressed')
    const onPointerUp = () => el.classList.remove('is-pressed')

    document.addEventListener('pointermove', onPointerMove, { passive: true })
    document.addEventListener('mouseleave', onPointerLeave)
    window.addEventListener('pointerdown', onPointerDown, { passive: true })
    window.addEventListener('pointerup', onPointerUp, { passive: true })

    return () => {
      document.documentElement.classList.remove('has-custom-cursor')
      document.removeEventListener('pointermove', onPointerMove)
      document.removeEventListener('mouseleave', onPointerLeave)
      window.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('pointerup', onPointerUp)
      releaseTarget()
    }
  }, [])

  return <div ref={cursorRef} className="ccursor" aria-hidden="true" />
}
