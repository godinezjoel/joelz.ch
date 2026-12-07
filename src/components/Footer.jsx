import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { site } from '../site.js'
import { LOGO_TEXT } from './Header.jsx'
import GrainTrail from './GrainTrail.jsx'
import ClickSpark from './reactbits/ClickSpark.jsx'
import SwipeToast from './reactbits/SwipeToast.jsx'
import { useReveal } from '../lib/reveal.js'
import TextLink from './ui/TextLink.jsx'
import './Footer.css'

/**
 * Black closing footer: social links, click-to-copy email, a short tagline,
 * and the site name set huge in Chewy cropped by the bottom edge so only the
 * top two thirds of each letter show.
 */
export default function Footer() {
  const rootRef = useRef(null)
  const [inView, setInView] = useState(false)
  const [copied, setCopied] = useState(false)
  const [copyToastKey, setCopyToastKey] = useState(0)
  useReveal(rootRef)

  const copyEmail = async (e) => {
    e.preventDefault()
    if (String(window.getSelection?.() || '').length) return

    let ok = false
    try {
      await navigator.clipboard.writeText(site.email)
      ok = true
    } catch {
      ok = legacyCopy(site.email)
    }

    if (!ok) {
      window.location.href = `mailto:${site.email}`
      return
    }
    setCopyToastKey((k) => k + 1)
    setCopied(true)
  }

  useEffect(() => {
    const el = rootRef.current
    if (!el || !('IntersectionObserver' in window)) {
      setInView(true)
      return
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true)
          io.disconnect()
        }
      },
      { threshold: 0.25 }
    )
    io.observe(el)
    return () => io.disconnect()
  }, [])

  return (
    <footer ref={rootRef} className={`site-footer${inView ? ' is-in' : ''}`}>
      {/* light spray trail on the black footer (pauses over links/buttons for readability) */}
      <GrainTrail rgb={[241, 235, 224]} alpha={0.42} avoidInteractive />

      <div className="site-footer__top">
        <ul className="site-footer__socials" aria-label="Social links">
          {site.socials.map((s) => (
            <li key={s.label}>
              <TextLink className="site-footer__link" href={s.href} target="_blank" rel="noreferrer">
                {s.label}
              </TextLink>
            </li>
          ))}
        </ul>
      </div>

      <div className="site-footer__bottom" data-reveal-block>
        <div className="site-footer__mail-wrap" data-reveal="fade">
          <ClickSpark
            sparkColor="#f1ebe0"
            sparkCount={7}
            sparkSize={8}
            sparkRadius={22}
            shape="line"
            style={{ display: 'inline-block', width: 'auto', height: 'auto' }}
          >
            <TextLink
              variant="large"
              sweep
              className="site-footer__mail"
              href={`mailto:${site.email}`}
              onClick={copyEmail}
              draggable="false"
            >
              {site.email}
            </TextLink>
          </ClickSpark>
        </div>
        <p className="site-footer__tagline" data-reveal="lines">
          Full-stack developer
          <br />
          with taste.
        </p>
      </div>

      <div className="site-footer__word" aria-hidden="true">
        <span className="site-footer__word-inner">
          {LOGO_TEXT.split('').map((ch, i) => (
            <span key={i} className="site-footer__char" style={{ '--i': i }}>
              {ch}
            </span>
          ))}
        </span>
      </div>

      {copied &&
        typeof document !== 'undefined' &&
        createPortal(
          <SwipeToast
            key={copyToastKey}
            open={copied}
            onClose={() => setCopied(false)}
            title="Email copied"
            description={site.email}
            background="#f1ebe0"
            color="#0c0c0b"
            fuseColor="rgb(12 12 11 / 0.45)"
            width={320}
            radius={3}
            duration={2600}
            closeButton
            className="toast-linen"
          />,
          document.body
        )}
    </footer>
  )
}

/** Fallback for browsers/contexts where the async Clipboard API is blocked. */
function legacyCopy(text) {
  const ta = document.createElement('textarea')
  ta.value = text
  ta.setAttribute('readonly', '')
  ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0;pointer-events:none'
  document.body.appendChild(ta)
  ta.select()
  let ok = false
  try {
    ok = document.execCommand('copy')
  } catch {
    ok = false
  }
  ta.remove()
  window.getSelection?.().removeAllRanges()
  return ok
}
