import { useEffect, useRef, useState } from 'react'
import Counter from './reactbits/Counter.jsx'
import './GrainRange.css'

/* #0c0c0b, opaque, as one little-endian RGBA word for a Uint32Array */
const INK = 0xff0b0c0c
/* CSS px per cell of the coverage grid (hover test + cursor-trail mask) */
const CELL = 8
/* How long a tapped summit keeps its stat on touch screens (ms) */
const TAP_HOLD = 2600

const loaded = new Map() // src -> Promise<HTMLImageElement>
function loadTone(src) {
  if (!loaded.has(src)) {
    const img = new Image()
    img.decoding = 'async'
    img.src = src
    loaded.set(src, img.decode().then(() => img))
  }
  return loaded.get(src)
}

function mulberry32(seed) {
  let a = seed
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/* Box blur in place (radius in cells), rows then columns */
function blur(a, w, h, r) {
  const tmp = new Float32Array(a.length)
  const n = 2 * r + 1
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let sum = 0
      for (let k = -r; k <= r; k++) sum += a[y * w + Math.min(w - 1, Math.max(0, x + k))]
      tmp[y * w + x] = sum / n
    }
  }
  for (let x = 0; x < w; x++) {
    for (let y = 0; y < h; y++) {
      let sum = 0
      for (let k = -r; k <= r; k++) sum += tmp[Math.min(h - 1, Math.max(0, y + k)) * w + x]
      a[y * w + x] = sum / n
    }
  }
}

/* ---- Component ---- */

/**
 * A grayscale tone map drawn as stochastic ink grain, like a stipple print:
 * every grain cell becomes an ink dot with a chance equal to its darkness,
 * so tone comes only from dot density. No outlines, no gradients.
 *
 * - Grain cells snap to device pixels, so dots stay crisp. They are 1 CSS px
 *   (like the site's other grain) and shrink when the range is drawn small.
 * - Fit: covers the box, scaled so at most `rows` source rows show (keeps
 *   the peaks big on narrow screens), centred on `focus` (0–1 across).
 * - The bottom dissolves into the paper: from `fadeFrom` (share of the
 *   height) the dots thin out to none, along a slightly wandering mist line.
 * - Drawn once per size, seeded, so the grain is identical on every visit.
 * - `peaks` ({ name, height, x, y, from, to } in tone-map px): pointing at a
 *   mountain (tapping, on touch) shows its name and height at its summit.
 *   `from`/`to` are the saddles that bound each mountain.
 * - `maskRef` receives a function for GrainTrail's `mask` prop, so the
 *   cursor spray softly fades out over the mountains.
 *
 * Make the tone map with scripts/make-range-tone.py (white = paper).
 */
export default function GrainRange({
  src,
  className = '',
  focus = 0.5,
  rows = 300,
  fadeFrom = 0.45,
  seed = 7,
  peaks = [],
  maskRef,
}) {
  const rootRef = useRef(null)
  const canvasRef = useRef(null)
  const geo = useRef(null) // fit + coverage grid of the last drawing
  const [spots, setSpots] = useState([]) // peaks in view, in CSS px
  const [active, setActive] = useState(-1)

  /* ---- Drawing ---- */
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    let img = null
    let drawn = ''
    let raf = 0
    let alive = true

    const draw = () => {
      raf = 0
      const W = canvas.clientWidth
      const H = canvas.clientHeight
      const dpr = Math.min(3, window.devicePixelRatio || 1)
      const key = `${W}x${H}@${dpr}`
      if (!img || !W || !H || key === drawn) return
      drawn = key

      // Device px per grain cell: 1 CSS px (like the site's other grain), finer
      // when the range is drawn small so the peaks keep their detail
      const g = Math.max(1, Math.round(dpr * Math.min(1, H / 220)))
      const cw = Math.round(W * dpr)
      const ch = Math.round(H * dpr)
      const gw = Math.ceil(cw / g)
      const gh = Math.ceil(ch / g)

      // Fit in source pixels: cover the width, show at most `rows` rows
      const s = Math.max(W / img.width, H / Math.min(rows, img.height))
      const per = g / (dpr * s) // source px per grain cell
      const u0 = Math.min(Math.max(focus * img.width - W / s / 2, 0), Math.max(0, img.width - W / s))

      // Let the browser resample the tone map to one value per grain cell
      const off = document.createElement('canvas')
      off.width = gw
      off.height = gh
      const octx = off.getContext('2d', { willReadFrequently: true })
      octx.fillStyle = '#fff' // anything past the map's edge stays paper
      octx.fillRect(0, 0, gw, gh)
      octx.imageSmoothingQuality = 'high'
      octx.drawImage(img, u0, 0, gw * per, gh * per, 0, 0, gw, gh)
      const tone = octx.getImageData(0, 0, gw, gh).data

      // Mist line: wanders ±6% of the height across the range
      const rnd = mulberry32(seed)
      const step = Math.max(8, Math.round((150 * dpr) / g))
      const knots = Array.from({ length: Math.ceil(gw / step) + 2 }, () => (rnd() - 0.5) * 0.12)
      const wob = new Float32Array(gw)
      for (let i = 0; i < gw; i++) {
        const k = Math.floor(i / step)
        const f = (i % step) / step
        const e = f * f * (3 - 2 * f)
        wob[i] = knots[k] + (knots[k + 1] - knots[k]) * e
      }

      // Coverage grid: how much visible mountain each CELL×CELL px square holds
      const mw = Math.ceil(W / CELL)
      const mh = Math.ceil(H / CELL)
      const cover = new Float32Array(mw * mh)
      const colCell = new Int32Array(gw)
      const colCount = new Float32Array(mw)
      for (let i = 0; i < gw; i++) {
        colCell[i] = Math.min(mw - 1, ((i * g) / dpr / CELL) | 0)
        colCount[colCell[i]]++
      }
      const rowCount = new Float32Array(mh)

      const ctx = canvas.getContext('2d')
      canvas.width = cw
      canvas.height = ch
      const out = ctx.createImageData(cw, ch)
      const px = new Uint32Array(out.data.buffer)
      const span = 1 - fadeFrom

      for (let j = 0; j < gh; j++) {
        const y = (j * g) / ch
        const y0 = j * g
        const yn = Math.min(g, ch - y0)
        const cj = Math.min(mh - 1, ((j * g) / dpr / CELL) | 0)
        rowCount[cj]++
        const cRow = cj * mw
        for (let i = 0; i < gw; i++) {
          let t = 1 - tone[(j * gw + i) * 4] / 255
          if (t <= 0.004) continue
          const m = Math.min(1, Math.max(0, (y - fadeFrom - wob[i]) / span))
          const keep = 1 - m * m * (3 - 2 * m)
          cover[cRow + colCell[i]] += keep
          t *= keep
          if (rnd() >= t) continue
          const x0 = i * g
          const xn = Math.min(g, cw - x0)
          for (let dy = 0; dy < yn; dy++) {
            const row = (y0 + dy) * cw + x0
            for (let dx = 0; dx < xn; dx++) px[row + dx] = INK
          }
        }
      }
      ctx.putImageData(out, 0, 0)

      // Soft "mountain nearby" field: 0 in open sky, 1 inside the range.
      // Two blurs feather it ~60px past the silhouette, so the cursor spray
      // thins out gradually instead of stopping at the rock.
      for (let cj = 0; cj < mh; cj++) {
        for (let ci = 0; ci < mw; ci++) {
          const n = colCount[ci] * rowCount[cj]
          cover[cj * mw + ci] = n ? cover[cj * mw + ci] / n : 0
        }
      }
      blur(cover, mw, mh, 4)
      blur(cover, mw, mh, 4)
      for (let k = 0; k < cover.length; k++) {
        const v = Math.min(1, cover[k] * 1.8)
        cover[k] = v * v * (3 - 2 * v)
      }
      geo.current = { W, H, s, u0, mw, mh, near: cover }

      const next = peaks
        .map((p, i) => ({ i, x: (p.x - u0) * s, y: p.y * s }))
        .filter((p) => p.x > 8 && p.x < W - 8)
        .map((p) => ({ ...p, side: p.x > W - 190 ? 'left' : 'right' }))
      setSpots((prev) => (JSON.stringify(prev) === JSON.stringify(next) ? prev : next))
    }

    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(draw)
    }

    loadTone(src)
      .then((im) => {
        if (!alive) return
        img = im
        schedule()
      })
      .catch(() => {}) // decorative: no map, no mountains

    const ro = new ResizeObserver(schedule)
    ro.observe(canvas)
    return () => {
      alive = false
      ro.disconnect()
      cancelAnimationFrame(raf)
    }
  }, [src, focus, rows, fadeFrom, seed, peaks])

  /* ---- How much mountain is under a screen point (null when hidden) ---- */
  useEffect(() => {
    const prepare = () => {
      const g = geo.current
      const root = rootRef.current
      if (!g || !root) return null
      const op = parseFloat(getComputedStyle(root).opacity)
      if (!(op > 0.02)) return null
      const r = canvasRef.current.getBoundingClientRect()
      if (r.bottom < 0 || r.top > window.innerHeight) return null
      return (cx, cy) => {
        const ci = Math.floor((cx - r.left) / CELL)
        const cj = Math.floor((cy - r.top) / CELL)
        if (ci < 0 || cj < 0 || ci >= g.mw || cj >= g.mh) return 0
        return g.near[cj * g.mw + ci] * op
      }
    }
    if (maskRef) {
      maskRef.current = () => {
        const near = prepare()
        return near && ((cx, cy) => 1 - near(cx, cy))
      }
    }

    /* Hover / tap: which mountain is the pointer on? */
    let last = null // last mouse position
    let tapTimer = 0
    const pick = (cx, cy) => {
      const near = prepare()
      const g = geo.current
      if (!near || near(cx, cy) < 0.35) return -1
      const u = g.u0 + (cx - canvasRef.current.getBoundingClientRect().left) / g.s
      return peaks.findIndex((p) => u >= (p.from ?? -Infinity) && u < (p.to ?? Infinity))
    }
    const onMove = (e) => {
      if (e.pointerType === 'touch') return
      last = { x: e.clientX, y: e.clientY }
      setActive(pick(last.x, last.y))
    }
    const onDown = (e) => {
      if (e.pointerType === 'mouse') return
      clearTimeout(tapTimer)
      const i = pick(e.clientX, e.clientY)
      setActive(i)
      if (i >= 0) tapTimer = setTimeout(() => setActive(-1), TAP_HOLD)
    }
    // scrolling moves the range under a still mouse
    const onScroll = () => {
      if (last) setActive(pick(last.x, last.y))
    }
    const onLeave = () => {
      last = null
      setActive(-1)
    }

    window.addEventListener('pointermove', onMove, { passive: true })
    window.addEventListener('pointerdown', onDown, { passive: true })
    window.addEventListener('scroll', onScroll, { passive: true })
    document.documentElement.addEventListener('pointerleave', onLeave)
    return () => {
      if (maskRef) maskRef.current = null
      clearTimeout(tapTimer)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerdown', onDown)
      window.removeEventListener('scroll', onScroll)
      document.documentElement.removeEventListener('pointerleave', onLeave)
    }
  }, [peaks, maskRef])

  return (
    <div ref={rootRef} className={`grain-range ${className}`}>
      <canvas ref={canvasRef} className="grain-range__canvas" />
      {spots.map(({ i, x, y, side }) => (
        <div
          key={peaks[i].name}
          className={`grain-peak${active === i ? ' is-on' : ''}`}
          data-side={side}
          style={{ left: `${x}px`, top: `${y}px` }}
          aria-hidden="true"
        >
          <span className="grain-peak__dot" />
          <span className="grain-peak__line" />
          <span className="grain-peak__tag">
            <span className="grain-peak__name">{peaks[i].name}</span>
            <span className="grain-peak__alt">
              <Counter
                value={active === i ? peaks[i].height : 0}
                suffix=" m"
                duration={0.75}
                bounce={0.08}
                motionBlur={false}
                intro={false}
                fontSize="inherit"
                tabular
              />
            </span>
          </span>
        </div>
      ))}
    </div>
  )
}
