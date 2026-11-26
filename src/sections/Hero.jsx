import { useLayoutEffect, useRef, useState } from 'react'
import { gsap, prefersReducedMotion } from '../lib/smoothScroll.js'
import { site } from '../content.js'
import './Hero.css'

const DISCIPLINES = ['Web apps', 'Interfaces', 'Backend']

export default function Hero() {
  const rootRef = useRef(null)
  const nameRef = useRef(null)
  const imgRef = useRef(null)
  const imgBlurRef = useRef(null)
  const textBlurRef = useRef(null)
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
      const lineInners = q('.hero__line-inner')
      const heroImg = imgRef.current
      const imgStreak = { dx: 34 }
      const textStreak = { dx: 22 }

      if (heroImg && imgBlurRef.current) {
        imgBlurRef.current.setAttribute('stdDeviation', '34 0')
        heroImg.style.filter = 'url(#oakley-hero-img-blur)'
      }
      if (lineInners.length && textBlurRef.current) {
        textBlurRef.current.setAttribute('stdDeviation', '22 0')
        lineInners.forEach((el) => {
          el.style.filter = 'url(#oakley-hero-text-blur)'
        })
      }

      tl.from(q('.hero__char'), { yPercent: 115, duration: 1.5, stagger: 0.04 })
        .to(
          textStreak,
          {
            dx: 0,
            duration: 1.4,
            ease: 'expo.out',
            onUpdate: () => {
              textBlurRef.current?.setAttribute('stdDeviation', `${textStreak.dx.toFixed(2)} 0`)
            },
            onComplete: () => {
              lineInners.forEach((el) => {
                el.style.filter = ''
              })
            },
          },
          0
        )
        .fromTo(
          q('.hero__media-frame'),
          { clipPath: 'inset(100% 0% 0% 0%)' },
          { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.6, ease: 'expo.inOut' },
          0.1
        )
        .from(q('.hero__img'), { scale: 1.35, xPercent: -4, duration: 2.2 }, 0.1)
        .to(
          imgStreak,
          {
            dx: 0,
            duration: 1.75,
            ease: 'expo.out',
            onUpdate: () => {
              imgBlurRef.current?.setAttribute('stdDeviation', `${imgStreak.dx.toFixed(2)} 0`)
            },
            onComplete: () => {
              if (heroImg) heroImg.style.filter = ''
            },
          },
          0.2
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

  return (
    <section id="top" className="hero" ref={rootRef} aria-label="Intro">
      <svg
        width="0"
        height="0"
        aria-hidden="true"
        focusable="false"
        style={{ position: 'absolute', width: 0, height: 0, overflow: 'hidden', pointerEvents: 'none' }}
      >
        <defs>
          <filter id="oakley-hero-img-blur" x="-15%" y="-5%" width="130%" height="110%" colorInterpolationFilters="sRGB">
            <feGaussianBlur ref={imgBlurRef} in="SourceGraphic" stdDeviation="0 0" edgeMode="duplicate" />
          </filter>
          <filter id="oakley-hero-text-blur" x="-15%" y="-15%" width="130%" height="130%" colorInterpolationFilters="sRGB">
            <feGaussianBlur ref={textBlurRef} in="SourceGraphic" stdDeviation="0 0" />
          </filter>
        </defs>
      </svg>

      {/* Row 1 — poster meta */}
      <p className="hero__tag mono" data-hero-fade>
        <span className="hero__tag-mark" aria-hidden="true" />
        Draw your line
      </p>

      {/* Row 2 — role + disciplines + image block */}
      <div className="hero__side">
        <p className="hero__role mono" data-hero-fade>
          {site.role}
          <br />
          <span className="hero__muted">Portfolio — {new Date().getFullYear()}</span>
        </p>
        <ul className="hero__disciplines mono" data-hero-fade>
          {DISCIPLINES.map((d) => (
            <li key={d}>{d}</li>
          ))}
        </ul>
      </div>

      <figure className="hero__media">
        <div className="hero__media-frame">
          {!imgFailed && (
            <img
              ref={imgRef}
              className="hero__img"
              src="/images/hero.jpg"
              alt="Ski tour to Menigstand in Diemtigtal on a crisp sunny day"
              onError={() => setImgFailed(true)}
              fetchPriority="high"
            />
          )}
          <span className="hero__corner hero__corner--tl mono" aria-hidden="true">
            Menigstand · Diemtigtal
          </span>
          <span className="hero__corner hero__corner--tr mono" aria-hidden="true">
            (46.5900° N, 7.4600° E)
          </span>
        </div>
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

      {/* Row 4 — body copy */}
      <p className="hero__body" data-hero-fade>
        I&rsquo;m Joel, 18, a full stack developer from Bern. I build clean, good-looking
        websites and web apps that are fast, easy to use and get the small details right.
      </p>
    </section>
  )
}
