import { useEffect, useRef } from 'react'
import './GrainTrail.css'

/* Brush + look -------------------------------------------------------- */
const CELL = 4 // px per cell of the density field
const SPACING = 7 // px between brush dabs along the pointer path
const RADIUS = 46 // px, brush radius
const TAU = 0.36 // s, fade time constant (gone after ~1s)
const MAX_DOTS = 0.5 // share of pixels that become dots at full density
const TILE = 256 // size of the repeating random-threshold tile

/**
 * Spray-paint cursor trail: moving the pointer over the parent element
 * leaves a soft, cloudy patch of hard single-pixel dots that dissolves
 * within about a second.
 *
 * How it works: pointer moves deposit brush dabs into a coarse density
 * field (one value per 4×4 px) that decays every frame. Each frame the
 * field is sampled per pixel, multiplied by a static low-frequency "cloud"
 * texture, and compared against a static random threshold: pixels under
 * the density become dots. Only the bounding box of the live trail is
 * redrawn, and the loop sleeps once everything has faded.
 *
 * Mount it as a direct child of a positioned element; it fills that element.
 * `fadeBottom` (px) thins the spray out toward the element's bottom edge, so
 * it dissolves there instead of being cut off by a hard line.
 * `mask` (a ref) can hold a function that returns either null or a sampler
 * (clientX, clientY) => 0..1; the spray is multiplied by it, so another
 * layer can fade it out softly over a shape of its own (GrainRange does).
 */
export default function GrainTrail({
  rgb = [20, 20, 19],
  alpha = 0.78,
  avoidInteractive = false,
  fadeBottom = 0,
  mask,
}) {
  const ref = useRef(null)
  const [r, g, b] = rgb

  useEffect(() => {
    const canvas = ref.current
    const host = canvas?.parentElement
    if (!canvas || !host) return
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches
    if (reduced || !canHover) return

    const ctx = canvas.getContext('2d')
    // Uint32 pixel in little-endian RGBA byte order
    const dot = ((Math.round(alpha * 255) << 24) | (b << 16) | (g << 8) | r) >>> 0

    // static random thresholds, tiled across the canvas
    const thresh = new Uint8Array(TILE * TILE)
    for (let i = 0; i < thresh.length; i++) thresh[i] = (Math.random() * 255) | 0

    let W = 0
    let H = 0
    let GW = 0
    let GH = 0
    let field = new Float32Array(0)
    let cloud = new Float32Array(0)
    let img = null
    let box = null // last drawn rect in px
    let prev = null // last pointer position inside the host (local px)
    let fadeZones = [] // soft-masked rects from [data-no-trail-fade] descendants
    let raf = 0
    let last = 0
    let sampler = null // from `mask`, refreshed every frame
    let offX = 0 // host position on screen, to turn local px into client px
    let offY = 0

    // Cache local rects of any [data-no-trail-fade="<px>"] elements inside host
    const refreshFadeZones = () => {
      const els = host.querySelectorAll('[data-no-trail-fade]')
      if (!els.length) {
        fadeZones = []
        return
      }
      const hr = host.getBoundingClientRect()
      const next = []
      els.forEach((el) => {
        const feather = Math.max(16, Number(el.getAttribute('data-no-trail-fade')) || 100)
        const pad = 12
        const r = el.getBoundingClientRect()
        if (r.width <= 0 || r.height <= 0) return
        next.push({
          x0: r.left - hr.left - pad,
          y0: r.top - hr.top - pad,
          x1: r.right - hr.left + pad,
          y1: r.bottom - hr.top + pad,
          feather,
        })
      })
      fadeZones = next
    }

    // Smoothstep multiplier (0 inside the zone -> 1 at `feather` px outside)
    const fadeFactorAt = (x, y) => {
      let mult = 1
      for (let k = 0; k < fadeZones.length; k++) {
        const z = fadeZones[k]
        const dx = x < z.x0 ? z.x0 - x : x > z.x1 ? x - z.x1 : 0
        const dy = y < z.y0 ? z.y0 - y : y > z.y1 ? y - z.y1 : 0
        if (dx === 0 && dy === 0) return 0
        if (dx < z.feather && dy < z.feather) {
          const d = Math.hypot(dx, dy)
          if (d < z.feather) {
            const t = d / z.feather
            const s = t * t * (3 - 2 * t)
            if (s < mult) mult = s
          }
        }
      }
      return mult
    }

    // Smooth value noise per cell (0.4..1) so the spray is patchy, not a disc
    const buildCloud = () => {
      const S = 7 // cells per noise step
      const NW = Math.ceil(GW / S) + 2
      const NH = Math.ceil(GH / S) + 2
      const n = new Float32Array(NW * NH)
      for (let i = 0; i < n.length; i++) n[i] = Math.random()
      cloud = new Float32Array(GW * GH)
      for (let j = 0; j < GH; j++) {
        const v = j / S
        const j0 = v | 0
        const fy = v - j0
        const sy = fy * fy * (3 - 2 * fy)
        for (let i = 0; i < GW; i++) {
          const u = i / S
          const i0 = u | 0
          const fx = u - i0
          const sx = fx * fx * (3 - 2 * fx)
          const a = n[j0 * NW + i0]
          const b2 = n[j0 * NW + i0 + 1]
          const c = n[(j0 + 1) * NW + i0]
          const d = n[(j0 + 1) * NW + i0 + 1]
          const val = a + (b2 - a) * sx + (c - a) * sy + (a - b2 - c + d) * sx * sy
          cloud[j * GW + i] = 0.4 + 0.6 * val
        }
      }
    }

    const resize = () => {
      W = Math.max(1, Math.round(host.clientWidth))
      H = Math.max(1, Math.round(host.clientHeight))
      canvas.width = W
      canvas.height = H
      GW = Math.ceil(W / CELL) + 2
      GH = Math.ceil(H / CELL) + 2
      field = new Float32Array(GW * GH)
      buildCloud()
      refreshFadeZones()
      img = null
      box = null
    }

    const dab = (x, y) => {
      const strength = fadeZones.length ? fadeFactorAt(x, y) : 1
      if (strength <= 0.01) return
      // a few offset sub-blobs per dab give the ragged spray-can edge
      for (let k = 0; k < 3; k++) {
        const ox = x + (Math.random() - 0.5) * RADIUS * 0.9
        const oy = y + (Math.random() - 0.5) * RADIUS * 0.9
        const rad = RADIUS * (0.45 + Math.random() * 0.55)
        const amp = (0.12 + Math.random() * 0.16) * strength
        const inv = 1 / (rad * rad)
        const i0 = Math.max(0, Math.floor((ox - rad) / CELL))
        const i1 = Math.min(GW - 1, Math.ceil((ox + rad) / CELL))
        const j0 = Math.max(0, Math.floor((oy - rad) / CELL))
        const j1 = Math.min(GH - 1, Math.ceil((oy + rad) / CELL))
        for (let j = j0; j <= j1; j++) {
          const dy = j * CELL - oy
          for (let i = i0; i <= i1; i++) {
            const dx = i * CELL - ox
            const q = 1 - (dx * dx + dy * dy) * inv
            if (q <= 0) continue
            const idx = j * GW + i
            field[idx] = Math.min(1.3, field[idx] + q * q * amp)
          }
        }
      }
    }

    const getImage = (w, h) => {
      // reuse one buffer, growing it in 128px steps
      if (!img || img.width < w || img.height < h) {
        img = ctx.createImageData(Math.ceil(w / 128) * 128, Math.ceil(h / 128) * 128)
      }
      return img
    }

    const frame = (t) => {
      const dt = last ? Math.min(0.05, (t - last) / 1000) : 1 / 60
      last = t
      const decay = Math.exp(-dt / TAU)
      sampler = mask?.current?.() || null
      if (sampler) {
        const hr = host.getBoundingClientRect()
        offX = hr.left
        offY = hr.top
      }

      let minI = GW
      let minJ = GH
      let maxI = -1
      let maxJ = -1
      for (let j = 0; j < GH; j++) {
        const row = j * GW
        for (let i = 0; i < GW; i++) {
          let v = field[row + i]
          if (v === 0) continue
          v *= decay
          if (v < 0.015) v = 0
          field[row + i] = v
          if (v) {
            if (i < minI) minI = i
            if (i > maxI) maxI = i
            if (j < minJ) minJ = j
            if (j > maxJ) maxJ = j
          }
        }
      }

      if (box) ctx.clearRect(box.x, box.y, box.w, box.h)
      if (maxI < 0) {
        box = null
        raf = 0
        last = 0
        return
      }

      const x0 = Math.max(0, (minI - 1) * CELL)
      const y0 = Math.max(0, (minJ - 1) * CELL)
      const x1 = Math.min(W, (maxI + 1) * CELL)
      const y1 = Math.min(H, (maxJ + 1) * CELL)
      const w = x1 - x0
      const h = y1 - y0
      if (w > 0 && h > 0) {
        const image = getImage(w, h)
        const out = new Uint32Array(image.data.buffer)
        const stride = image.width
        const scale = MAX_DOTS * 255
        for (let py = 0; py < h; py++) {
          out.fill(0, py * stride, py * stride + w)
          const y = y0 + py
          // fewer dots per row as the row nears the bottom edge (smoothstep)
          let rowScale = scale
          if (fadeBottom > 0) {
            const e = (H - y) / fadeBottom
            if (e <= 0) continue
            if (e < 1) rowScale = scale * e * e * (3 - 2 * e)
          }
          const gy = y / CELL
          const j = gy | 0
          const fy = gy - j
          const tRow = (y & (TILE - 1)) * TILE
          const r0 = j * GW
          const r1 = r0 + GW
          for (let px = 0; px < w; px++) {
            const x = x0 + px
            const gx = x / CELL
            const i = gx | 0
            const a = field[r0 + i]
            const b2 = field[r0 + i + 1]
            const c = field[r1 + i]
            const d = field[r1 + i + 1]
            if (a + b2 + c + d === 0) continue
            const fx = gx - i
            const top = a + (b2 - a) * fx
            const v = (top + (c + (d - c) * fx - top) * fy) * cloud[r0 + i]
            let zoneFade = fadeZones.length ? fadeFactorAt(x, y) : 1
            if (sampler) zoneFade *= sampler(x + offX, y + offY)
            if (zoneFade <= 0) continue
            if (thresh[tRow + (x & (TILE - 1))] < (v > 1 ? 1 : v) * rowScale * zoneFade) {
              out[py * stride + px] = dot
            }
          }
        }
        ctx.putImageData(image, x0, y0, 0, 0, w, h)
        box = { x: x0, y: y0, w, h }
      }
      raf = requestAnimationFrame(frame)
    }

    const wake = () => {
      if (!raf) raf = requestAnimationFrame(frame)
    }

    const onMove = (e) => {
      if (avoidInteractive && e.target?.closest?.('a, button, [data-no-trail]')) {
        prev = null
        return
      }
      refreshFadeZones()
      const rect = host.getBoundingClientRect()
      const x = e.clientX - rect.left
      const y = e.clientY - rect.top
      if (x < 0 || y < 0 || x > rect.width || y > rect.height) {
        prev = null
        return
      }
      if (prev) {
        const dx = x - prev.x
        const dy = y - prev.y
        const dist = Math.hypot(dx, dy)
        if (dist < SPACING) return // wait until the pointer has travelled a bit
        const steps = Math.ceil(dist / SPACING)
        for (let s = 1; s <= steps; s++) dab(prev.x + (dx * s) / steps, prev.y + (dy * s) / steps)
      } else {
        dab(x, y)
      }
      prev = { x, y }
      wake()
    }

    // scrolling moves the host under a still pointer: don't bridge the jump
    const onScroll = () => {
      prev = null
      refreshFadeZones()
    }
    const onLeave = () => {
      prev = null
    }

    resize()
    const ro = new ResizeObserver(resize)
    ro.observe(host)
    window.addEventListener('pointermove', onMove, { passive: true })
    window.addEventListener('scroll', onScroll, { passive: true })
    document.documentElement.addEventListener('pointerleave', onLeave)

    return () => {
      ro.disconnect()
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('scroll', onScroll)
      document.documentElement.removeEventListener('pointerleave', onLeave)
      if (raf) cancelAnimationFrame(raf)
    }
  }, [r, g, b, alpha, avoidInteractive, fadeBottom, mask])

  return <canvas ref={ref} className="grain-trail" aria-hidden="true" />
}
