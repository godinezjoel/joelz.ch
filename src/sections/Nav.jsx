import { useEffect, useRef, useState } from 'react'
import { gsap, ScrollTrigger, prefersReducedMotion, lenis } from '../lib/smoothScroll.js'
import { site } from '../content.js'
import './Nav.css'

const LINKS = [
  { id: 'work', label: 'Work' },
  { id: 'about', label: 'About' },
  { id: 'contact', label: 'Contact' },
]

export default function Nav() {
  const navRef = useRef(null)
  const [hidden, setHidden] = useState(false)
  const [dark, setDark] = useState(false)

  useEffect(() => {
    const reduced = prefersReducedMotion()
    const triggers = []

    // Hide on scroll down, show on scroll up (skipped for reduced motion)
    if (!reduced) {
      triggers.push(
        ScrollTrigger.create({
          start: 0,
          end: 'max',
          onUpdate: (self) => {
            const nav = navRef.current
            if (nav && nav.contains(document.activeElement)) return setHidden(false)
            setHidden(self.direction === 1 && self.scroll() > window.innerHeight * 0.5)
          },
        })
      )
    }

    // Light text while over the dark contact section
    const contact = document.getElementById('contact')
    if (contact) {
      triggers.push(
        ScrollTrigger.create({
          trigger: contact,
          start: 'top top+=32',
          end: 'bottom top+=32',
          onToggle: (self) => setDark(self.isActive),
        })
      )
    }

    // Entry fade
    let tween
    if (!reduced) {
      tween = gsap.from(navRef.current.querySelectorAll('[data-nav-item]'), {
        y: -12,
        autoAlpha: 0,
        duration: 1,
        stagger: 0.06,
        ease: 'expo.out',
        delay: 0.9,
      })
    }

    return () => {
      triggers.forEach((t) => t.kill())
      tween?.kill()
    }
  }, [])

  // Smooth anchor jumps through Lenis when it's running
  const go = (e, id) => {
    const target = document.getElementById(id)
    if (!target) return
    e.preventDefault()
    if (lenis) lenis.scrollTo(target, { duration: 1.6 })
    else target.scrollIntoView()
    history.replaceState(null, '', `#${id}`)
    target.setAttribute('tabindex', '-1')
    target.focus({ preventScroll: true })
  }

  return (
    <header
      ref={navRef}
      className={`nav${hidden ? ' is-hidden' : ''}${dark ? ' is-dark' : ''}`}
    >
      {/* Logo slot — swap the inner span for Joel's SVG logo */}
      <a
        href="#top"
        className="nav__logo"
        aria-label={`${site.name} — back to top`}
        onClick={(e) => go(e, 'top')}
        data-nav-item
      >
        <span className="nav__wordmark" aria-hidden="true">JG</span>
        <span className="nav__logo-sub mono" aria-hidden="true">{site.name}</span>
      </a>

      <nav className="nav__links" aria-label="Primary">
        <ul>
          {LINKS.map((l, i) => (
            <li key={l.id} data-nav-item>
              <a href={`#${l.id}`} className="nav__link mono" onClick={(e) => go(e, l.id)}>
                <span className="nav__idx" aria-hidden="true">0{i + 1}</span>
                {l.label}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <p className="nav__status mono" data-nav-item>
        <span className="nav__dot" aria-hidden="true" />
        <span className="nav__status-text">{site.status}</span>
      </p>
    </header>
  )
}
