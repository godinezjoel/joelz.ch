import { useCallback, useEffect, useRef, useState } from 'react'
import { Route, Routes, useLocation } from 'react-router-dom'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import BackgroundGrain from './components/BackgroundGrain.jsx'
import Header from './components/Header.jsx'
import Hero from './components/Hero.jsx'
import AboutIntro from './components/AboutIntro.jsx'
import SelectedWork from './components/SelectedWork.jsx'
import Intro, { shouldPlayIntro } from './components/Intro.jsx'
import ContactDrawer from './components/ContactDrawer.jsx'
import Footer from './components/Footer.jsx'
import SquareCursor from './components/SquareCursor.jsx'
import { PagePortal } from './components/PagePortal.jsx'
import GradualBlur from './components/reactbits/GradualBlur.jsx'
import AboutPage from './pages/AboutPage.jsx'
import NotFoundPage from './pages/NotFoundPage.jsx'
import { scrollToY } from './lib/smoothScroll.js'

const PAGE_TITLES = {
  '/': 'Joel Godinez',
  '/about': 'About · Joel Godinez',
}

export default function App() {
  const { pathname, hash } = useLocation()
  const showFooter = pathname === '/' || pathname === '/about'
  // The opening intro plays once per tab; every other hard load gets the short
  // circle-open instead (see PagePortal).
  const playsIntro = useRef(shouldPlayIntro()).current
  const [introDone, setIntroDone] = useState(!playsIntro)
  const [revealed, setRevealed] = useState(playsIntro)
  const [contactOpen, setContactOpen] = useState(false)
  const handleIntroDone = useCallback(() => setIntroDone(true), [])
  const handleReveal = useCallback(() => setRevealed(true), [])
  const openContact = useCallback(() => setContactOpen(true), [])
  const closeContact = useCallback(() => setContactOpen(false), [])
  const pageReady = introDone && revealed

  // New page: jump to top (or scroll to #hash target if navigating to an anchor
  // like /#work from another page), then let ScrollTrigger re-measure.
  useEffect(() => {
    scrollToY(0, { immediate: true })
    window.scrollTo(0, 0)
    const id = requestAnimationFrame(() => {
      ScrollTrigger.refresh()
      if (hash && hash !== '#contact') {
        const target = document.getElementById(hash.slice(1))
        if (target) scrollToY(target.getBoundingClientRect().top + window.scrollY, { duration: 1.2 })
      }
    })
    return () => cancelAnimationFrame(id)
  }, [pathname, hash])

  // Tab title per page (unknown addresses get the 404 title)
  useEffect(() => {
    document.title = PAGE_TITLES[pathname] ?? 'Page not found · Joel Godinez'
  }, [pathname])

  useEffect(() => {
    if (introDone) document.documentElement.classList.remove('intro-pending')
  }, [introDone])

  // Any element can open the form: a #contact link or a `joelz:open-contact` event.
  useEffect(() => {
    const onEvent = () => setContactOpen(true)
    const onClick = (e) => {
      const link = e.target.closest?.('a[href="#contact"]')
      if (!link) return
      e.preventDefault()
      setContactOpen(true)
    }
    const onHash = () => {
      if (location.hash === '#contact') setContactOpen(true)
    }
    onHash()
    window.addEventListener('joelz:open-contact', onEvent)
    document.addEventListener('click', onClick)
    window.addEventListener('hashchange', onHash)
    return () => {
      window.removeEventListener('joelz:open-contact', onEvent)
      document.removeEventListener('click', onClick)
      window.removeEventListener('hashchange', onHash)
    }
  }, [])

  return (
    <PagePortal revealOnLoad={!playsIntro} onReveal={handleReveal}>
      <BackgroundGrain />
      <GradualBlur
        target="page"
        position="top"
        height="5.5rem"
        strength={0.85}
        layers={6}
        tint="transparent"
        autoHide
        zIndex={900}
      />
      <Header onContact={openContact} contactOpen={contactOpen} />
      <main className="site-main">
        <Routes>
          <Route
            path="/"
            element={
              <>
                <Hero ready={pageReady} />
                <AboutIntro />
                <SelectedWork />
              </>
            }
          />
          <Route path="/about" element={<AboutPage ready={pageReady} />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>
      {showFooter && <Footer />}
      <ContactDrawer open={contactOpen} onClose={closeContact} />
      {!introDone && <Intro onDone={handleIntroDone} />}
      <SquareCursor />
    </PagePortal>
  )
}
