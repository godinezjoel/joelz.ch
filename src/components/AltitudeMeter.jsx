import { useEffect, useState, useRef } from 'react'
import { gsap, ScrollTrigger } from '../lib/smoothScroll.js'
import './AltitudeMeter.css'

const SECTIONS = [
  { id: 'top', label: 'PEAK' },
  { id: 'work', label: 'WORK' },
  { id: 'about', label: 'ABOUT' },
  { id: 'contact', label: 'BASE' },
]

export default function AltitudeMeter() {
  const [altitude, setAltitude] = useState(2847)
  const [currentSection, setCurrentSection] = useState('PEAK')
  const [progress, setProgress] = useState(0)
  const [isOverDark, setIsOverDark] = useState(false)
  const meterRef = useRef(null)

  useEffect(() => {
    // 1. Overall scroll tracking for altitude & track bar
    const mainTrigger = ScrollTrigger.create({
      start: 'top top',
      end: 'bottom bottom',
      onUpdate: (self) => {
        const prog = self.progress
        setProgress(prog)
        const currentAlt = Math.round(2847 - prog * 2847)
        setAltitude(currentAlt)
      },
    })

    // 2. Section detection for label
    const sectionTriggers = SECTIONS.map(({ id, label }) => {
      const el = document.getElementById(id)
      if (!el) return null
      return ScrollTrigger.create({
        trigger: el,
        start: 'top 50%',
        end: 'bottom 50%',
        onEnter: () => setCurrentSection(label),
        onEnterBack: () => setCurrentSection(label),
      })
    }).filter(Boolean)

    // 3. Dark section (#contact) detection for color contrast
    const contactEl = document.getElementById('contact')
    let darkTrigger = null
    if (contactEl) {
      darkTrigger = ScrollTrigger.create({
        trigger: contactEl,
        start: 'top 80%',
        end: 'bottom bottom',
        onToggle: (self) => setIsOverDark(self.isActive),
      })
    }

    return () => {
      mainTrigger.kill()
      sectionTriggers.forEach((t) => t.kill())
      if (darkTrigger) darkTrigger.kill()
    }
  }, [])

  return (
    <aside
      ref={meterRef}
      className={`altitude-hud mono ${isOverDark ? 'altitude-hud--dark' : ''}`}
      aria-hidden="true"
    >
      <div className="altitude-hud__stats">
        <span className="altitude-hud__alt">{altitude} m</span>
        <span className="altitude-hud__section">{currentSection}</span>
      </div>

      <div className="altitude-hud__track" role="presentation">
        <div
          className="altitude-hud__bar"
          style={{ transform: `scaleY(${Math.max(0.04, progress)})` }}
        />
        <div
          className="altitude-hud__marker"
          style={{ top: `${progress * 100}%` }}
        />
      </div>

      <div className="altitude-hud__coords">46.9480° N</div>
    </aside>
  )
}
