import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { gsap, ScrollTrigger, prefersReducedMotion } from '../lib/smoothScroll.js'
import './SkiLine.css'

/*
  SkiLine — the "roter Faden" of joelz.ch.
  An organic, playful freeride ski trace drawn into the snow over all of <main>.
  Features authentic skiing choreography: sweeping high-G carves, snappy double wiggles,
  speed slashes across the face, and telemetry turn stamps.
*/

const PAIR_OFFSET = 7 // px between the two skis

// Deterministic PRNG so any given run stays identical during resize
function mulberry32(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const bez = (a, b, c, d, t) => {
  const u = 1 - t
  return u * u * u * a + 3 * u * u * t * b + 3 * u * t * t * c + t * t * t * d
}
const bezD = (a, b, c, d, t) => {
  const u = 1 - t
  return 3 * u * u * (b - a) + 6 * u * t * (c - b) + 3 * t * t * (d - c)
}

const f = (n) => n.toFixed(1)

/** Builds playful, organic freeride path data, length lookup tables, and telemetry turn labels. */
function buildLine({ w, vh, endY, heroBottom, contactTop, obstacles = [], seed = 4921 }) {
  const rand = mulberry32(seed)
  const mobile = w < 640
  const cx = w * 0.5
  const pad = w * (mobile ? 0.04 : 0.03)

  // 1. Generate diverse freeride waypoints (Alpine choreography)
  const waypoints = []

  // Point 0: High drop from top right
  const startX = w * (mobile ? 0.80 : 0.84)
  waypoints.push({ x: startX, y: 0, tag: 'START', side: 1 })

  // Points 1 & 2: Dramatic Hero carve across the big title typography
  const heroMidY = Math.max(vh * 0.36, (heroBottom || vh) * 0.42)
  const heroExitY = Math.max(vh * 0.72, (heroBottom || vh) * 0.84)
  waypoints.push({
    x: w * (mobile ? 0.16 : 0.11 + rand() * 0.06),
    y: heroMidY,
    tag: 'HERO',
    side: -1,
  })
  waypoints.push({
    x: w * (mobile ? 0.74 : 0.70 + rand() * 0.12),
    y: heroExitY,
    tag: 'HERO',
    side: 1,
  })

  let curY = heroExitY
  let lastSide = 1
  const finishY = endY

  // 3. Playful descent down the mountain with varied skiing maneuvers
  while (curY < finishY - Math.min(vh * 0.35, 260)) {
    const remain = finishY - curY
    const move = Math.floor(rand() * 4)

    if (move === 0 && remain > vh * 1.0) {
      // QUICK DOUBLE WIGGLE (rhythmic powder snaps / moguls)
      const dy1 = vh * (0.28 + rand() * 0.15)
      const dy2 = vh * (0.28 + rand() * 0.15)
      const targetSide = -lastSide
      curY += dy1
      waypoints.push({
        x: cx + targetSide * w * (mobile ? 0.20 : 0.22 + rand() * 0.08),
        y: curY,
        tag: 'WIGGLE',
        side: targetSide,
      })
      curY += dy2
      waypoints.push({
        x: cx - targetSide * w * (mobile ? 0.18 : 0.20 + rand() * 0.08),
        y: curY,
        tag: 'WIGGLE',
        side: -targetSide,
      })
      lastSide = -targetSide
    } else if (move === 1) {
      // DEEP HIGH-G CARVE (wide to the margin)
      const targetSide = -lastSide
      const dy = vh * (0.65 + rand() * 0.38)
      curY += dy
      const targetX = targetSide === 1
        ? w * (mobile ? 0.86 : 0.89 + rand() * 0.05)
        : w * (mobile ? 0.14 : 0.07 + rand() * 0.05)
      waypoints.push({ x: targetX, y: curY, tag: 'CARVE', side: targetSide })
      lastSide = targetSide
    } else if (move === 2) {
      // DIAGONAL SLASH (high speed traverse cutting across the slope)
      const targetSide = -lastSide
      const dy = vh * (0.48 + rand() * 0.30)
      curY += dy
      const targetX = targetSide === 1
        ? w * (mobile ? 0.78 : 0.80 + rand() * 0.10)
        : w * (mobile ? 0.22 : 0.13 + rand() * 0.10)
      waypoints.push({ x: targetX, y: curY, tag: 'SLASH', side: targetSide })
      lastSide = targetSide
    } else {
      // PLAYFUL ASYMMETRIC DRIFT / BANK
      const targetSide = -lastSide
      const dy = vh * (0.52 + rand() * 0.32)
      curY += dy
      const targetX = cx + targetSide * w * (mobile ? 0.24 : 0.27 + rand() * 0.12)
      waypoints.push({ x: targetX, y: curY, tag: 'DRIFT', side: targetSide })
      lastSide = targetSide
    }
  }

  // 4. Run out past the contact edge so the trace slides underneath the footer
  //    instead of hooking back sideways. Generous dy keeps the final curve smooth.
  const exitY = Math.max(curY, endY) + Math.max(vh * 0.5, 360)
  waypoints.push({
    x: cx + -lastSide * w * (mobile ? 0.12 : 0.08 + rand() * 0.1),
    y: exitY,
    tag: 'VALLEY',
    side: 0,
  })

  // 5. Catmull-Rom spline with guaranteed monotonic y progression
  const tau = 0.22
  let d = `M${f(waypoints[0].x)} ${f(waypoints[0].y)}`
  const xs = [waypoints[0].x]
  const ys = [waypoints[0].y]
  const lens = [0]
  const pair = []
  let len = 0
  const waypointLens = [0]

  for (let i = 0; i < waypoints.length - 1; i++) {
    const p0 = waypoints[i]
    const p3 = waypoints[i + 1]
    const prev = i > 0 ? waypoints[i - 1] : { x: p0.x, y: p0.y - (p3.y - p0.y) }
    const next = i < waypoints.length - 2 ? waypoints[i + 2] : { x: p3.x, y: p3.y + (p3.y - p0.y) }

    const t0x = (p3.x - prev.x) * tau
    const t0y = (p3.y - prev.y) * tau
    const t1x = (next.x - p0.x) * tau
    const t1y = (next.y - p0.y) * tau

    const dy = p3.y - p0.y
    const c1x = Math.max(pad, Math.min(w - pad, p0.x + t0x))
    const c1y = Math.max(p0.y + 0.08 * dy, Math.min(p0.y + 0.65 * dy, p0.y + t0y))
    const c2x = Math.max(pad, Math.min(w - pad, p3.x - t1x))
    const c2y = Math.max(c1y + 0.04 * dy, Math.min(p3.y - 0.08 * dy, p3.y - t1y))

    d += ` C${f(c1x)} ${f(c1y)} ${f(c2x)} ${f(c2y)} ${f(p3.x)} ${f(p3.y)}`

    const steps = Math.max(32, Math.ceil(dy / 10))
    for (let s = i === 0 ? 0 : 1; s <= steps; s++) {
      const t = s / steps
      const px = bez(p0.x, c1x, c2x, p3.x, t)
      const py = bez(p0.y, c1y, c2y, p3.y, t)
      const tx = bezD(p0.x, c1x, c2x, p3.x, t)
      const ty = bezD(p0.y, c1y, c2y, p3.y, t)
      const tl = Math.hypot(tx, ty) || 1
      pair.push([px + (ty / tl) * PAIR_OFFSET, py - (tx / tl) * PAIR_OFFSET])
      if (s > 0) {
        len += Math.hypot(px - xs[xs.length - 1], py - ys[ys.length - 1])
        xs.push(px)
        ys.push(py)
        lens.push(len)
      }
    }
    waypointLens.push(len)
  }

  const d2 = 'M' + pair.map(([x, y2]) => `${f(x)} ${f(y2)}`).join(' L')

  // 6. Turn labels at the apexes (with maneuver tag: T—01 // WIGGLE, T—02 // CARVE)
  const labels = []
  for (let i = 1; i < waypoints.length - 1; i++) {
    const a = waypoints[i]
    if (a.tag === 'START' || a.tag === 'VALLEY') continue
    const dir = a.side === 1 ? -1 : 1
    const lx0 = dir === 1 ? a.x - 10 : a.x - 190
    const lx1 = dir === 1 ? a.x + 190 : a.x + 10
    const ly0 = a.y - 18
    const ly1 = a.y + 18
    const hitsObstacle = obstacles.some(
      (o) => lx0 < o.right && lx1 > o.left && ly0 < o.bottom && ly1 > o.top
    )
    if (a.y < heroBottom + 40 || a.y > contactTop - 80 || hitsObstacle) continue
    labels.push({
      x: a.x,
      y: a.y,
      side: a.side,
      len: waypointLens[i],
      index: String(labels.length + 1).padStart(2, '0'),
      tag: a.tag,
      coords: `${(46.6606 - i * 0.0037).toFixed(4)}° N  ${(8.0536 + (rand() - 0.5) * 0.024).toFixed(4)}° E`,
    })
  }

  return { d, d2, xs, ys, lens, total: len, labels }
}

/** Binary search: first index with arr[i] >= v. */
function search(arr, v) {
  let lo = 0
  let hi = arr.length - 1
  while (lo < hi) {
    const mid = (lo + hi) >> 1
    if (arr[mid] < v) lo = mid + 1
    else hi = mid
  }
  return lo
}

function interp(fromArr, toArr, v) {
  const i = search(fromArr, v)
  if (i === 0) return toArr[0]
  const a = fromArr[i - 1]
  const b = fromArr[i]
  const k = b === a ? 0 : (v - a) / (b - a)
  return toArr[i - 1] + (toArr[i] - toArr[i - 1]) * k
}

export default function SkiLine() {
  const wrapRef = useRef(null)
  const pathRef = useRef(null)
  const pairRef = useRef(null)
  const tipRef = useRef(null)
  const labelRefs = useRef([])
  const [dims, setDims] = useState(null)
  const [seed, setSeed] = useState(4921)
  const [runIndex, setRunIndex] = useState(1)

  // Listen to reroll requests from anywhere in the app (e.g. AltitudeMeter button)
  useEffect(() => {
    const onReroll = (e) => {
      const nextSeed = e.detail?.seed ?? Math.floor(Math.random() * 900000 + 10000)
      setSeed(nextSeed)
      setRunIndex((r) => r + 1)
    }
    window.addEventListener('skiline:reroll', onReroll)
    return () => window.removeEventListener('skiline:reroll', onReroll)
  }, [])

  const reroll = (e) => {
    e?.stopPropagation()
    const nextSeed = Math.floor(Math.random() * 900000 + 10000)
    const nextRun = runIndex + 1
    setSeed(nextSeed)
    setRunIndex(nextRun)
    window.dispatchEvent(
      new CustomEvent('skiline:run-changed', { detail: { run: nextRun } })
    )
  }

  // Measure <main>; sections change height while loading, so observe it.
  useEffect(() => {
    const main = wrapRef.current?.parentElement
    if (!main) return
    let raf = 0
    let refreshTimer = 0
    let lastW = 0
    let vh = window.innerHeight

    const measure = () => {
      const w = Math.round(main.clientWidth)
      const h = Math.round(main.offsetHeight)
      if (w !== lastW) {
        vh = window.innerHeight
        lastW = w
      }
      let heroBottom = 0
      let contactTop = Infinity
      let endY = h - vh * 0.25
      const mr = main.getBoundingClientRect()
      const hero = main.querySelector('#top')
      if (hero) {
        heroBottom = Math.round(hero.getBoundingClientRect().bottom - mr.top)
      }
      const contact = main.querySelector('#contact')
      if (contact) {
        const cr = contact.getBoundingClientRect()
        contactTop = Math.round(cr.top - mr.top)
        endY = Math.round(contactTop)
      }
      const obstacleSelector = [
        '.work__header',
        '.poster__frame',
        '.poster__body',
        '.about__head',
        '.about__statement',
        '.about__figure',
        '.about__lists',
      ].join(',')
      const obstacles = [...main.querySelectorAll(obstacleSelector)].map((el) => {
        const r = el.getBoundingClientRect()
        return {
          left: Math.round(r.left - mr.left) - 16,
          right: Math.round(r.right - mr.left) + 16,
          top: Math.round(r.top - mr.top) - 64,
          bottom: Math.round(r.bottom - mr.top) + 24,
        }
      })
      const obsKey = obstacles.map((o) => `${o.left},${o.top},${o.right},${o.bottom}`).join('|')
      endY = Math.max(vh, Math.min(endY, h - 24))
      setDims((prev) =>
        prev &&
        prev.w === w &&
        prev.h === h &&
        prev.vh === vh &&
        prev.endY === endY &&
        prev.heroBottom === heroBottom &&
        prev.contactTop === contactTop &&
        prev.obsKey === obsKey &&
        prev.seed === seed
          ? prev
          : { w, h, vh, endY, heroBottom, contactTop, obstacles, obsKey, seed }
      )
    }

    const schedule = () => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(measure)
      clearTimeout(refreshTimer)
      refreshTimer = setTimeout(() => ScrollTrigger.refresh(), 200)
    }

    measure()
    const ro = new ResizeObserver(schedule)
    ro.observe(main)
    window.addEventListener('resize', schedule)
    return () => {
      ro.disconnect()
      window.removeEventListener('resize', schedule)
      cancelAnimationFrame(raf)
      clearTimeout(refreshTimer)
    }
  }, [seed])

  const geo = useMemo(() => (dims && dims.w > 0 ? buildLine(dims) : null), [dims])

  // Draw on scroll. Layout effect so the full line never flashes before being hidden.
  useLayoutEffect(() => {
    if (!geo) return
    const main = wrapRef.current.parentElement
    const path = pathRef.current
    const pair = pairRef.current
    const tip = tipRef.current
    const total = path.getTotalLength()
    const total2 = pair.getTotalLength()
    path.style.strokeDasharray = `${total} ${total}`
    pair.style.strokeDasharray = `${total2} ${total2}`

    const labels = labelRefs.current.slice(0, geo.labels.length)

    if (prefersReducedMotion()) {
      path.style.strokeDashoffset = '0'
      pair.style.strokeDashoffset = '0'
      tip.style.opacity = '0'
      labels.forEach((el) => el?.classList.add('is-on'))
      return
    }

    const state = { len: 0 }
    const apply = () => {
      const r = Math.min(1, Math.max(0, state.len / geo.total))
      path.style.strokeDashoffset = String(total * (1 - r))
      pair.style.strokeDashoffset = String(total2 * (1 - r))
      const x = interp(geo.lens, geo.xs, state.len)
      const y = interp(geo.lens, geo.ys, state.len)
      tip.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)})`)
      tip.style.opacity = state.len > 2 ? '1' : '0'
      labels.forEach((el, i) => el?.classList.toggle('is-on', state.len >= geo.labels[i].len))
    }

    const target = () => {
      const rect = main.getBoundingClientRect()
      const maxScroll = Math.max(1, (document.documentElement.scrollHeight || main.offsetHeight) - window.innerHeight)
      const currentScroll = Math.max(0, -rect.top)
      const p = Math.min(1, Math.max(0, currentScroll / maxScroll))

      if (p <= 0.002) return 0
      if (p >= 0.985) return geo.total

      const endY = geo.ys[geo.ys.length - 1]
      const lead = (window.innerHeight * 0.5) + (p * window.innerHeight * 0.5)
      const y = currentScroll + lead
      if (y >= endY) return geo.total
      return interp(geo.ys, geo.lens, y)
    }

    state.len = target()
    apply()

    const follow = gsap.quickTo(state, 'len', { duration: 0.6, ease: 'power3.out', onUpdate: apply })
    const st = ScrollTrigger.create({
      trigger: main,
      start: 'top bottom',
      end: 'bottom top',
      onUpdate: () => follow(target()),
      onRefresh: () => follow(target()),
    })

    return () => {
      st.kill()
      gsap.killTweensOf(state)
    }
  }, [geo])

  return (
    <div ref={wrapRef} className="skiline" aria-hidden="true">
      {geo && (
        <svg
          className="skiline__svg"
          width={dims.w}
          height={dims.h}
          viewBox={`0 0 ${dims.w} ${dims.h}`}
          focusable="false"
        >
          <path ref={pairRef} className="skiline__pair" d={geo.d2} />
          <path ref={pathRef} className="skiline__trace" d={geo.d} />

          <g className="skiline__labels">
            {geo.labels.map((l, i) => {
              const dir = l.side === 1 ? -1 : 1
              const anchor = dir === 1 ? 'start' : 'end'
              return (
                <g
                  key={`${l.index}-${dims.seed}`}
                  ref={(el) => (labelRefs.current[i] = el)}
                  className="skiline__label"
                  transform={`translate(${f(l.x)} ${f(l.y)})`}
                >
                  <path className="skiline__cross" d="M-5 0H5M0 -5V5" />
                  <text x={dir * 16} y={-4} textAnchor={anchor}>
                    T—{l.index} // {l.tag}
                  </text>
                  <text x={dir * 16} y={10} textAnchor={anchor}>
                    {l.coords}
                  </text>
                </g>
              )
            })}
          </g>

          <g ref={tipRef} className="skiline__tip">
            <circle className="skiline__tip-ring" r="11" />
            <circle className="skiline__tip-dot" r="4" />
          </g>
        </svg>
      )}
    </div>
  )
}
