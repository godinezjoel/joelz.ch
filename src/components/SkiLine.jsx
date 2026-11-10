import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { gsap, ScrollTrigger, prefersReducedMotion } from '../lib/smoothScroll.js'
import './SkiLine.css'

/*
  SkiLine — the "roter Faden".
  One procedural ski trace (carving S-turns) drawn into the snow over all of <main>.
  The drawn length follows the scroll so the tip sits near the viewport's vertical center.
*/

const SEED = 2847
const PAIR_OFFSET = 7 // px between the two skis

// Small deterministic PRNG so the line keeps its shape across resizes.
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

/** Builds path data, a length/y lookup table and turn labels from the layout size. */
function buildLine({ w, vh, endY, contactTop }) {
  const rand = mulberry32(SEED)
  const mobile = w < 640
  const amp = w * (mobile ? 0.27 : 0.34)
  const cx = w * 0.5

  // Turn spacing ~80–110vh, normalised so the last apex lands exactly on endY.
  const n = Math.max(2, Math.round(endY / (vh * 0.95)))
  const weights = Array.from({ length: n }, () => 0.8 + rand() * 0.4)
  const sum = weights.reduce((s, v) => s + v, 0)

  const apex = [{ x: w * 0.2, y: 0 }]
  let y = 0
  for (let i = 0; i < n; i++) {
    y += (weights[i] / sum) * endY
    const side = i % 2 === 0 ? 1 : -1
    apex.push({ x: cx + side * amp * (0.86 + rand() * 0.24), y, side })
  }

  let d = `M${f(apex[0].x)} ${f(apex[0].y)}`
  const xs = [apex[0].x]
  const ys = [apex[0].y]
  const lens = [0]
  const pair = []
  let len = 0
  const apexLen = [0]

  for (let i = 0; i < n; i++) {
    const p0 = apex[i]
    const p3 = apex[i + 1]
    const dy = p3.y - p0.y
    // Vertical tangents at the apexes = smooth carve; slightly uneven handles = organic.
    const c1 = { x: p0.x, y: p0.y + dy * (0.46 + rand() * 0.14) }
    const c2 = { x: p3.x, y: p3.y - dy * (0.46 + rand() * 0.14) }
    d += ` C${f(c1.x)} ${f(c1.y)} ${f(c2.x)} ${f(c2.y)} ${f(p3.x)} ${f(p3.y)}`

    const steps = Math.max(32, Math.ceil(dy / 10))
    for (let s = i === 0 ? 0 : 1; s <= steps; s++) {
      const t = s / steps
      const px = bez(p0.x, c1.x, c2.x, p3.x, t)
      const py = bez(p0.y, c1.y, c2.y, p3.y, t)
      const tx = bezD(p0.x, c1.x, c2.x, p3.x, t)
      const ty = bezD(p0.y, c1.y, c2.y, p3.y, t)
      const tl = Math.hypot(tx, ty) || 1
      // Parallel ski: offset along the normal.
      pair.push([px + (ty / tl) * PAIR_OFFSET, py - (tx / tl) * PAIR_OFFSET])
      if (s > 0) {
        len += Math.hypot(px - xs[xs.length - 1], py - ys[ys.length - 1])
        xs.push(px)
        ys.push(py)
        lens.push(len)
      }
    }
    apexLen.push(len)
  }

  const d2 = 'M' + pair.map(([x, y2]) => `${f(x)} ${f(y2)}`).join(' L')

  // Tiny coordinate labels at the turns (skip start, finish and anything over the dark contact).
  const labels = []
  for (let i = 1; i < apex.length - 1; i++) {
    const a = apex[i]
    if (a.y > contactTop - 80) continue
    labels.push({
      x: a.x,
      y: a.y,
      side: a.side,
      len: apexLen[i],
      index: String(i).padStart(2, '0'),
      coords: `${(46.0207 - i * 0.0041).toFixed(4)}° N  ${(7.7491 + (rand() - 0.5) * 0.02).toFixed(4)}° E`,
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
      // Only take a new vh when width changes (ignore mobile URL-bar jitter).
      if (w !== lastW) {
        vh = window.innerHeight
        lastW = w
      }
      let contactTop = Infinity
      let endY = h - vh * 0.25
      const contact = main.querySelector('#contact')
      if (contact) {
        const mr = main.getBoundingClientRect()
        const cr = contact.getBoundingClientRect()
        contactTop = Math.round(cr.top - mr.top)
        endY = contactTop + Math.min(cr.height * 0.55, vh * 0.6)
      }
      endY = Math.max(vh, Math.min(endY, h - 24))
      setDims((prev) =>
        prev && prev.w === w && prev.h === h && prev.vh === vh && prev.contactTop === contactTop
          ? prev
          : { w, h, vh, endY, contactTop }
      )
    }

    const schedule = () => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(measure)
      // Content height changed -> every ScrollTrigger on the page needs new positions.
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
  }, [])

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

    // Length at which the line reaches the viewport's vertical center.
    const target = () => {
      const y = window.innerHeight * 0.5 - main.getBoundingClientRect().top
      if (y <= 0) return 0
      if (y >= geo.ys[geo.ys.length - 1]) return geo.total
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
              const dir = l.side === 1 ? -1 : 1 // labels sit on the inner side of the turn
              const anchor = dir === 1 ? 'start' : 'end'
              return (
                <g
                  key={l.index}
                  ref={(el) => (labelRefs.current[i] = el)}
                  className="skiline__label"
                  transform={`translate(${f(l.x)} ${f(l.y)})`}
                >
                  <path className="skiline__cross" d="M-5 0H5M0 -5V5" />
                  <text x={dir * 16} y={-4} textAnchor={anchor}>
                    T—{l.index}
                  </text>
                  <text x={dir * 16} y={10} textAnchor={anchor}>
                    {l.coords}
                  </text>
                </g>
              )
            })}
          </g>

          <g ref={tipRef} className="skiline__tip">
            <circle className="skiline__tip-ring" r="10" />
            <circle className="skiline__tip-dot" r="3.5" />
          </g>
        </svg>
      )}
    </div>
  )
}
