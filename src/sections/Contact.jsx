import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { gsap, prefersReducedMotion } from '../lib/smoothScroll.js'
import { site } from '../content.js'
import './Contact.css'

function getBernTime() {
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/Zurich',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).format(new Date())
}

export default function Contact() {
  const root = useRef(null)
  const [bernTime, setBernTime] = useState(getBernTime)
  const year = new Date().getFullYear()

  useEffect(() => {
    const timer = setInterval(() => {
      setBernTime(getBernTime())
    }, 1000)
    return () => clearInterval(timer)
  }, [])

  useLayoutEffect(() => {
    if (prefersReducedMotion()) return

    const ctx = gsap.context(() => {
      gsap.from('.contact__fade', {
        y: 20,
        opacity: 0,
        duration: 0.9,
        ease: 'power3.out',
        stagger: 0.08,
        scrollTrigger: { trigger: root.current, start: 'top 85%', once: true },
      })
    }, root)

    return () => ctx.revert()
  }, [])

  return (
    <section id="contact" className="contact" ref={root} aria-label="Footer and links">
      <footer className="contact__foot mono contact__fade">
        <span>© {year} {site.name}</span>
        <span>
          {site.location} — {bernTime}
        </span>
        <ul className="contact__socials" aria-label="Social links">
          {site.socials.map((s) => (
            <li key={s.label}>
              <a href={s.href} target="_blank" rel="noopener noreferrer">
                {s.label}
                <span className="sr-only"> (opens in a new tab)</span>
              </a>
            </li>
          ))}
        </ul>
      </footer>

      <div className="contact__brand" aria-hidden="true">
        <span className="contact__wordmark">
          {site.brandName?.includes('.') ? (
            <>
              {site.brandName.split('.')[0]}
              <em>.</em>
              {site.brandName.split('.').slice(1).join('.')}
            </>
          ) : (
            site.brandName || 'joelz.ch'
          )}
        </span>
      </div>
    </section>
  )
}
