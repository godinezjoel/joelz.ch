import { Fragment, useLayoutEffect, useRef, useState } from 'react'
import './Marquee.css'

function Asterisk({ className }) {
  return (
    <svg className={className} viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
      <g transform="translate(50 50)">
        <rect x="-10" y="-35" width="20" height="70" rx="3" ry="3" />
        <rect x="-10" y="-35" width="20" height="70" rx="3" ry="3" transform="rotate(60)" />
        <rect x="-10" y="-35" width="20" height="70" rx="3" ry="3" transform="rotate(120)" />
      </g>
    </svg>
  )
}

const defaultItems = [
  'WEBSITE DEVELOPMENT',
  'DESIGN',
  'APP DEVELOPMENT',
  'CLEAN CODE',
  'UI/UX',
]

const PIXELS_PER_SECOND = 60

function MarqueeSet({ items }) {
  return (
    <span className="marquee-set">
      {items.map((item, i) => (
        <Fragment key={i}>
          <span className="marquee-text">{item}</span>
          <Asterisk className="marquee-icon" />
        </Fragment>
      ))}
    </span>
  )
}

function Marquee({ items = defaultItems }) {
  const trackRef = useRef(null)
  const [distance, setDistance] = useState(0)
  const [copies, setCopies] = useState(2)

  useLayoutEffect(() => {
    const measure = () => {
      const sets = trackRef.current?.children
      if (!sets || sets.length < 2) return
      // offsetLeft is unaffected by the track's transform, and the delta
      // between two consecutive sets already includes the flex gap between
      // them — so translating by exactly this distance repeats seamlessly,
      // with the same gap at the loop seam as everywhere else.
      const period = sets[1].offsetLeft - sets[0].offsetLeft
      if (!period) return
      setDistance(period)
      // Always render enough duplicate sets to cover at least two full
      // viewport widths, so the loop never runs out of content.
      setCopies(Math.max(2, Math.ceil((window.innerWidth * 2) / period) + 1))
    }

    measure()
    window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
  }, [items])

  return (
    <div className="marquee">
      <div
        ref={trackRef}
        className="marquee-track"
        style={{
          '--marquee-distance': `${distance}px`,
          '--marquee-duration': `${distance > 0 ? distance / PIXELS_PER_SECOND : 20}s`,
        }}
      >
        {Array.from({ length: copies }, (_, i) => (
          <MarqueeSet key={i} items={items} />
        ))}
      </div>
    </div>
  )
}

export default Marquee
