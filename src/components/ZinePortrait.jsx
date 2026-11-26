import { useRef, useState } from 'react'
import { prefersReducedMotion } from '../lib/smoothScroll.js'
import './ZinePortrait.css'

/**
 * Two-layer interactive zine portrait:
 * - Top layer: dithered ski gear (helmet / goggles / mask)
 * - Bottom layer: Lamine-style dithered face cutout + yellow Krait backdrop + marker doodles
 * Hover peels away the ski layer with a cursor-tracked radial lens; click/tap/keyboard toggles full reveal.
 */
export default function ZinePortrait({
  skiImage,
  faceImage,
  backdropWord = 'JOEL',
  editionTag = 'STAR BOY · 2847M',
  alt = 'Interactive two-layer portrait',
}) {
  const btnRef = useRef(null)
  const [revealed, setRevealed] = useState(false)
  const [peeking, setPeeking] = useState(false)
  const [faceError, setFaceError] = useState(false)

  const handlePointerMove = (e) => {
    if (revealed || !btnRef.current) return
    if (!prefersReducedMotion()) {
      const rect = btnRef.current.getBoundingClientRect()
      const x = ((e.clientX - rect.left) / rect.width) * 100
      const y = ((e.clientY - rect.top) / rect.height) * 100
      btnRef.current.style.setProperty('--mx', `${x.toFixed(2)}%`)
      btnRef.current.style.setProperty('--my', `${y.toFixed(2)}%`)
    }
    if (!peeking) setPeeking(true)
  }

  const handlePointerLeave = () => {
    setPeeking(false)
  }

  const toggleReveal = () => {
    setRevealed((prev) => !prev)
  }

  const showDoodles = revealed || peeking

  return (
    <button
      ref={btnRef}
      type="button"
      className={`about__frame zportrait ${peeking ? 'is-peeking' : ''} ${revealed ? 'is-revealed' : ''}`.trim()}
      aria-pressed={revealed}
      aria-label={`${alt}. ${revealed ? 'Showing unmasked portrait. Activate to put ski gear back on.' : 'Activate to reveal face portrait.'}`}
      onPointerEnter={handlePointerMove}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onClick={toggleReveal}
    >
      {/* LAYER 1 (Underneath): Cobalt + Neymar-yellow Krait poster + face cutout + marker doodles */}
      <div className="zportrait__under" aria-hidden="true">
        <span className="zportrait__backdrop-word">{backdropWord}</span>

        <div className="zportrait__face-wrap">
          {faceImage && !faceError ? (
            <img
              src={faceImage}
              alt=""
              className="zportrait__face-canvas"
              loading="lazy"
              decoding="async"
              onError={() => setFaceError(true)}
            />
          ) : (
            <svg className="zportrait__placeholder" viewBox="0 0 320 400" fill="none">
              {/* Stylized halftone head silhouette placeholder until /images/about-face.png is added */}
              <defs>
                <pattern id="zportrait-dots" width="6" height="6" patternUnits="userSpaceOnUse">
                  <circle cx="2" cy="2" r="1.35" fill="#0d0d10" />
                </pattern>
              </defs>
              <path
                d="M160 88c-44 0-76 34-76 86 0 54 34 98 76 98s76-44 76-98c0-52-32-86-76-86Z"
                fill="var(--snow)"
              />
              <path
                d="M160 88c-44 0-76 34-76 86 0 54 34 98 76 98s76-44 76-98c0-52-32-86-76-86Z"
                fill="url(#zportrait-dots)"
                opacity="0.38"
              />
              {/* Hair texture */}
              <path
                d="M84 150c-6-42 26-76 76-76s82 34 76 76c-12-22-36-32-76-32s-64 10-76 32Z"
                fill="#0d0d10"
              />
              {/* Eyes + smile */}
              <ellipse cx="132" cy="176" rx="10" ry="6" fill="#0d0d10" />
              <ellipse cx="188" cy="176" rx="10" ry="6" fill="#0d0d10" />
              <path
                d="M130 218c16 14 44 14 60 0"
                stroke="#0d0d10"
                strokeWidth="5"
                strokeLinecap="round"
              />
              {/* Shoulders */}
              <path
                d="M60 398c8-64 46-96 100-96s92 32 100 96H60Z"
                fill="#0d0d10"
              />
            </svg>
          )}
        </div>

        {/* Minimal streetwear SVG marker doodles (crown + eye star + frame) */}
        <svg
          className={`zportrait__doodles ${showDoodles ? 'is-active' : ''}`}
          viewBox="0 0 320 400"
          fill="none"
        >
          <defs>
            <filter id="zine-crayon" x="-10%" y="-10%" width="120%" height="120%">
              <feTurbulence type="fractalNoise" baseFrequency="0.08" numOctaves="2" result="noise" />
              <feDisplacementMap in="SourceGraphic" in2="noise" scale="2.4" />
            </filter>
          </defs>

          <g filter="url(#zine-crayon)">
            {/* Tilted orange crown above hair */}
            <path
              className="zportrait__stroke zportrait__stroke--crown"
              d="M126 68 L136 36 L156 54 L176 26 L192 54 L214 38 L216 70 Z"
              stroke="#ff5a1f"
              strokeWidth="4.5"
              strokeLinejoin="round"
              strokeLinecap="round"
            />
            <ellipse
              className="zportrait__stroke zportrait__stroke--halo"
              cx="171"
              cy="75"
              rx="42"
              ry="9"
              transform="rotate(-4 171 75)"
              stroke="#ff5a1f"
              strokeWidth="3.5"
              strokeLinecap="round"
            />

            {/* Cutout box + yellow star around eye (Lamine / Kevin Langue homage) */}
            <rect
              className="zportrait__stroke zportrait__stroke--box"
              x="105"
              y="150"
              width="52"
              height="44"
              transform="rotate(-5 131 172)"
              stroke="var(--snow)"
              strokeWidth="2.5"
            />
            <path
              className="zportrait__stroke zportrait__stroke--star"
              d="M132 142 L139 162 L161 163 L144 176 L150 197 L132 185 L114 197 L120 176 L103 163 L125 162 Z"
              stroke="#e8c426"
              strokeWidth="4"
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          </g>
        </svg>

        <span className="zportrait__badge mono">{editionTag}</span>
      </div>

      {/* LAYER 2 (Top): Ski-gear layer, masked out by hover lens / click reveal */}
      <div className="zportrait__over" aria-hidden="true">
        <div className="zportrait__over-inner about__img">
          <img
            src={skiImage}
            alt=""
            className="zportrait__ski-canvas"
            loading="lazy"
            decoding="async"
          />
        </div>
      </div>

      {/* Corner UI telemetry */}
      <span className="zportrait__hint mono" aria-hidden="true">
        {revealed ? 'Under the goggles · Reset' : 'Hover / Click to unmask'}
      </span>
    </button>
  )
}
