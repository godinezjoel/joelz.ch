import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { gsap } from 'gsap'
import { site } from '../site.js'
import Turnstile from './Turnstile.jsx'
import FoldText from './reactbits/FoldText.jsx'
import AnimatedContent from './reactbits/AnimatedContent.jsx'
import JellyRadio from './reactbits/JellyRadio.jsx'
import Magnet from './reactbits/Magnet.jsx'
import Button, { BUTTON_MAGNET } from './ui/Button.jsx'
import TextLink from './ui/TextLink.jsx'
import StatusMark from './reactbits/StatusMark.jsx'
import ClickSpark from './reactbits/ClickSpark.jsx'
import SwipeToast from './reactbits/SwipeToast.jsx'
import { lockScroll } from '../lib/smoothScroll.js'
import './ContactDrawer.css'

const TOPICS = ['Website', 'Web app', 'Job offer', 'Just saying hi']

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
// Cloudflare's official always-pass test key is used in dev when no key is configured.
const TURNSTILE_SITE_KEY =
  import.meta.env.VITE_TURNSTILE_SITE_KEY || (import.meta.env.DEV ? '1x00000000000000000000AA' : '')
const CONTACT_ENDPOINT =
  import.meta.env.VITE_CONTACT_ENDPOINT || (import.meta.env.DEV ? 'http://localhost:8787' : '')

const EMPTY = { name: '', email: '', topic: '', message: '' }
const FOCUSABLE = 'a[href], button:not([disabled]), input:not([tabindex="-1"]), textarea, iframe'

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * Slide-over contact form. Mounted while `open` (or while closing), animates
 * in from the right as one piece (content locked to the sheet), and sends
 * through the Cloudflare Worker (Turnstile-verified, mailed via Resend).
 */
export default function ContactDrawer({ open, onClose }) {
  const [mounted, setMounted] = useState(open)
  const [form, setForm] = useState(EMPTY)
  const [errors, setErrors] = useState({})
  const [token, setToken] = useState('')
  const [status, setStatus] = useState('idle') // idle | sending | sent | error
  const [submitError, setSubmitError] = useState('')
  const [sentToastOpen, setSentToastOpen] = useState(false)
  const [sentToastKey, setSentToastKey] = useState(0)
  const [honeypot, setHoneypot] = useState('')

  const rootRef = useRef(null)
  const backdropRef = useRef(null)
  const panelRef = useRef(null)
  const nameRef = useRef(null)
  const turnstileRef = useRef(null)
  const returnFocusRef = useRef(null)
  const tlRef = useRef(null)

  if (open && !mounted) setMounted(true)

  // ---- open / close animation ------------------------------------------------
  useLayoutEffect(() => {
    if (!mounted) return
    const panel = panelRef.current
    const backdrop = backdropRef.current
    tlRef.current?.kill()

    if (open) {
      returnFocusRef.current = document.activeElement
      if (reducedMotion()) {
        gsap.set([backdrop, panel], { clearProps: 'all' })
      } else {
        tlRef.current = gsap
          .timeline()
          .fromTo(backdrop, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.32, ease: 'power2.out' }, 0)
          .fromTo(
            panel,
            { x: 48, autoAlpha: 0 },
            { x: 0, autoAlpha: 1, duration: 0.42, ease: 'power3.out' },
            0
          )
      }
      const t = setTimeout(() => nameRef.current?.focus({ preventScroll: true }), reducedMotion() ? 0 : 220)
      return () => clearTimeout(t)
    }

    // closing
    const done = () => {
      setMounted(false)
      returnFocusRef.current?.focus?.({ preventScroll: true })
    }
    if (reducedMotion()) {
      done()
      return
    }
    tlRef.current = gsap
      .timeline({ onComplete: done })
      .to(panel, { x: 36, autoAlpha: 0, duration: 0.26, ease: 'power2.in' }, 0)
      .to(backdrop, { autoAlpha: 0, duration: 0.24, ease: 'power2.in' }, 0.04)
  }, [open, mounted])

  // ---- scroll lock, Escape, focus trap ---------------------------------------
  useEffect(() => {
    if (!mounted) return
    const html = document.documentElement
    const scrollbar = window.innerWidth - html.clientWidth
    const prev = { overflow: html.style.overflow, pad: html.style.paddingRight }
    html.style.overflow = 'hidden'
    lockScroll(true)
    if (scrollbar > 0) html.style.paddingRight = `${scrollbar}px`

    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        onClose()
        return
      }
      if (e.key !== 'Tab') return
      const nodes = [...rootRef.current.querySelectorAll(FOCUSABLE)].filter((n) => n.offsetParent !== null)
      if (!nodes.length) return
      const first = nodes[0]
      const last = nodes[nodes.length - 1]
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault()
        first.focus()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      html.style.overflow = prev.overflow
      lockScroll(false)
      html.style.paddingRight = prev.pad
    }
  }, [mounted, onClose])

  useEffect(() => () => tlRef.current?.kill(), [])

  // ---- form ------------------------------------------------------------------
  const clearError = (key) =>
    setErrors((prev) => {
      if (!prev[key]) return prev
      const next = { ...prev }
      delete next[key]
      return next
    })

  const updateField = (key) => (e) => {
    setForm((prev) => ({ ...prev, [key]: e.target.value }))
    clearError(key)
    if (status === 'sent' || status === 'error') setStatus('idle')
  }

  const validate = () => {
    const next = {}
    if (!form.name.trim()) next.name = 'Enter your name.'
    if (!form.email.trim()) next.email = 'Enter your email.'
    else if (!EMAIL_RE.test(form.email.trim())) next.email = 'That email doesn’t look right.'
    if (!form.message.trim()) next.message = 'Write a short message.'
    if (!token) next.captcha = 'Wait for the spam check to finish.'
    setErrors(next)
    const firstBad = ['name', 'email', 'message'].find((k) => next[k])
    if (firstBad) rootRef.current.querySelector(`#cd-${firstBad}`)?.focus()
    return Object.keys(next).length === 0
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (status === 'sending' || !validate()) return

    setStatus('sending')
    setSubmitError('')
    try {
      if (!CONTACT_ENDPOINT) throw new Error('offline')
      const res = await fetch(CONTACT_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: form.name.trim(),
          email: form.email.trim(),
          line: form.topic.trim(),
          message: form.message.trim(),
          website: honeypot,
          token,
        }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok || !data.ok) throw new Error(data.error || 'offline')
      setStatus('sent')
      setSentToastKey((k) => k + 1)
      setSentToastOpen(true)
      setForm(EMPTY)
    } catch (err) {
      setStatus('error')
      setSubmitError(
        err.message && err.message !== 'offline' && !(err instanceof TypeError)
          ? err.message
          : 'Couldn’t send right now.'
      )
    } finally {
      turnstileRef.current?.reset()
    }
  }

  // Opens the visitor's mail app with what they already typed.
  const mailtoHref = () => {
    const body = [form.message.trim(), '', form.name.trim()].join('\n').trim()
    const subject = form.topic.trim() || 'Hello from joelz.ch'
    return `mailto:${site.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
  }




  if (!mounted) {
    return sentToastOpen && typeof document !== 'undefined'
      ? createPortal(
          <SwipeToast
            key={sentToastKey}
            open={sentToastOpen}
            onClose={() => setSentToastOpen(false)}
            title="Message sent"
            description="I’ll get back to you within one or two days."
            background="#0c0c0b"
            color="#f1ebe0"
            fuseColor="rgb(241 235 224 / 0.55)"
            width={340}
            radius={3}
            duration={4200}
            closeButton
          />,
          document.body
        )
      : null
  }

  return (
    <>
    <div
      ref={rootRef}
      id="contact-dialog"
      className="cdrawer"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cdrawer-title"
    >
      <div ref={backdropRef} className="cdrawer__backdrop" onClick={onClose} aria-hidden="true" />

      <aside ref={panelRef} className="cdrawer__panel">
        <header className="cdrawer__head">
          <p className="cdrawer__status">
            <span className="cdrawer__dot" aria-hidden="true" />
            {site.status}
          </p>
          <Magnet padding={28} magnetStrength={3.5} maxOffset={6}>
            <button type="button" className="cdrawer__close" onClick={onClose} aria-label="Close contact form">
              <svg viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
                <path d="M2 2l10 10M12 2L2 12" />
              </svg>
            </button>
          </Magnet>
        </header>

        <div className="cdrawer__main">
          <div className="cdrawer__intro">
            <h2 id="cdrawer-title" className="cdrawer__title" aria-label="Let’s talk.">
              <FoldText
                text="Let’s talk."
                foldStyle="paper"
                splitBy="char"
                hinge="top"
                duration={0.55}
                delay={0.14}
                stagger={0.03}
                fontSize="inherit"
                fontWeight="inherit"
                color="inherit"
              />
            </h2>
            <AnimatedContent trigger="mount" distance={12} duration={0.48} delay={0.18}>
              <p className="cdrawer__sub">
                A project, a job offer or just a question? Write me a few lines and I&rsquo;ll get back to you
                within one or two days.
              </p>
            </AnimatedContent>
          </div>

          <form className="cdrawer__form" onSubmit={handleSubmit} noValidate>
            {/* spam honeypot: real people never see or fill this */}
            <div className="cdrawer__hp" aria-hidden="true">
              <label htmlFor="cd-website">Website</label>
              <input
                id="cd-website"
                type="text"
                tabIndex={-1}
                autoComplete="off"
                value={honeypot}
                onChange={(e) => setHoneypot(e.target.value)}
              />
            </div>

            <AnimatedContent
              trigger="mount"
              distance={16}
              duration={0.48}
              stagger={0.05}
              delay={0.12}
              className="cdrawer__form-body"
            >
              <div className="cdrawer__row">
                <Field id="name" label="Your name" error={errors.name}>
                  <input
                    ref={nameRef}
                    id="cd-name"
                    type="text"
                    autoComplete="name"
                    placeholder="Alex Muster"
                    value={form.name}
                    onChange={updateField('name')}
                    aria-invalid={Boolean(errors.name)}
                    aria-describedby={errors.name ? 'cd-name-err' : undefined}
                  />
                </Field>
                <Field id="email" label="Email" error={errors.email}>
                  <input
                    id="cd-email"
                    type="email"
                    autoComplete="email"
                    placeholder="alex@company.ch"
                    value={form.email}
                    onChange={updateField('email')}
                    aria-invalid={Boolean(errors.email)}
                    aria-describedby={errors.email ? 'cd-email-err' : undefined}
                  />
                </Field>
              </div>

              <Field id="topic" label="What’s it about?" optional>
                <JellyRadio
                  items={TOPICS}
                  value={TOPICS.includes(form.topic) ? form.topic : ''}
                  allowDeselect
                  onChange={(val) => {
                    setForm((prev) => ({ ...prev, topic: val }))
                    if (status === 'sent' || status === 'error') setStatus('idle')
                  }}
                  chipColor="rgb(12 12 11 / 0.06)"
                  activeColor="#0c0c0b"
                  textColor="#0c0c0b"
                  activeTextColor="#f1ebe0"
                  size="sm"
                  gap={6}
                  radius={3}
                  swell={0.12}
                  barge={4}
                  ariaLabel="Quick topic presets"
                  className="cdrawer__topics"
                />
                <input
                  id="cd-topic"
                  type="text"
                  placeholder="Website, web app, job offer…"
                  value={form.topic}
                  onChange={updateField('topic')}
                />
              </Field>

              <Field id="message" label="Message" error={errors.message}>
                <textarea
                  id="cd-message"
                  rows={4}
                  placeholder="Tell me a bit more"
                  value={form.message}
                  onChange={updateField('message')}
                  aria-invalid={Boolean(errors.message)}
                  aria-describedby={errors.message ? 'cd-message-err' : undefined}
                />
              </Field>

              <div className="cdrawer__send">
                <div className="cdrawer__captcha">
                  <Turnstile
                    ref={turnstileRef}
                    siteKey={TURNSTILE_SITE_KEY}
                    onToken={(t) => {
                      setToken(t)
                      if (t) clearError('captcha')
                    }}
                  />
                  {errors.captcha && (
                    <span className="cdrawer__err" role="alert">
                      {errors.captcha}
                    </span>
                  )}
                </div>

                <Magnet {...BUTTON_MAGNET} wrapperClassName="cdrawer__submit-wrap">
                  <ClickSpark
                    sparkColor="#0c0c0b"
                    sparkCount={7}
                    sparkSize={8}
                    sparkRadius={24}
                    shape="line"
                    style={{ display: 'inline-block', width: '100%', height: 'auto' }}
                  >
                    <Button
                      magnet={false}
                      size="lg"
                      type="submit"
                      className="cdrawer__submit"
                      disabled={status === 'sending'}
                    >
                      <span>
                        {status === 'sending'
                          ? 'Sending…'
                          : status === 'sent'
                            ? 'Sent'
                            : 'Send message'}
                      </span>
                      {status === 'idle' ? (
                        <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <path d="M3 8h10M9 4l4 4-4 4" />
                        </svg>
                      ) : (
                        <StatusMark
                          status={status === 'sending' ? 'running' : status === 'sent' ? 'done' : 'failed'}
                          size={17}
                          strokeWidth={1.8}
                          color="currentColor"
                          doneColor="currentColor"
                          errorColor="#f1ebe0"
                        />
                      )}
                    </Button>
                  </ClickSpark>
                </Magnet>
              </div>
            </AnimatedContent>

            {status === 'sent' && (
              <p className="cdrawer__note is-ok" role="status">
                Thanks, your message is on its way. I&rsquo;ll get back to you soon.
              </p>
            )}
            {status === 'error' && (
              <p className="cdrawer__note is-error" role="alert">
                {submitError}{' '}
                <TextLink variant="inline" href={mailtoHref()}>
                  Send it from your mail app instead
                </TextLink>
              </p>
            )}
          </form>
        </div>

        <footer className="cdrawer__foot">
          <div className="cdrawer__direct">
            <span className="cdrawer__foot-label">Rather write an email?</span>
            <TextLink variant="large" className="cdrawer__mail" href={`mailto:${site.email}`}>
              {site.email}
            </TextLink>
          </div>
          <ul className="cdrawer__socials" aria-label="Social links">
            {site.socials.map((s) => (
              <li key={s.label}>
                <TextLink href={s.href} target="_blank" rel="noopener noreferrer">
                  {s.label}
                  <span className="sr-only"> (opens in a new tab)</span>
                </TextLink>
              </li>
            ))}
          </ul>
        </footer>
      </aside>
    </div>
    {sentToastOpen &&
      typeof document !== 'undefined' &&
      createPortal(
        <SwipeToast
          key={sentToastKey}
          open={sentToastOpen}
          onClose={() => setSentToastOpen(false)}
          title="Message sent"
          description="I’ll get back to you within one or two days."
          background="#0c0c0b"
          color="#f1ebe0"
          fuseColor="rgb(241 235 224 / 0.55)"
          width={340}
          radius={3}
          duration={4200}
          closeButton
        />,
        document.body
      )}
    </>
  )
}

function Field({ id, label, optional, error, children }) {
  return (
    <div className={`cdrawer__field${error ? ' is-error' : ''}`}>
      <label htmlFor={`cd-${id}`} className="cdrawer__label">
        {label}
        {optional && <span className="cdrawer__optional">Optional</span>}
      </label>
      {children}
      {error && (
        <span id={`cd-${id}-err`} className="cdrawer__err" role="alert">
          {error}
        </span>
      )}
    </div>
  )
}
