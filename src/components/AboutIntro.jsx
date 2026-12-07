import { useEffect, useRef } from 'react'
import { PortalLink } from './PagePortal.jsx'
import { useReveal } from '../lib/reveal.js'
import TextLink from './ui/TextLink.jsx'
import './AboutIntro.css'

/**
 * The statement right under the hero: who I am in two sentences.
 * Words listed in MARKED are set in the logo's typeface (Chewy) for a bit
 * of personality. Edit the copy here.
 */
const STATEMENT =
  "I'm Joel, an apprentice developer from Bern. I build everyday apps that look and feel as good as they work."
const MARKED = new Set(['look', 'feel'])

/**
 * Words start faint and fill in to full ink one after another as the
 * statement scrolls through the viewport, so it reads like it's being
 * written while you scroll. Reduced motion shows it fully inked.
 */
export default function AboutIntro() {
  const textRef = useRef(null)
  const rootRef = useRef(null)
  useReveal(rootRef)

  useEffect(() => {
    const el = textRef.current
    if (!el) return
    const words = [...el.querySelectorAll('.about-intro__word')]
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      words.forEach((w) => w.style.setProperty('--o', '1'))
      return
    }

    let raf = 0
    let lastStep = -1
    const update = () => {
      raf = 0
      const r = el.getBoundingClientRect()
      const vh = window.innerHeight
      // 0 once the text's top is comfortably inside the viewport,
      // 1 (fully inked) as the text settles near upper-centre
      const start = vh * 0.72
      const end = vh * 0.42 - r.height * 0.5
      const p = Math.min(1, Math.max(0, (start - r.top) / (start - end)))
      const step = Math.round(p * words.length * 8) // skip redundant writes
      if (step === lastStep) return
      lastStep = step
      const pos = p * (words.length + 2)
      words.forEach((w, i) => {
        const t = Math.min(1, Math.max(0, pos - i))
        w.style.setProperty('--o', (0.14 + 0.86 * t).toFixed(3))
      })
    }
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update)
    }

    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      if (raf) cancelAnimationFrame(raf)
    }
  }, [])

  const words = STATEMENT.split(' ')
  return (
    <section ref={rootRef} className="about-intro" id="intro" aria-label="Introduction">
      <div className="about-intro__body">
        <p ref={textRef} className="about-intro__text">
          {words.map((word, i) => {
            const marked = MARKED.has(word.replace(/[^\p{L}']/gu, '').toLowerCase())
            return (
              <span
                key={i}
                className={`about-intro__word${marked ? ' about-intro__em' : ''}`}
              >
                {word}
                {i < words.length - 1 ? ' ' : ''}
              </span>
            )
          })}
        </p>

        <TextLink
          as={PortalLink}
          className="about-intro__more"
          data-reveal-block
          data-reveal="fade"
          to="/about"
        >
          More about me
        </TextLink>
      </div>
    </section>
  )
}
