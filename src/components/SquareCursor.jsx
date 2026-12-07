import { useEffect, useRef } from 'react'
import './SquareCursor.css'

// Things that should make the square grow when hovered.
const INTERACTIVE = 'a, button, [role="button"], label, select, summary, [data-cursor="hover"]'
// Text fields keep the native I-beam so the caret stays usable.
const TEXT_FIELD = 'input:not([type="button"]):not([type="submit"]):not([type="checkbox"]):not([type="radio"]), textarea, [contenteditable="true"]'

/**
 * A small square that replaces the mouse pointer site-wide. It blends with
 * `difference`, so it reads black on Linen and white on ink without any
 * per-section logic. Only mounts for fine pointers (mice, trackpads).
 */
export default function SquareCursor() {
  const ref = useRef(null)

  useEffect(() => {
    const fine = matchMedia('(hover: hover) and (pointer: fine)')
    if (!fine.matches) return

    const el = ref.current
    const root = document.documentElement
    root.classList.add('has-square-cursor')

    let x = -100
    let y = -100
    let frame = 0
    const render = () => {
      frame = 0
      el.style.transform = `translate3d(${x}px, ${y}px, 0)`
    }

    const onMove = (e) => {
      x = e.clientX
      y = e.clientY
      if (!frame) frame = requestAnimationFrame(render)
      el.classList.add('is-visible')

      const t = e.target
      el.classList.toggle('is-hover', !!t.closest?.(INTERACTIVE))
      el.classList.toggle('is-text', !!t.closest?.(TEXT_FIELD))
    }
    const onDown = () => el.classList.add('is-down')
    const onUp = () => el.classList.remove('is-down')
    const onLeave = () => el.classList.remove('is-visible')

    window.addEventListener('pointermove', onMove, { passive: true })
    window.addEventListener('pointerdown', onDown)
    window.addEventListener('pointerup', onUp)
    document.addEventListener('pointerleave', onLeave)
    window.addEventListener('blur', onLeave)

    return () => {
      cancelAnimationFrame(frame)
      root.classList.remove('has-square-cursor')
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerdown', onDown)
      window.removeEventListener('pointerup', onUp)
      document.removeEventListener('pointerleave', onLeave)
      window.removeEventListener('blur', onLeave)
    }
  }, [])

  return (
    <div ref={ref} className="square-cursor" aria-hidden="true">
      <span className="square-cursor__box" />
    </div>
  )
}
