import { useEffect, useRef } from 'react'
import './PortraitReveal.css'

/* Look of the cover and the spray ------------------------------------- */
const INK = [12, 12, 11] // dots of the printed cover
const PAPER = [241, 235, 224] // cover fill between the dots (page cream)
const RADIUS = 34 // px, spray radius
const SPACING = 6 // px between spray dabs along the pointer path
const DONE_AT = 0.6 // share of the cutout revealed before the rest fades away

/**
 * Portrait that starts as an ink stipple print of itself (dots on cream,
 * denser where the photo is darker). Moving the cursor sprays the print
 * away dot by dot and uncovers the colour photo underneath. Once most of it
 * is uncovered, the rest of the print fades out.
 *
 * Touch screens get a short automatic spray when the portrait scrolls into
 * view; reduced motion shows the photo straight away.
 */
export default function PortraitReveal({ src, alt, width, height, hint = 'Move your cursor over me' }) {
  const rootRef = useRef(null)
  const canvasRef = useRef(null)
  const hintRef = useRef(null)

  useEffect(() => {
    const root = rootRef.current
    const canvas = canvasRef.current
    if (!root || !canvas) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      root.classList.add('is-revealed')
      return
    }
    const canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches
    const ctx = canvas.getContext('2d', { willReadFrequently: true })

    let cancelled = false
    let W = 0
    let H = 0
    let total = 1 // cover pixels inside the cutout
    let sprays = 0
    let done = false
    let prev = null
    const img = new Image()
    img.decoding = 'async'
    img.src = src

    // Paint the stipple print of the photo into the cover canvas
    const paint = () => {
      const r = root.getBoundingClientRect()
      W = Math.max(1, Math.round(r.width))
      H = Math.max(1, Math.round(r.height))
      canvas.width = W
      canvas.height = H
      ctx.drawImage(img, 0, 0, W, H)
      const data = ctx.getImageData(0, 0, W, H)
      const px = data.data
      total = 0
      for (let i = 0; i < px.length; i += 4) {
        if (px[i + 3] < 128) {
          px[i + 3] = 0
          continue
        }
        total++
        const lum = (0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2]) / 255
        const dark = 1 - lum
        // darker areas get more dots; a light sprinkle everywhere keeps the shape
        const p = 0.05 + 0.85 * Math.pow(dark, 1.35)
        const c = Math.random() < p ? INK : PAPER
        px[i] = c[0]
        px[i + 1] = c[1]
        px[i + 2] = c[2]
        px[i + 3] = 255
      }
      ctx.putImageData(data, 0, 0)
      root.classList.add('is-ready')
    }

    // Remove a ragged spray-can patch of cover pixels around (x, y)
    const dab = (x, y) => {
      const n = 90
      for (let k = 0; k < n; k++) {
        const a = Math.random() * Math.PI * 2
        const d = Math.pow(Math.random(), 0.75) * RADIUS
        const s = Math.random() < 0.25 ? 2 : 1
        ctx.clearRect(Math.round(x + Math.cos(a) * d), Math.round(y + Math.sin(a) * d), s, s)
      }
    }

    // How much of the cutout is uncovered (sampled, not every pixel)
    const revealed = () => {
      const px = ctx.getImageData(0, 0, W, H).data
      let left = 0
      for (let i = 3; i < px.length; i += 4 * 7) if (px[i]) left++
      return 1 - (left * 7) / total
    }

    const finish = () => {
      if (done) return
      done = true
      root.classList.add('is-revealed')
    }

    const sprayTo = (x, y) => {
      if (done) return
      if (prev) {
        const dx = x - prev.x
        const dy = y - prev.y
        const dist = Math.hypot(dx, dy)
        if (dist < SPACING) return
        const steps = Math.ceil(dist / SPACING)
        for (let s = 1; s <= steps; s++) dab(prev.x + (dx * s) / steps, prev.y + (dy * s) / steps)
      } else {
        dab(x, y)
      }
      prev = { x, y }
      hintRef.current?.classList.add('is-hidden')
      if (++sprays % 25 === 0 && revealed() > DONE_AT) finish()
    }

    const onMove = (e) => {
      const r = canvas.getBoundingClientRect()
      sprayTo(e.clientX - r.left, e.clientY - r.top)
    }
    const onLeave = () => {
      prev = null
    }

    // Touch: a quick zig-zag spray down the portrait, then fade the rest
    let autoRaf = 0
    const autoSpray = () => {
      const t0 = performance.now()
      const dur = 1400
      const step = (t) => {
        if (cancelled) return
        const p = Math.min(1, (t - t0) / dur)
        const y = H * (0.08 + 0.84 * p)
        const x = W * (0.5 + 0.38 * Math.sin(p * Math.PI * 5))
        sprayTo(x, y)
        if (p < 1) autoRaf = requestAnimationFrame(step)
        else setTimeout(finish, 250)
      }
      autoRaf = requestAnimationFrame(step)
    }

    let io
    img
      .decode()
      .catch(() => new Promise((res) => (img.complete ? res() : (img.onload = res))))
      .then(() => {
        if (cancelled) return
        paint()
        if (canHover) {
          canvas.addEventListener('pointermove', onMove)
          canvas.addEventListener('pointerleave', onLeave)
        } else {
          io = new IntersectionObserver(
            ([entry]) => {
              if (!entry.isIntersecting) return
              io.disconnect()
              autoSpray()
            },
            { threshold: 0.5 }
          )
          io.observe(root)
        }
      })

    // A resize repaints the full print (only while it hasn't been revealed)
    let lastW = 0
    const ro = new ResizeObserver(() => {
      const w = Math.round(root.getBoundingClientRect().width)
      if (!done && img.complete && w !== lastW && lastW) paint()
      lastW = w
    })
    ro.observe(root)

    return () => {
      cancelled = true
      io?.disconnect()
      ro.disconnect()
      cancelAnimationFrame(autoRaf)
      canvas.removeEventListener('pointermove', onMove)
      canvas.removeEventListener('pointerleave', onLeave)
    }
  }, [src])

  return (
    <figure ref={rootRef} className="portrait" style={{ aspectRatio: `${width} / ${height}` }} data-no-trail>
      <img className="portrait__photo" src={src} alt={alt} width={width} height={height} />
      <canvas ref={canvasRef} className="portrait__cover" aria-hidden="true" />
      {hint && (
        <figcaption ref={hintRef} className="portrait__hint" aria-hidden="true">
          {hint}
        </figcaption>
      )}
    </figure>
  )
}
