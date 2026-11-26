import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { gsap, ScrollTrigger, prefersReducedMotion, lenis } from '../lib/smoothScroll.js'
import { site } from '../content.js'
import './Nav.css'

const LINKS = [
  { to: '/#work', id: 'work', label: 'Work' },
  { to: '/about', id: null, label: 'About me' },
]

export default function Nav() {
  const navRef = useRef(null)
  const [hidden, setHidden] = useState(false)
  const [dark, setDark] = useState(false)
  const { pathname } = useLocation()

  useEffect(() => {
    const reduced = prefersReducedMotion()
    const triggers = []
    setHidden(false)
    setDark(false)

    // Hide on scroll down only on the long Home descent (keep visible on /about)
    if (!reduced && pathname === '/') {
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

    // Light text while over the dark contact section on Home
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

    return () => {
      triggers.forEach((t) => t.kill())
    }
  }, [pathname])

  useEffect(() => {
    if (prefersReducedMotion() || !navRef.current) return
    const ctx = gsap.context(() => {
      gsap.from('[data-nav-item]', {
        y: -10,
        opacity: 0,
        duration: 0.75,
        stagger: 0.05,
        ease: 'expo.out',
        delay: 0.2,
        clearProps: 'transform,opacity',
      })
    }, navRef)
    return () => ctx.revert()
  }, [])

  const scrollToSection = (id) => {
    const target = document.getElementById(id)
    if (!target) return
    lenis?.resize()
    if (lenis) lenis.scrollTo(target, { duration: 1.4 })
    else target.scrollIntoView({ behavior: 'smooth' })
    target.setAttribute('tabindex', '-1')
    target.focus({ preventScroll: true })
  }

  const handleLinkClick = (e, item) => {
    if (!item.id) return // let <Link to="/about"> navigate normally

    if (pathname === '/') {
      e.preventDefault()
      scrollToSection(item.id)
      window.history.replaceState(null, '', `#${item.id}`)
    }
  }

  const handleLogoClick = (e) => {
    if (pathname !== '/') return
    e.preventDefault()
    lenis?.resize()
    if (lenis) lenis.scrollTo(0, { duration: 1.2 })
    else window.scrollTo({ top: 0, behavior: 'smooth' })
    if (window.location.hash) {
      window.history.replaceState(null, '', '/')
    }
  }

  return (
    <header
      ref={navRef}
      className={`nav${hidden ? ' is-hidden' : ''}${dark ? ' is-dark' : ''}`}
    >
      <Link
        to="/"
        className="nav__logo"
        aria-label={`${site.name} — back to top`}
        onClick={handleLogoClick}
        data-nav-item
      >
        <img
          src="/logo.svg"
          alt=""
          width="28"
          height="28"
          className="nav__logo-img"
          aria-hidden="true"
        />
        <span className="nav__logo-sub mono" aria-hidden="true">{site.name}</span>
      </Link>

      <nav className="nav__links" aria-label="Primary">
        <ul>
          {LINKS.map((l, i) => (
            <li key={l.label} data-nav-item>
              <Link
                to={l.to}
                className="nav__link mono"
                aria-current={!l.id && pathname === l.to ? 'page' : undefined}
                onClick={(e) => handleLinkClick(e, l)}
              >
                <span className="nav__idx" aria-hidden="true">0{i + 1}</span>
                {l.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <span className="nav__spacer" aria-hidden="true" />
    </header>
  )
}
