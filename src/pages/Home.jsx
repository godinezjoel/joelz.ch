import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import Hero from '../sections/Hero.jsx'
import Projects from '../sections/Projects.jsx'
import About from '../sections/About.jsx'
import Contact from '../sections/Contact.jsx'
import SkiLine from '../components/SkiLine.jsx'
import AltitudeMeter from '../components/AltitudeMeter.jsx'
import { lenis, ScrollTrigger } from '../lib/smoothScroll.js'

export default function Home() {
  const { hash } = useLocation()

  useEffect(() => {
    const raf = requestAnimationFrame(() => {
      lenis?.resize()
      ScrollTrigger.refresh()
    })
    if (!hash) return () => cancelAnimationFrame(raf)

    const id = hash.slice(1)
    const timer = setTimeout(() => {
      lenis?.resize()
      const target = document.getElementById(id)
      if (!target) return
      if (lenis) lenis.scrollTo(target, { duration: 1.4 })
      else target.scrollIntoView({ behavior: 'smooth' })
    }, 120)

    return () => {
      cancelAnimationFrame(raf)
      clearTimeout(timer)
    }
  }, [hash])

  return (
    <>
      <AltitudeMeter />
      <main id="main" style={{ position: 'relative' }}>
        <SkiLine />
        <Hero />
        <Projects />
        <About />
        <Contact />
      </main>
    </>
  )
}
