import { useEffect, useRef } from 'react'
import { gsap } from 'gsap'
import SketchUnderline from './SketchUnderline.jsx'
import { setUnderlineOrigin } from './underlineOrigin.js'
import './Turntable.css'

const GROOVES = [26, 36, 46, 56, 66, 76, 86]

/**
 * A small record player. Click the deck to drop the needle: the record spins
 * up, the tonearm swings onto it, and the track plays through Spotify's
 * embed (see useSpotifyPlayer). The arrows swap the record.
 */
export default function Turntable({ player, records }) {
  const { record, index, playing, status, toggle, next, prev, preload } = player
  const recordRef = useRef(null)
  const spinRef = useRef(null)

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduced || !recordRef.current) return
    const tw = gsap.to(recordRef.current, {
      rotation: 360,
      svgOrigin: '120 110',
      duration: 1.8,
      ease: 'none',
      repeat: -1,
      paused: true,
    })
    tw.timeScale(0)
    spinRef.current = tw
    return () => {
      gsap.killTweensOf(tw)
      tw.kill()
      spinRef.current = null
    }
  }, [])

  useEffect(() => {
    const tw = spinRef.current
    if (!tw) return
    gsap.killTweensOf(tw, 'timeScale')
    if (playing) {
      tw.play()
      gsap.to(tw, { timeScale: 1, duration: 1.5, ease: 'power2.in' })
    } else {
      gsap.to(tw, {
        timeScale: 0,
        duration: 1.8,
        ease: 'power2.out',
        onComplete: () => tw.pause(),
      })
    }
  }, [playing])

  const labelPath = `${record.artist} · ${record.title} · `.toUpperCase()
  const statusText =
    status === 'loading'
      ? 'Warming up…'
      : status === 'error'
        ? "Couldn't reach Spotify"
        : status === 'tap'
          ? 'Tap the deck again to play'
          : playing
            ? 'Now spinning'
            : 'Drop the needle'

  return (
    <div className={`tt${playing ? ' is-playing' : ''}`}>
      <button
        type="button"
        className="tt__deck"
        onClick={toggle}
        onPointerEnter={preload}
        onFocus={preload}
        aria-pressed={playing}
        aria-label={`${playing ? 'Pause' : 'Play'} ${record.title} by ${record.artist}`}
      >
        <svg viewBox="0 0 300 220" aria-hidden="true" focusable="false">
          <rect className="tt__plinth" x="2" y="2" width="296" height="216" rx="10" />
          <circle className="tt__platter" cx="120" cy="110" r="100" />

          <g ref={recordRef}>
            <circle className="tt__vinyl" cx="120" cy="110" r="92" />
            {GROOVES.map((r) => (
              <circle key={r} className="tt__groove" cx="120" cy="110" r={r} />
            ))}
            <path className="tt__sheen" d="M120 110 L120 18 A92 92 0 0 1 185 45 Z" />
            <path className="tt__sheen" d="M120 110 L120 202 A92 92 0 0 1 55 175 Z" />
            <circle className="tt__label" cx="120" cy="110" r="29" />
            <defs>
              <path id="tt-label-arc" d="M120 110 m-21 0 a21 21 0 1 1 42 0 a21 21 0 1 1 -42 0" />
            </defs>
            <text className="tt__label-text">
              <textPath href="#tt-label-arc" startOffset="0">
                {labelPath}
              </textPath>
            </text>
          </g>
          <circle className="tt__spindle" cx="120" cy="110" r="3" />

          <circle className="tt__knob" cx="262" cy="190" r="10" />
          <text className="tt__knob-text" x="262" y="193.5" textAnchor="middle">
            33
          </text>

          <g className="tt__arm">
            <rect className="tt__counter" x="254" y="14" width="16" height="12" rx="2" />
            <line className="tt__rod" x1="262" y1="38" x2="166" y2="148" />
            <line className="tt__head" x1="170" y1="143" x2="161" y2="154" />
            <circle className="tt__pivot" cx="262" cy="38" r="12" />
            <circle className="tt__pivot-dot" cx="262" cy="38" r="3.5" />
          </g>
        </svg>
      </button>

      <div className="tt__info">
        <p className="tt__status">{statusText}</p>
        <p className="tt__title">{record.title}</p>
        <p className="tt__artist">{record.artist}</p>
        <div className="tt__controls">
          <button
            type="button"
            className="tt__step"
            onClick={prev}
            onPointerEnter={setUnderlineOrigin}
            onPointerLeave={setUnderlineOrigin}
            aria-label="Previous record"
          >
            Prev
            <SketchUnderline />
          </button>
          <span className="tt__count" aria-hidden="true">
            {String(index + 1).padStart(2, '0')} / {String(records.length).padStart(2, '0')}
          </span>
          <button
            type="button"
            className="tt__step"
            onClick={next}
            onPointerEnter={setUnderlineOrigin}
            onPointerLeave={setUnderlineOrigin}
            aria-label="Next record"
          >
            Next
            <SketchUnderline />
          </button>
        </div>
      </div>
    </div>
  )
}
