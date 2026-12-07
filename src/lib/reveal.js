import { useLayoutEffect } from 'react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { SplitText } from 'gsap/SplitText'

gsap.registerPlugin(ScrollTrigger, SplitText)

const REDUCED = '(prefers-reduced-motion: reduce)'

/* Crisp editorial reveal grammar:
   lines emerge cleanly upward out of overflow: clip masks (zero tilt, zero
   rubber-stamp bounce) and clear inline transforms on settle for razor-sharp
   native subpixel text rendering. */
export const LINE_FROM = { y: 0, yPercent: 125 }
export const LINE_TO = { yPercent: 0, ease: 'power4.out' }
export const POP_FROM = { yPercent: 105, autoAlpha: 0 }
export const POP_TO = { yPercent: 0, autoAlpha: 1, ease: 'power4.out' }

/** Split an element into masked lines (class rv-line, masks rv-line-mask). */
export function splitLines(el, vars = {}) {
  return SplitText.create(el, { type: 'lines', mask: 'lines', linesClass: 'rv-line', ...vars })
}

/**
 * One-shot entrance reveals inside `rootRef`, triggered cleanly as each block enters view.
 *
 *   data-reveal-block          group played together (defaults to the root)
 *   data-reveal="lines"        pure vertical mask-clipped line pop-up
 *   data-reveal="pop"          accent word reveal; inside "lines" it rises cleanly with its line
 *   data-reveal="fade"         small text / controls: crisp short rise + fade
 *   data-reveal="rise"         larger media/card block: calm vertical lift
 */
export function useReveal(rootRef) {
  useLayoutEffect(() => {
    const root = rootRef.current
    if (!root || window.matchMedia(REDUCED).matches) return
    let dead = false
    const fontsReady = document.fonts?.ready ?? Promise.resolve()

    const ctx = gsap.context(() => {
      const blocks = [...root.querySelectorAll('[data-reveal-block]')]
      if (!blocks.length) blocks.push(root)

      blocks.forEach((block) => {
        const splits = []
        const settleEls = []
        let entered = false
        let pendingSplits = 0
        const tl = gsap.timeline({
          paused: true,
          // hand text back unsplit and strip GPU transforms so resting type is native vector sharp
          onComplete: () => {
            if (pendingSplits > 0) return
            splits.forEach((s) => s.revert())
            if (settleEls.length) gsap.set(settleEls, { clearProps: 'transform,opacity,visibility' })
          },
        })

        const items = [block, ...block.querySelectorAll('[data-reveal]')].filter((el) => {
          if (!el.hasAttribute('data-reveal')) return false
          if (el.parentElement.closest('[data-reveal="lines"]')) return false
          const owner = el.closest('[data-reveal-block]')
          return block === root ? !owner || !root.contains(owner) : owner === block
        })
        let at = 0

        items.forEach((el) => {
          const kind = el.dataset.reveal
          const pos = at

          if (kind === 'lines') {
            pendingSplits += 1
            gsap.set(el, { autoAlpha: 0 })
            fontsReady.then(() => {
              pendingSplits -= 1
              if (dead) return
              ctx.add(() => {
                const split = splitLines(el)
                splits.push(split)
                gsap.set(el, { autoAlpha: 1 })
                const anim = gsap.timeline()
                anim.fromTo(split.lines, LINE_FROM, {
                  ...LINE_TO,
                  duration: 0.78,
                  stagger: 0.07,
                  force3D: 'auto',
                })
                tl.add(anim, pos)
                if (entered) {
                  tl.play(pos)
                } else {
                  gsap.set(split.lines, LINE_FROM)
                }
              })
            })
            at += 0.16
          } else if (kind === 'pop') {
            settleEls.push(el)
            tl.fromTo(el, POP_FROM, { ...POP_TO, duration: 0.62, force3D: 'auto' }, pos)
            at += 0.1
          } else if (kind === 'rise') {
            settleEls.push(el)
            tl.from(el, { autoAlpha: 0, y: 32, duration: 0.85, ease: 'power4.out', force3D: 'auto' }, pos)
            at += 0.12
          } else {
            settleEls.push(el)
            tl.from(el, { autoAlpha: 0, y: 14, duration: 0.65, ease: 'power3.out', force3D: 'auto' }, pos)
            at += 0.08
          }
        })

        ScrollTrigger.create({
          trigger: block,
          start: 'top 86%',
          once: true,
          onEnter: () => {
            entered = true
            tl.play()
          },
        })
      })
    }, root)

    return () => {
      dead = true
      ctx.revert()
    }
  }, [rootRef])
}
