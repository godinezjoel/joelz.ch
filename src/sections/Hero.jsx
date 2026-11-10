import { useLayoutEffect, useRef, useState } from 'react'
import { gsap, prefersReducedMotion, lenis } from '../lib/smoothScroll.js'
import { site } from '../content.js'
import './Hero.css'

const DISCIPLINES = ['Interfaces', 'Motion', 'Landing pages']

export default function Hero() {
  const rootRef = useRef(null)
  const nameRef = useRef(null)
  const [imgFailed, setImgFailed] = useState(false)

  const lines = site.name.toUpperCase().split(' ')

  // Fit the name so the longest line spans the full grid width
  useLayoutEffect(() => {
    const h1 = nameRef.current
    if (!h1) return
    const fit = () => {
      const rows = h1.querySelectorAll('.hero__line-inner')
      h1.style.setProperty('--name-size', '100px')
      const widest = Math.max(...[...rows].map((r) => r.scrollWidth))
      const target = h1.clientWidth
      if (widest > 0 && target > 0) {
        h1.style.setProperty('--name-size', `${(target / widest) * 100 * 0.995}px`)
      }
    }
    fit()
    document.fonts?.ready.then(fit)
    let lastW = 0
    const ro = new ResizeObserver(() => {
      // only refit on width changes (height changes are caused by fit itself)
      if (h1.clientWidth === lastW) return
      lastW = h1.clientWidth
      fit()
    })
    ro.observe(h1)
    return () => ro.disconnect()
  }, [])

  // Intro + parallax
  useLayoutEffect(() => {
    if (prefersReducedMotion()) return
    const ctx = gsap.context(() => {
      const q = gsap.utils.selector(rootRef)
      const tl = gsap.timeline({ defaults: { ease: 'expo.out' }, delay: 0.15 })

      tl.from(q('.hero__char'), { yPercent: 115, duration: 1.5, stagger: 0.04 })
        .fromTo(
          q('.hero__media-frame'),
          { clipPath: 'inset(100% 0% 0% 0%)' },
          { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.6, ease: 'expo.inOut' },
          0.1
        )
        .from(q('.hero__img'), { scale: 1.35, duration: 2.2 }, 0.1)
        .fromTo(
          q('.hero__cross [data-draw]'),
          { strokeDashoffset: 1 },
          { strokeDashoffset: 0, duration: 1.8, stagger: 0.12, ease: 'power3.inOut' },
          0.6
        )
        .from(
          q('[data-hero-fade]'),
          { autoAlpha: 0, y: 12, duration: 1.1, stagger: 0.06, ease: 'power3.out' },
          0.8
        )

      // Image drifts slower than the page — depth on the descent
      gsap.to(q('.hero__img'), {
        yPercent: 12,
        ease: 'none',
        scrollTrigger: {
          trigger: rootRef.current,
          start: 'top top',
          end: 'bottom top',
          scrub: true,
        },
      })
    }, rootRef)
    return () => ctx.revert()
  }, [])

  const toWork = (e) => {
    const target = document.getElementById('work')
    if (!target || !lenis) return
    e.preventDefault()
    lenis.scrollTo(target, { duration: 1.6 })
  }

  return (
    <section id="top" className="hero" ref={rootRef} aria-label="Intro">
      {/* Row 1 — poster meta */}
      <p className="hero__tag mono" data-hero-fade>
        <span className="hero__tag-mark" aria-hidden="true" />
        Draw your line
      </p>
      <p className="hero__coords mono" data-hero-fade>{site.coords}</p>
      <p className="hero__loc mono" data-hero-fade>{site.location}</p>

      {/* Row 2 — disciplines + image block */}
      <ul className="hero__disciplines mono" data-hero-fade>
        {DISCIPLINES.map((d, i) => (
          <li key={d}>
            <span aria-hidden="true">(0{i + 1})</span> {d}
          </li>
        ))}
      </ul>

      <figure className="hero__media">
        <div className="hero__media-frame">
          {!imgFailed && (
            <img
              className="hero__img"
              src="/images/hero.jpg"
              alt="Motion-blurred skier carving through fresh snow under a cobalt sky"
              onError={() => setImgFailed(true)}
              fetchPriority="high"
            />
          )}
        </div>

        {/* Thin poster crosshair overlay */}
        <svg className="hero__cross" viewBox="0 0 200 200" aria-hidden="true">
          <circle data-draw cx="100" cy="100" r="92" pathLength="1" />
          <circle data-draw cx="100" cy="100" r="46" pathLength="1" />
          <line data-draw x1="0" y1="100" x2="200" y2="100" pathLength="1" />
          <line data-draw x1="100" y1="0" x2="100" y2="200" pathLength="1" />
        </svg>

        <figcaption className="hero__caption mono" data-hero-fade>
          <span>Fig. 01 — First tracks</span>
          <span>↘ 2847 m</span>
        </figcaption>
      </figure>

      {/* Row 3 — the name (only h1 on the page) */}
      <h1 className="hero__name" ref={nameRef}>
        <span className="sr-only">{site.name}</span>
        {lines.map((line) => (
          <span className="hero__line" key={line} aria-hidden="true">
            <span className="hero__line-inner">
              {[...line].map((c, i) => (
                <span className="hero__char" key={i}>{c}</span>
              ))}
            </span>
          </span>
        ))}
      </h1>

      {/* Row 4 — body copy, role, scroll cue */}
      <p className="hero__body" data-hero-fade>
        Apprentice software developer at Swiss Post. I build web experiences
        with motion and precision — every detail placed like a turn on a clean line.
      </p>
      <p className="hero__role mono" data-hero-fade>
        {site.role}
        <br />
        <span className="hero__muted">Portfolio — {new Date().getFullYear()}</span>
      </p>
      <a href="#work" className="hero__scroll mono" onClick={toWork} data-hero-fade>
        Scroll to descend <span className="hero__arrow" aria-hidden="true">↓</span>
      </a>
    </section>
  )
}
