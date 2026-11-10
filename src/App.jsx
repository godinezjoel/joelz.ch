import { useEffect } from 'react'
import { initSmoothScroll } from './lib/smoothScroll.js'
import Nav from './sections/Nav.jsx'
import Hero from './sections/Hero.jsx'
import Projects from './sections/Projects.jsx'
import About from './sections/About.jsx'
import Contact from './sections/Contact.jsx'
import SkiLine from './components/SkiLine.jsx'
import AltitudeMeter from './components/AltitudeMeter.jsx'

function App() {
  useEffect(() => initSmoothScroll(), [])

  return (
    <>
      <a href="#main" className="skip-link">Skip to content</a>
      <Nav />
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

export default App
