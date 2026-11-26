import { useEffect, useState, useRef } from 'react'
import { gsap, ScrollTrigger, lenis } from '../lib/smoothScroll.js'
import './AltitudeMeter.css'

const SECTIONS = [
  { id: 'top', label: 'PEAK' },
  { id: 'work', label: 'WORK' },
  { id: 'about', label: 'ABOUT' },
  { id: 'contact', label: 'BASE' },
]

const PEAK_ALTITUDE = 3967 // Eiger summit elevation in meters (Grindelwald)

export default function AltitudeMeter() {
  const [altitude, setAltitude] = useState(PEAK_ALTITUDE)
  const [currentSection, setCurrentSection] = useState('PEAK')
  const [runNumber, setRunNumber] = useState(1)
  const [isOverDark, setIsOverDark] = useState(false)
  const [isAtBottom, setIsAtBottom] = useState(false)
  const meterRef = useRef(null)
  const trackRef = useRef(null)

  // Sync run number when SkiLine changes runs
  useEffect(() => {
    const onRun = (e) => {
      if (e.detail?.run) setRunNumber(e.detail.run)
    }
    window.addEventListener('skiline:run-changed', onRun)
    return () => window.removeEventListener('skiline:run-changed', onRun)
  }, [])

  const handleReroll = () => {
    const nextRun = runNumber + 1
    setRunNumber(nextRun)
    if (lenis) {
      lenis.scrollTo(0, { duration: 1.25 })
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
    window.dispatchEvent(
      new CustomEvent('skiline:reroll', {
        detail: { seed: Math.floor(Math.random() * 900000 + 10000) },
      })
    )
  }

  useEffect(() => {
    const syncProgress = (prog) => {
      trackRef.current?.style.setProperty('--progress', prog.toFixed(6))
      const currentAlt = Math.round(PEAK_ALTITUDE - prog * PEAK_ALTITUDE)
      setAltitude(currentAlt)
      setIsAtBottom(prog >= 0.88)
    }

    // 1. Overall scroll tracking for altitude & track bar
    const mainTrigger = ScrollTrigger.create({
      start: 'top top',
      end: 'bottom bottom',
      onUpdate: (self) => syncProgress(self.progress),
      onRefresh: (self) => syncProgress(self.progress),
    })
    syncProgress(mainTrigger.progress)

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
      aria-label="Altitude HUD"
    >
      <div className="altitude-hud__stats">
        <span className="altitude-hud__alt">{altitude} m</span>
        <span className="altitude-hud__section">{currentSection}</span>
        <button
          type="button"
          className={`btn btn--xs altitude-hud__reroll ${isAtBottom || isOverDark ? 'is-visible' : ''}`}
          onClick={handleReroll}
          tabIndex={isAtBottom || isOverDark ? 0 : -1}
          title="Back to peak & carve a fresh line"
          aria-label={`Back to top and carve fresh ski line, currently on run ${runNumber}`}
        >
          RUN {String(runNumber).padStart(2, '0')} ⟳
        </button>
      </div>

      <div ref={trackRef} className="altitude-hud__track" role="presentation" aria-hidden="true">
        <div className="altitude-hud__bar" />
        <div className="altitude-hud__marker" />
      </div>

      <div className="altitude-hud__coords" aria-hidden="true">46.6606° N</div>
    </aside>
  )
}
