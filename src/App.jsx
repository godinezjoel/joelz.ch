import { useEffect } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { initSmoothScroll, lenis, ScrollTrigger } from './lib/smoothScroll.js'
import Nav from './sections/Nav.jsx'
import Home from './pages/Home.jsx'
import AboutMe from './pages/AboutMe.jsx'
import MotionBlurDefs from './components/MotionBlurDefs.jsx'
import ContactDrawer from './components/ContactDrawer.jsx'
import CustomCursor from './components/CustomCursor.jsx'

function App() {
  const { pathname, hash } = useLocation()

  useEffect(() => initSmoothScroll(), [])

  useEffect(() => {
    if (!hash) {
      if (lenis) lenis.scrollTo(0, { immediate: true })
      else window.scrollTo(0, 0)
    }
    const raf = requestAnimationFrame(() => {
      lenis?.resize()
      ScrollTrigger.refresh()
    })
    return () => cancelAnimationFrame(raf)
  }, [pathname, hash])

  return (
    <>
      <CustomCursor />
      <MotionBlurDefs />
      <a href="#main" className="skip-link">Skip to content</a>
      <Nav />
      <ContactDrawer />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/about" element={<AboutMe />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  )
}

export default App
