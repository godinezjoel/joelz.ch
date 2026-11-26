import { useEffect, useRef, useState } from 'react'
import { gsap, lenis, prefersReducedMotion } from '../lib/smoothScroll.js'
import ZineBarcode from './ZineBarcode.jsx'
import './ProjectModal.css'

/** Full-screen project preview drawer/modal with keyboard & prev/next navigation. */
export default function ProjectModal({ project, projects, onClose, onSelect }) {
  const panelRef = useRef(null)
  const backdropRef = useRef(null)
  const closeBtnRef = useRef(null)
  const [imgFailed, setImgFailed] = useState(false)

  const isOpen = Boolean(project)

  useEffect(() => {
    setImgFailed(false)
  }, [project?.id])

  useEffect(() => {
    if (!isOpen) return

    lenis?.stop()
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    closeBtnRef.current?.focus({ preventScroll: true })

    let ctx
    if (!prefersReducedMotion() && panelRef.current && backdropRef.current) {
      ctx = gsap.context(() => {
        gsap.fromTo(
          backdropRef.current,
          { opacity: 0 },
          { opacity: 1, duration: 0.35, ease: 'power2.out' }
        )
        gsap.fromTo(
          panelRef.current,
          { y: 28, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.45, ease: 'expo.out' }
        )
      })
    }

    return () => {
      ctx?.revert()
      document.body.style.overflow = prevOverflow
      lenis?.start()
    }
  }, [isOpen])

  useEffect(() => {
    if (!project) return
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose()
      } else if (e.key === 'ArrowRight' && projects.length > 1) {
        const idx = projects.findIndex((p) => p.id === project.id)
        onSelect(projects[(idx + 1) % projects.length])
      } else if (e.key === 'ArrowLeft' && projects.length > 1) {
        const idx = projects.findIndex((p) => p.id === project.id)
        onSelect(projects[(idx - 1 + projects.length) % projects.length])
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [project?.id, projects, onClose, onSelect])

  if (!project) return null

  const idx = projects.findIndex((p) => p.id === project.id)
  const prevProject = projects[(idx - 1 + projects.length) % projects.length]
  const nextProject = projects[(idx + 1) % projects.length]
  const pad = (n) => String(n).padStart(2, '0')
  const hasLinks = Boolean(project.liveUrl || project.repoUrl)
  const dropLabel = `${project.id}/${pad(projects.length)}`
  const status = project.liveUrl ? 'Live' : 'Source only'
  const tickerItems = [
    'JOELZ® Archive',
    `Drop ${dropLabel}`,
    project.title,
    project.kind,
    `Season ${project.year}`,
    'Made in Bern',
  ]
  const tickerRun = (key) => (
    <span className="pmodal__ticker-run" key={key}>
      {tickerItems.map((t, i) => (
        <span key={i}>
          {t}
          <span className="pmodal__ticker-star">✦</span>
        </span>
      ))}
    </span>
  )

  return (
    <div
      className="pmodal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pmodal-title"
    >
      <div
        ref={backdropRef}
        className="pmodal__backdrop"
        onClick={onClose}
        aria-hidden="true"
      />

      <div
        ref={panelRef}
        className={`pmodal__panel pmodal__panel--${project.accent}`}
        data-lenis-prevent
      >
        <header className="pmodal__head">
          <div className="pmodal__ticker" aria-hidden="true">
            <div className="pmodal__ticker-track">
              {tickerRun('a')}
              {tickerRun('b')}
            </div>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            className="btn btn--sm btn--on-dark pmodal__close"
            onClick={onClose}
            aria-label="Close project preview"
          >
            Close <span aria-hidden="true">×</span>
          </button>
        </header>

        <div className="pmodal__body">
          {/* Studio stage: the screenshot shot like a product on a coloured backdrop */}
          <div className="pmodal__stage">
            <span className="pmodal__bignum" aria-hidden="true">{project.id}</span>

            <span className="pmodal__corner pmodal__corner--tl" aria-hidden="true">
              JOELZ® / Archive
            </span>
            <span className="pmodal__corner pmodal__corner--tr" aria-hidden="true">
              Fig. {project.id}
            </span>
            {project.coords && (
              <span className="pmodal__corner pmodal__corner--br" aria-hidden="true">
                {project.coords}
              </span>
            )}

            <figure
              className={`pmodal__print${project.fit === 'contain' ? ' pmodal__print--contain' : ''}`}
              style={project.ratio ? { '--ratio': project.ratio } : undefined}
            >
              {!imgFailed && (
                <img
                  className="pmodal__img"
                  src={project.image}
                  alt={`${project.title} preview`}
                  onError={() => setImgFailed(true)}
                />
              )}
              <span className="pmodal__sticker" aria-hidden="true">
                <small>Drop</small>
                {dropLabel}
              </span>
            </figure>
          </div>

          {/* Product listing */}
          <div className="pmodal__info">
            <p className="pmodal__eyebrow">
              <span>JOELZ® Archive</span>
              <span>Drop {dropLabel}</span>
            </p>

            <h3 id="pmodal-title" className="pmodal__title">{project.title}</h3>

            <div className="pmodal__price-row">
              <span className="pmodal__kind">
                {project.kind} — {project.year}
              </span>
              <span className={`pmodal__status${project.liveUrl ? ' is-live' : ''}`}>
                <span className="pmodal__status-dot" aria-hidden="true" />
                {status}
              </span>
            </div>

            <p className="pmodal__summary">
              {project.details || project.summary}
            </p>

            <div className="pmodal__sizes">
              <span className="pmodal__label">Built with</span>
              <ul className="pmodal__stack" aria-label="Tech stack">
                {project.stack.map((tech) => (
                  <li key={tech}>{tech}</li>
                ))}
              </ul>
            </div>

            <div className="pmodal__actions">
              {project.liveUrl && (
                <a
                  href={project.liveUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn--solid btn--lg pmodal__btn"
                >
                  Visit live site <span aria-hidden="true">↗</span>
                </a>
              )}
              {project.repoUrl && (
                <a
                  href={project.repoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`btn btn--lg pmodal__btn${project.liveUrl ? '' : ' btn--solid'}`}
                >
                  Source code <span aria-hidden="true">↗</span>
                </a>
              )}
              {!hasLinks && (
                <p className="pmodal__pending">Links available on request</p>
              )}
            </div>

            {Array.isArray(project.highlights) && project.highlights.length > 0 && (
              <div className="pmodal__details">
                <span className="pmodal__label">Product details</span>
                <ul className="pmodal__highlights">
                  {project.highlights.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* Garment care label */}
            <div className="pmodal__care">
              <dl className="pmodal__care-rows">
                <div><dt>Type</dt><dd>{project.kind}</dd></div>
                <div><dt>Season</dt><dd>{project.year}</dd></div>
                <div><dt>Material</dt><dd>100% hand-built code</dd></div>
                <div><dt>Made in</dt><dd>Bern, CH</dd></div>
                <div><dt>Care</dt><dd>Do not deploy on Fridays</dd></div>
              </dl>
              <ZineBarcode
                className="pmodal__barcode"
                code={`JOELZ-${project.id}-${project.year}`}
                label={`JOELZ-${project.id}-${project.year}`}
              />
            </div>
          </div>
        </div>

        <footer className="pmodal__foot">
          <button
            type="button"
            className="btn btn--sm btn--quiet pmodal__nav"
            onClick={() => onSelect(prevProject)}
          >
            <span aria-hidden="true">←</span>
            <span className="pmodal__nav-label">Prev drop</span>
            {prevProject.id} {prevProject.title}
          </button>
          <span className="pmodal__count" aria-hidden="true">{dropLabel}</span>
          <button
            type="button"
            className="btn btn--sm btn--quiet pmodal__nav"
            onClick={() => onSelect(nextProject)}
          >
            <span className="pmodal__nav-label">Next drop</span>
            {nextProject.id} {nextProject.title}
            <span aria-hidden="true">→</span>
          </button>
        </footer>
      </div>
    </div>
  )
}
