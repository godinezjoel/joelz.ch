import { useEffect, useState } from 'react'
import Counter from './reactbits/Counter.jsx'

const fmt = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Europe/Zurich', // Bern's timezone; handles CET/CEST automatically
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hour12: false,
  timeZoneName: 'short',
})

function readBernTime() {
  const parts = Object.fromEntries(fmt.formatToParts(new Date()).map((p) => [p.type, p.value]))
  return {
    h: Number(parts.hour),
    m: Number(parts.minute),
    s: Number(parts.second),
    time: `${parts.hour}:${parts.minute}:${parts.second}`,
    zone: parts.timeZoneName,
  }
}

/** Live local time in Bern with odometer-style rolling digits. */
export default function LocalTime({ className = '' }) {
  const [now, setNow] = useState(readBernTime)

  useEffect(() => {
    let id
    // tick exactly on the second boundary
    const tick = () => {
      setNow(readBernTime())
      id = setTimeout(tick, 1000 - (Date.now() % 1000))
    }
    id = setTimeout(tick, 1000 - (Date.now() % 1000))
    return () => clearTimeout(id)
  }, [])

  const slotProps = {
    minDigits: 2,
    duration: 0.35,
    bounce: 0.08,
    motionBlur: false,
    intro: false,
    fade: 0.18,
    fontSize: 'inherit',
    tabular: true,
  }

  return (
    <time className={`local-time${className ? ` ${className}` : ''}`} dateTime={now.time}>
      <span className="sr-only">
        {now.time} {now.zone}
      </span>
      <span className="local-time__digits" aria-hidden="true">
        <Counter value={now.h} {...slotProps} />
        <span className="local-time__sep">:</span>
        <Counter value={now.m} {...slotProps} />
        <span className="local-time__sep">:</span>
        <Counter value={now.s} {...slotProps} />
      </span>{' '}
      <span className="local-time__zone" aria-hidden="true">
        {now.zone}
      </span>
    </time>
  )
}
