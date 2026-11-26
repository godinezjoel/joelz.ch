import { useRef } from 'react'
import { gsap, prefersReducedMotion } from '../lib/smoothScroll.js'
import './ProjectCard.css'

/** A single project rendered as a release poster. Whole card opens the preview modal. */
export default function ProjectCard({ project, total, onSelect }) {
  const { id, title, kind, year, stack, summary, coords, image, accent } = project
  const pad = (n) => String(n).padStart(2, '0')
  const parallaxRef = useRef(null)
  const blurRef = useRef(null)
  const hoverStateRef = useRef({ blur: 0 })
  const filterId = `oakley-poster-blur-${id}`

  // Hide a missing image so the cobalt frame shows through
  const onError = (e) => {
    e.currentTarget.style.display = 'none'
  }

  // Smooth optical rack-focus reveal on hover/focus
  const triggerShutterSnap = () => {
    if (prefersReducedMotion()) return
    const inner = parallaxRef.current
    const blurNode = blurRef.current
    if (!inner || !blurNode || inner.dataset.entering === '1') return

    gsap.killTweensOf(hoverStateRef.current)
    const INITIAL_BLUR = 4
    hoverStateRef.current.blur = INITIAL_BLUR
    blurNode.setAttribute('stdDeviation', `${INITIAL_BLUR} ${INITIAL_BLUR}`)
    inner.style.filter = `url(#${filterId})`

    gsap.to(hoverStateRef.current, {
      blur: 0,
      duration: 0.85,
      ease: 'power2.out',
      onUpdate: () => {
        const b = hoverStateRef.current.blur.toFixed(2)
        blurNode.setAttribute('stdDeviation', `${b} ${b}`)
      },
      onComplete: () => {
        blurNode.setAttribute('stdDeviation', '0 0')
        inner.style.filter = ''
      },
    })
  }

  return (
    <button
      type="button"
      className={`poster poster--${accent}${project.fit === 'contain' ? ' poster--contain' : ''}`}
      aria-label={`${title} — ${kind}, ${year}. Preview project`}
      onClick={(e) => onSelect?.(project, e.currentTarget)}
      onPointerEnter={triggerShutterSnap}
      onFocus={triggerShutterSnap}
    >
      <svg
        width="0"
        height="0"
        aria-hidden="true"
        focusable="false"
        style={{ position: 'absolute', width: 0, height: 0, overflow: 'hidden', pointerEvents: 'none' }}
      >
        <defs>
          <filter
            id={filterId}
            x="-15%"
            y="-15%"
            width="130%"
            height="130%"
            colorInterpolationFilters="sRGB"
          >
            <feGaussianBlur
              ref={blurRef}
              className="poster__blur-node"
              in="SourceGraphic"
              stdDeviation="0 0"
              edgeMode="duplicate"
            />
          </filter>
        </defs>
      </svg>

      <div className="poster__frame" style={project.ratio ? { '--ratio': project.ratio } : undefined}>
        <div className="poster__parallax" ref={parallaxRef} data-blur-id={filterId}>
          <img
            className="poster__img"
            src={image}
            alt=""
            loading="lazy"
            decoding="async"
            onError={onError}
          />
        </div>

        {/* Poster furniture over the image */}
        <span className="poster__corner poster__corner--tl mono" aria-hidden="true">
          Drop {id}/{pad(total)}
        </span>
        <div className="poster__cta-group" aria-hidden="true">
          <span className="poster__cta mono">
            View project <span className="poster__arrow">→</span>
          </span>
          <span className="poster__stamp mono">{year} ED.</span>
        </div>
      </div>

      <div className="poster__body">
        <span className="poster__num poster__reveal" aria-hidden="true">{id}</span>
        <div className="poster__text">
          <h3 className="poster__title poster__reveal">{title}</h3>
          <p className="poster__meta mono poster__reveal">
            <span>{kind}</span>
            <span>{year}</span>
            <span>{stack.join(' / ')}</span>
          </p>
          <p className="poster__summary poster__reveal">{summary}</p>
        </div>
      </div>
    </button>
  )
}
