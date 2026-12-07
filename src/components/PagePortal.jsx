import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { gsap } from 'gsap'
import { scrollToY } from '../lib/smoothScroll.js'

const PortalContext = createContext({ go: () => {} })
export const usePortal = () => useContext(PortalContext)

const prefersReduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * Route transitions for the whole site: a black ink circle swells from the
 * click point until it covers the screen, the route swaps underneath, and the
 * circle then opens again (the same move the 404 page uses to send you home).
 *
 * On a hard load or reload (no intro) the page starts covered and the circle
 * opens from the centre. `onReveal` fires the moment it starts to open, so the
 * page can begin its own entrance in sync.
 */
export function PagePortal({ children, revealOnLoad = false, onReveal }) {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const portalRef = useRef(null)
  const busy = useRef(false)
  const pathRef = useRef(pathname)
  const onRevealRef = useRef(onReveal)

  useEffect(() => {
    pathRef.current = pathname
    onRevealRef.current = onReveal
  })

  const cover = useCallback((cx, cy) => {
    const portal = portalRef.current
    const { innerWidth: w, innerHeight: h } = window
    const size = Math.hypot(Math.max(cx, w - cx), Math.max(cy, h - cy)) * 2 * 1.08
    gsap.killTweensOf(portal)
    gsap.set(portal, {
      display: 'block',
      left: cx,
      top: cy,
      width: size,
      height: size,
      xPercent: -50,
      yPercent: -50,
    })
  }, [])

  // Reload / hard load: begin covered, then open from the centre.
  useLayoutEffect(() => {
    const portal = portalRef.current
    if (!revealOnLoad || prefersReduced() || !portal) {
      onRevealRef.current?.()
      return
    }
    cover(window.innerWidth / 2, window.innerHeight / 2)
    gsap.set(portal, { scale: 1 })
    const tl = gsap.timeline({ onComplete: () => gsap.set(portal, { display: 'none' }) })
    tl.call(() => onRevealRef.current?.(), null, 0.16).to(
      portal,
      { scale: 0, duration: 0.65, ease: 'expo.inOut' },
      0.16
    )
    return () => {
      tl.kill()
    }
  }, [cover, revealOnLoad])

  const go = useCallback(
    (to, origin) => {
      if (busy.current) return
      const [rawPath, hash = ''] = to.split('#')
      const targetPath = rawPath || pathRef.current

      // Same page: just glide (to the anchor if there is one)
      if (targetPath === pathRef.current) {
        const el = hash ? document.getElementById(hash) : null
        scrollToY(el ? el.getBoundingClientRect().top + window.scrollY : 0)
        return
      }

      const portal = portalRef.current
      if (prefersReduced() || !portal) {
        navigate(to)
        return
      }

      busy.current = true
      cover(origin?.x ?? window.innerWidth / 2, origin?.y ?? window.innerHeight / 2)
      gsap.set(portal, { scale: 0 })
      gsap
        .timeline({
          onComplete: () => {
            gsap.set(portal, { display: 'none' })
            busy.current = false
          },
        })
        .to(portal, {
          scale: 1,
          duration: 0.38,
          ease: 'expo.inOut',
          onComplete: () => navigate(to),
        })
        .to(portal, { scale: 0, duration: 0.42, ease: 'expo.inOut' }, '+=0.06')
    },
    [cover, navigate]
  )

  const value = useMemo(() => ({ go }), [go])

  return (
    <PortalContext.Provider value={value}>
      {children}
      <div ref={portalRef} className="route-portal" aria-hidden="true" />
    </PortalContext.Provider>
  )
}

/** A router Link that plays the ink-circle transition from where it was clicked. */
export function PortalLink({ to, onClick, children, ...rest }) {
  const { go } = usePortal()
  const handle = (e) => {
    onClick?.(e)
    if (e.defaultPrevented || e.button !== 0) return
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || rest.target === '_blank') return
    e.preventDefault()
    const r = e.currentTarget.getBoundingClientRect()
    const origin =
      e.detail === 0
        ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } // keyboard activation
        : { x: e.clientX, y: e.clientY }
    go(to, origin)
  }
  return (
    <Link to={to} onClick={handle} {...rest}>
      {children}
    </Link>
  )
}
