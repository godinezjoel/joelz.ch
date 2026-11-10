import { useLayoutEffect, useRef, useState } from 'react'
import { gsap, prefersReducedMotion } from '../lib/smoothScroll.js'
import { site } from '../content.js'
import './Contact.css'

export default function Contact() {
  const root = useRef(null)
  const [copied, setCopied] = useState(false)
  const year = new Date().getFullYear()

  useLayoutEffect(() => {
    if (prefersReducedMotion()) return

    const ctx = gsap.context(() => {
      // Headline lines slide up out of their masks on arrival.
      gsap.from('.contact__line-inner', {
        yPercent: 110,
        duration: 1.3,
        ease: 'expo.out',
        stagger: 0.1,
        scrollTrigger: { trigger: '.contact__title', start: 'top 85%', once: true },
      })

      gsap.from('.contact__fade', {
        y: 24,
        opacity: 0,
        duration: 1,
        ease: 'power3.out',
        stagger: 0.08,
        scrollTrigger: { trigger: '.contact__body', start: 'top 90%', once: true },
      })

      // The ski line finishes: an orange stroke draws across the valley floor.
      gsap.from('.contact__finish', {
        scaleX: 0,
        ease: 'none',
        scrollTrigger: { trigger: root.current, start: 'top 40%', end: 'bottom bottom', scrub: true },
      })
    }, root)

    return () => ctx.revert()
  }, [])

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(site.email)
      setCopied(true)
      setTimeout(() => setCopied(false), 2200)
    } catch {
      window.location.href = `mailto:${site.email}`
    }
  }

  return (
    <section id="contact" className="contact" ref={root} aria-labelledby="contact-title">
      <header className="contact__head mono">
        <span>(04) — Contact</span>
        <span className="contact__muted">Night run</span>
      </header>

      <h2 id="contact-title" className="contact__title">
        <span className="contact__line">
          <span className="contact__line-inner">Let&rsquo;s draw</span>
        </span>
        <span className="contact__line">
          <span className="contact__line-inner">
            your <em>line.</em>
          </span>
        </span>
      </h2>

      <div className="contact__body">
        <div className="contact__mail contact__fade">
          <a className="contact__email" href={`mailto:${site.email}`}>
            {site.email}
          </a>
          <button
            type="button"
            className="contact__copy mono"
            onClick={copyEmail}
            aria-label={`Copy email address ${site.email}`}
          >
            {copied ? 'Copied ✓' : 'Copy'}
          </button>
          <span className="sr-only" aria-live="polite">
            {copied ? 'Email address copied to clipboard' : ''}
          </span>
        </div>

        <div className="contact__meta">
          <p className="contact__status mono contact__fade">
            <span className="contact__dot" aria-hidden="true" />
            {site.status}
          </p>
          <ul className="contact__socials contact__fade" aria-label="Social links">
            {site.socials.map((s) => (
              <li key={s.label}>
                <a href={s.href} target="_blank" rel="noopener noreferrer" className="mono">
                  {s.label}
                  <span aria-hidden="true"> ↗</span>
                  <span className="sr-only"> (opens in a new tab)</span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <span className="contact__finish" aria-hidden="true" />

      <footer className="contact__foot mono">
        <span>© {year} {site.name}</span>
        <span>{site.location}</span>
        <span>Alt 0 m — Valley reached</span>
        <a href="#top" className="contact__top">
          Back to top <span aria-hidden="true">↑</span>
        </a>
      </footer>
    </section>
  )
}
