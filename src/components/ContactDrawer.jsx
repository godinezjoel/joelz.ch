import { useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { gsap, ScrollTrigger, lenis, prefersReducedMotion } from '../lib/smoothScroll.js'
import { site } from '../content.js'
import Turnstile from './Turnstile.jsx'
import './ContactDrawer.css'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
// Cloudflare's official always-pass test key is used in dev when no key is configured.
const TURNSTILE_SITE_KEY =
  import.meta.env.VITE_TURNSTILE_SITE_KEY || (import.meta.env.DEV ? '1x00000000000000000000AA' : '')
const CONTACT_ENDPOINT = import.meta.env.VITE_CONTACT_ENDPOINT || 'http://localhost:8787'

/** Always-visible top-right Contact button with smooth mail icon + slide-over drawer. */
export default function ContactDrawer() {
  const { pathname } = useLocation()
  const [open, setOpen] = useState(false)
  const [isDark, setIsDark] = useState(false)
  const [form, setForm] = useState({ name: '', email: '', line: '', message: '' })
  const [errors, setErrors] = useState({})
  const [sent, setSent] = useState(false)
  const [copied, setCopied] = useState(false)
  const [token, setToken] = useState('')
  const [status, setStatus] = useState('idle') // idle | sending | sent | error
  const [submitError, setSubmitError] = useState('')
  const [honeypot, setHoneypot] = useState('')
  const turnstileRef = useRef(null)

  const triggerRef = useRef(null)
  const backdropRef = useRef(null)
  const panelRef = useRef(null)
  const nameInputRef = useRef(null)

  // Match dark #contact background contrast for the fixed top-right trigger
  useEffect(() => {
    setIsDark(false)
    const contact = document.getElementById('contact')
    if (!contact) return
    const st = ScrollTrigger.create({
      trigger: contact,
      start: 'top top+=32',
      end: 'bottom top+=32',
      onToggle: (self) => setIsDark(self.isActive),
    })
    return () => st.kill()
  }, [pathname])

  // Allow any CTA button across routes to open the contact drawer
  useEffect(() => {
    const onOpen = () => setOpen(true)
    window.addEventListener('joelz:open-contact', onOpen)
    return () => window.removeEventListener('joelz:open-contact', onOpen)
  }, [])

  // Lock scroll, animate drawer in, handle Escape & focus
  useEffect(() => {
    if (!open) return

    lenis?.stop()
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const focusTimer = setTimeout(() => {
      nameInputRef.current?.focus({ preventScroll: true })
    }, 80)

    const onKeyDown = (e) => {
      if (e.key === 'Escape') handleClose()
    }
    window.addEventListener('keydown', onKeyDown)

    let ctx
    if (!prefersReducedMotion() && backdropRef.current && panelRef.current) {
      ctx = gsap.context(() => {
        gsap.fromTo(
          backdropRef.current,
          { opacity: 0 },
          { opacity: 1, duration: 0.35, ease: 'power2.out' }
        )
        gsap.fromTo(
          panelRef.current,
          { xPercent: 100 },
          { xPercent: 0, duration: 0.55, ease: 'expo.out' }
        )
      })
    }

    return () => {
      clearTimeout(focusTimer)
      ctx?.revert()
      window.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = prevOverflow
      lenis?.start()
    }
  }, [open])

  const handleClose = () => {
    if (!prefersReducedMotion() && backdropRef.current && panelRef.current) {
      gsap.to(backdropRef.current, { opacity: 0, duration: 0.25, ease: 'power2.in' })
      gsap.to(panelRef.current, {
        xPercent: 100,
        duration: 0.35,
        ease: 'power3.in',
        onComplete: () => {
          setOpen(false)
          triggerRef.current?.focus({ preventScroll: true })
        },
      })
    } else {
      setOpen(false)
      triggerRef.current?.focus({ preventScroll: true })
    }
  }

  const updateField = (key) => (e) => {
    const value = e.target.value
    setForm((prev) => ({ ...prev, [key]: value }))
    if (errors[key]) {
      setErrors((prev) => {
        const next = { ...prev }
        delete next[key]
        return next
      })
    }
    if (sent) setSent(false)
  }

  const validate = () => {
    const next = {}
    if (!form.name.trim()) next.name = 'Please enter your name.'
    if (!form.email.trim()) {
      next.email = 'Please enter your email.'
    } else if (!EMAIL_RE.test(form.email.trim())) {
      next.email = 'Please enter a valid email address.'
    }
    if (!form.message.trim()) next.message = 'Please write a short message.'
    setErrors(next)
    return Object.keys(next).length === 0
  }

  const buildMessageBody = () => {
    const lines = [
      `Name: ${form.name.trim()}`,
      `Email: ${form.email.trim()}`,
      form.line.trim() ? `Line / Project: ${form.line.trim()}` : null,
      '',
      form.message.trim(),
    ].filter((l) => l !== null)
    return lines.join('\n')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (status === 'sending') return
    if (!validate()) return
    if (!token) {
      setErrors((prev) => ({ ...prev, captcha: 'Please complete the verification.' }))
      return
    }

    setStatus('sending')
    setSubmitError('')
    try {
      const res = await fetch(CONTACT_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: form.name.trim(),
          email: form.email.trim(),
          line: form.line.trim(),
          message: form.message.trim(),
          website: honeypot,
          token,
        }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok || !data.ok) throw new Error(data.error || 'Something went wrong.')
      setStatus('sent')
      setSent(true)
      setForm({ name: '', email: '', line: '', message: '' })
    } catch (err) {
      setStatus('error')
      setSubmitError(err.message || 'Something went wrong.')
    } finally {
      turnstileRef.current?.reset()
    }
  }

  const copyDraft = async () => {
    try {
      await navigator.clipboard.writeText(buildMessageBody())
      setCopied(true)
      setTimeout(() => setCopied(false), 2200)
    } catch {
      // Clipboard blocked — mailto already handles sending
    }
  }

  return (
    <>
      {!open && (
        <button
          ref={triggerRef}
          type="button"
          className={`btn btn--sm cdrawer-trigger${isDark ? ' btn--on-dark is-dark' : ''}`}
          onClick={() => setOpen(true)}
          aria-label={`Open contact form. ${site.status}`}
          aria-expanded={open}
        >
          <span className="cdrawer-trigger__status" aria-hidden="true">
            <span className="cdrawer-trigger__dot" />
            {site.status}
          </span>
          <svg
            className="cdrawer-trigger__icon"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <rect x="2.5" y="4.5" width="19" height="15" rx="2.5" />
            <path className="cdrawer-trigger__flap" d="M3.5 6.5L12 13l8.5-6.5" />
          </svg>
          <span>Contact</span>
        </button>
      )}

      {open && (
        <div
          className="cdrawer"
          role="dialog"
          aria-modal="true"
          aria-labelledby="cdrawer-title"
        >
          <div
            ref={backdropRef}
            className="cdrawer__backdrop"
            onClick={handleClose}
            aria-hidden="true"
          />

          <aside ref={panelRef} className="cdrawer__panel">
            <header className="cdrawer__head">
              <p className="cdrawer__status mono">
                <span className="cdrawer__dot" aria-hidden="true" />
                <span>Usually replies within 1&ndash;2 days</span>
              </p>

              <button
                type="button"
                className="btn btn--icon cdrawer__close"
                onClick={handleClose}
                aria-label="Close contact form"
              >
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 14 14"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  aria-hidden="true"
                >
                  <path d="M2 2l10 10M12 2L2 12" />
                </svg>
              </button>
            </header>

            <div className="cdrawer__main">
              <div className="cdrawer__intro">
                <h2 id="cdrawer-title" className="cdrawer__title">
                  Draw your line.
                </h2>
                <p className="cdrawer__sub">
                  A project, a job offer or just a question? Write me a few lines and I&rsquo;ll get back to you.
                </p>
              </div>

              <form className="cdrawer__form" onSubmit={handleSubmit} noValidate>
                <div className={`cdrawer__field${errors.name ? ' is-error' : ''}`}>
                  <label htmlFor="cd-name" className="cdrawer__label mono">
                    Your name
                  </label>
                  <input
                    ref={nameInputRef}
                    id="cd-name"
                    name="name"
                    type="text"
                    autoComplete="name"
                    placeholder="Jesper Tjäder"
                    value={form.name}
                    onChange={updateField('name')}
                    aria-invalid={Boolean(errors.name)}
                    aria-describedby={errors.name ? 'cd-name-err' : undefined}
                  />
                  {errors.name && (
                    <span id="cd-name-err" className="cdrawer__err mono" role="alert">
                      {errors.name}
                    </span>
                  )}
                </div>

                <div className={`cdrawer__field${errors.email ? ' is-error' : ''}`}>
                  <label htmlFor="cd-email" className="cdrawer__label mono">
                    Email
                  </label>
                  <input
                    id="cd-email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    placeholder="you@company.com"
                    value={form.email}
                    onChange={updateField('email')}
                    aria-invalid={Boolean(errors.email)}
                    aria-describedby={errors.email ? 'cd-email-err' : undefined}
                  />
                  {errors.email && (
                    <span id="cd-email-err" className="cdrawer__err mono" role="alert">
                      {errors.email}
                    </span>
                  )}
                </div>

                <div className="cdrawer__field">
                  <label htmlFor="cd-line" className="cdrawer__label mono">
                    What&rsquo;s it about?
                  </label>
                  <input
                    id="cd-line"
                    name="line"
                    type="text"
                    placeholder="Website, web app, job offer…"
                    value={form.line}
                    onChange={updateField('line')}
                  />
                </div>

                <div className={`cdrawer__field${errors.message ? ' is-error' : ''}`}>
                  <label htmlFor="cd-message" className="cdrawer__label mono">
                    Message
                  </label>
                  <textarea
                    id="cd-message"
                    name="message"
                    rows={3}
                    placeholder="Tell me a bit more"
                    value={form.message}
                    onChange={updateField('message')}
                    aria-invalid={Boolean(errors.message)}
                    aria-describedby={errors.message ? 'cd-msg-err' : undefined}
                  />
                  {errors.message && (
                    <span id="cd-msg-err" className="cdrawer__err mono" role="alert">
                      {errors.message}
                    </span>
                  )}
                </div>

                <div className="cdrawer__hp" aria-hidden="true">
                  <label htmlFor="cd-website">Website</label>
                  <input
                    id="cd-website"
                    name="website"
                    type="text"
                    tabIndex={-1}
                    autoComplete="off"
                    value={honeypot}
                    onChange={(e) => setHoneypot(e.target.value)}
                  />
                </div>

                <div className={`cdrawer__field${errors.captcha ? ' is-error' : ''}`}>
                  <Turnstile
                    ref={turnstileRef}
                    siteKey={TURNSTILE_SITE_KEY}
                    onToken={(t) => {
                      setToken(t)
                      if (t && errors.captcha) {
                        setErrors((prev) => {
                          const next = { ...prev }
                          delete next.captcha
                          return next
                        })
                      }
                    }}
                  />
                  {errors.captcha && (
                    <span className="cdrawer__err mono" role="alert">
                      {errors.captcha}
                    </span>
                  )}
                </div>

                <div className="cdrawer__submit-row">
                  <button type="submit" className="btn btn--solid btn--lg cdrawer__submit" disabled={status === 'sending'}>
                    <span>{status === 'sending' ? 'Sending…' : 'Send it'}</span>
                    <svg
                      className="cdrawer__submit-icon"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.7"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <rect x="2.5" y="4.5" width="19" height="15" rx="2.5" />
                      <path d="M3.5 6.5L12 13l8.5-6.5" />
                    </svg>
                  </button>

                  {sent && (
                    <div className="cdrawer__sent mono" role="status">
                      <span>Thanks! Your message is on its way, I&rsquo;ll get back to you soon.</span>
                    </div>
                  )}
                  {status === 'error' && (
                    <div className="cdrawer__sent mono" role="alert">
                      <span>{submitError}</span>
                      <button type="button" className="cdrawer__copy mono" onClick={copyDraft}>
                        {copied ? 'Copied ✓' : 'Copy text'}
                      </button>
                    </div>
                  )}
                </div>
              </form>
            </div>

            <footer className="cdrawer__foot">
              <div className="cdrawer__direct">
                <span className="cdrawer__foot-label mono">Not a fan of forms? Email me directly:</span>
                <a className="cdrawer__mail" href={`mailto:${site.email}`}>
                  {site.email}
                </a>
              </div>

              <ul className="cdrawer__socials mono" aria-label="Social links">
                {site.socials.map((s) => (
                  <li key={s.label}>
                    <a href={s.href} target="_blank" rel="noopener noreferrer">
                      {s.label}
                    </a>
                  </li>
                ))}
              </ul>
            </footer>
          </aside>
        </div>
      )}
    </>
  )
}
