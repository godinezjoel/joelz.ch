import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react'

/**
 * Shared poster geometry produced by scripts/process-cliff-video.py.
 * The ice cliff stays locked at full resolution while only the character patch
 * animates at a hand-drawn 6 fps anime cadence.
 */
export const POSTER_WIDTH = 840
export const POSTER_HEIGHT = 1920

const STILL_SRC = '/images/about-cliff-ink.webp'
const BASE_SRC = '/images/about-cliff-base.webp'

const PATCH = { x: 36, y: 652, w: 504, h: 744 }

const CLIP_POLY = [
  [38, 654],
  [538, 654],
  [538, 1114],
  [340, 1122],
  [342, 1352],
  [304, 1392],
  [38, 1392],
]

const IDLE_CLIP = {
  name: 'idle',
  src: '/images/about-cliff-idle.webp',
  tileWidth: 403,
  tileHeight: 595,
  cols: 8,
  frames: 46,
  fps: 6,
}

/**
 * Rare idle animations (triggered every ~9-16 s, the first a few seconds after load at a clean Frame 0 loop seam).
 * Each clip shares the exact same Frame 0 start/end pose and polygon cutout, and
 * lazy-loads in the background so it never delays initial idle playback.
 */
const RARE_CLIPS = [
  {
    name: 'warm-hands',
    src: '/images/about-cliff-warm-hands.webp',
    tileWidth: 403,
    tileHeight: 595,
    cols: 8,
    frames: 46,
    fps: 6,
  },
  {
    name: 'skip-song',
    src: '/images/about-cliff-skip-song.webp',
    tileWidth: 403,
    tileHeight: 595,
    cols: 8,
    frames: 36,
    fps: 6,
  },
]
const RARE_INTERVAL_MIN_MS = 9_000
const RARE_INTERVAL_MAX_MS = 16_000
// The first one plays soon after the page opens, so visitors actually see it
const FIRST_RARE_MIN_MS = 3_500
const FIRST_RARE_MAX_MS = 6_000

/* Paper grain matching BackgroundGrain / Footer (180x180 fractalNoise tile) */
const GRAIN_TILE_SIZE = 180
const GRAIN_SCALE = 1.85
const GRAIN_STRENGTH = 0.34
const GRAIN_STEP_MS = 5500 / 6
const GRAIN_OFFSETS = [
  [0, 0],
  [-36, 24],
  [28, -32],
  [-24, -40],
  [40, 28],
  [-16, -20],
]

const GRAIN_SVG_URI =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.68' numOctaves='3' stitchTiles='stitch'/%3E%3CfeColorMatrix type='saturate' values='0'/%3E%3CfeComponentTransfer%3E%3CfeFuncR type='linear' slope='2.5' intercept='-0.75'/%3E%3CfeFuncG type='linear' slope='2.5' intercept='-0.75'/%3E%3CfeFuncB type='linear' slope='2.5' intercept='-0.75'/%3E%3C/feComponentTransfer%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E"

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.decoding = 'async'
    img.onload = () => {
      if (typeof img.decode === 'function') {
        img.decode().catch(() => {}).then(() => resolve(img))
      } else {
        resolve(img)
      }
    }
    img.onerror = reject
    img.src = src
  })
}

/**
 * Build a warm-linen (#f1ebe0) alpha-only grain tile from the SVG fractalNoise
 * so drawing it with `source-atop` speckles strictly the dark ink pixels with
 * paper tooth without ever darkening lines or leaking onto the background.
 */
async function createGrainPattern(ctx) {
  const tile = document.createElement('canvas')
  tile.width = GRAIN_TILE_SIZE
  tile.height = GRAIN_TILE_SIZE
  const tctx = tile.getContext('2d', { willReadFrequently: true })

  try {
    const img = await loadImage(GRAIN_SVG_URI)
    tctx.drawImage(img, 0, 0, GRAIN_TILE_SIZE, GRAIN_TILE_SIZE)
    const data = tctx.getImageData(0, 0, GRAIN_TILE_SIZE, GRAIN_TILE_SIZE)
    const px = data.data
    let hasVariance = false
    for (let i = 0; i < px.length; i += 4) {
      const lum = px[i] / 255
      if (lum > 0.05 && lum < 0.95) hasVariance = true
      px[i] = 241
      px[i + 1] = 235
      px[i + 2] = 224
      px[i + 3] = Math.round(lum * GRAIN_STRENGTH * 255)
    }
    if (!hasVariance) throw new Error('SVG noise blank')
    tctx.putImageData(data, 0, 0)
  } catch {
    const data = tctx.createImageData(GRAIN_TILE_SIZE, GRAIN_TILE_SIZE)
    const px = data.data
    let seed = 0x5f3759df
    for (let i = 0; i < px.length; i += 4) {
      seed = (seed * 1664525 + 1013904223) >>> 0
      const r = (seed >>> 16) / 65535
      const contrasted = Math.min(1, Math.max(0, r * 2.2 - 0.6))
      px[i] = 241
      px[i + 1] = 235
      px[i + 2] = 224
      px[i + 3] = Math.round(contrasted * GRAIN_STRENGTH * 255)
    }
    tctx.putImageData(data, 0, 0)
  }

  return ctx.createPattern(tile, 'repeat')
}

function buildClipPath() {
  const path = new Path2D()
  CLIP_POLY.forEach(([x, y], i) => {
    if (i === 0) path.moveTo(x, y)
    else path.lineTo(x, y)
  })
  path.closePath()
  return path
}

function randomRareDelay() {
  return RARE_INTERVAL_MIN_MS + Math.random() * (RARE_INTERVAL_MAX_MS - RARE_INTERVAL_MIN_MS)
}

const CliffAnimation = forwardRef(function CliffAnimation({ alt }, ref) {
  const frameRef = useRef(null)
  const canvasRef = useRef(null)
  const queuedManualClipRef = useRef(null)
  const clickStateRef = useRef({ count: 0, timer: 0 })
  const [ready, setReady] = useState(false)

  useImperativeHandle(
    ref,
    () => ({
      playClip: (name) => {
        queuedManualClipRef.current = name
      },
    }),
    []
  )

  useEffect(() => {
    const canvas = canvasRef.current
    const frameEl = frameRef.current
    if (!canvas || !frameEl) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.imageSmoothingEnabled = true
    ctx.imageSmoothingQuality = 'high'

    let cancelled = false
    let rafId = 0
    let isVisible = true
    let isPageVisible = document.visibilityState !== 'hidden'

    const clipPath = buildClipPath()

    Promise.all([
      loadImage(BASE_SRC),
      loadImage(IDLE_CLIP.src),
      createGrainPattern(ctx),
    ])
      .then(([baseImg, idleImg, grainPattern]) => {
        if (cancelled) return

        const idleClip = { ...IDLE_CLIP, img: idleImg }
        const rareClips = []

        let activeClip = idleClip
        let frameIndex = 0
        let lastFrameIdx = -1
        let lastGrainStep = -1
        let lastClipRef = null
        let lastRareName = null
        let elapsedInClip = 0
        let grainClock = 0
        let nextRareIn = RARE_CLIPS.length
          ? FIRST_RARE_MIN_MS + Math.random() * (FIRST_RARE_MAX_MS - FIRST_RARE_MIN_MS)
          : Infinity
        let lastTick = performance.now()

        const draw = (clip, idx, grainStep) => {
          ctx.clearRect(0, 0, POSTER_WIDTH, POSTER_HEIGHT)

          // 1. Static full-resolution ice cliff (pre-cutout around character)
          ctx.globalCompositeOperation = 'source-over'
          ctx.drawImage(baseImg, 0, 0, POSTER_WIDTH, POSTER_HEIGHT)

          // 2. Animated character tile clipped strictly to the cutout polygon
          const col = idx % clip.cols
          const row = Math.floor(idx / clip.cols)
          ctx.save()
          ctx.clip(clipPath)
          ctx.drawImage(
            clip.img,
            col * clip.tileWidth,
            row * clip.tileHeight,
            clip.tileWidth,
            clip.tileHeight,
            PATCH.x,
            PATCH.y,
            PATCH.w,
            PATCH.h
          )
          ctx.restore()

          // 3. Live warm-linen paper grain masked strictly to ink pixels
          if (grainPattern) {
            const [ox, oy] = GRAIN_OFFSETS[grainStep % GRAIN_OFFSETS.length]
            if (typeof grainPattern.setTransform === 'function') {
              grainPattern.setTransform(new DOMMatrix().translate(ox, oy).scale(GRAIN_SCALE))
            }
            ctx.globalCompositeOperation = 'source-atop'
            ctx.fillStyle = grainPattern
            ctx.fillRect(0, 0, POSTER_WIDTH, POSTER_HEIGHT)
            ctx.globalCompositeOperation = 'source-over'
          }
        }

        // Lazy-load rare animations in the background so idle playback starts immediately
        RARE_CLIPS.forEach((clip) => {
          loadImage(clip.src)
            .then((img) => {
              if (cancelled) return
              rareClips.push({ ...clip, img })
            })
            .catch(() => {
              if (queuedManualClipRef.current === clip.name) {
                queuedManualClipRef.current = null
              }
            })
        })

        // Paint Frame 0 synchronously before crossfading out the static fallback
        draw(activeClip, 0, 0)
        lastFrameIdx = 0
        lastGrainStep = 0
        lastClipRef = activeClip
        setReady(true)

        const tick = (now) => {
          rafId = 0
          if (cancelled || !isVisible || !isPageVisible) return

          const dt = Math.min(250, Math.max(0, now - lastTick))
          lastTick = now

          elapsedInClip += dt
          grainClock += dt
          if (activeClip === idleClip && rareClips.length) {
            nextRareIn -= dt
          }

          const frameMs = 1000 / activeClip.fps
          const clipDuration = activeClip.frames * frameMs

          // Allow manual pill triggers to cut in promptly on the next tick
          const queuedName = queuedManualClipRef.current
          const queuedClip = queuedName ? rareClips.find((c) => c.name === queuedName) : null

          if (queuedClip && activeClip === idleClip) {
            queuedManualClipRef.current = null
            activeClip = queuedClip
            lastRareName = queuedClip.name
            elapsedInClip = 0
            nextRareIn = randomRareDelay()
          } else if (elapsedInClip >= clipDuration) {
            if (queuedClip) {
              queuedManualClipRef.current = null
              activeClip = queuedClip
              lastRareName = queuedClip.name
              elapsedInClip = 0
              nextRareIn = randomRareDelay()
            } else if (activeClip !== idleClip) {
              activeClip = idleClip
              elapsedInClip = 0
              nextRareIn = randomRareDelay()
            } else if (!queuedName && rareClips.length && nextRareIn <= 0) {
              const pool =
                rareClips.length > 1
                  ? rareClips.filter((c) => c.name !== lastRareName)
                  : rareClips
              activeClip = pool[Math.floor(Math.random() * pool.length)]
              lastRareName = activeClip.name
              elapsedInClip = 0
            } else {
              elapsedInClip %= clipDuration
            }
          }

          frameIndex = Math.min(
            activeClip.frames - 1,
            Math.floor(elapsedInClip / (1000 / activeClip.fps))
          )
          const grainStep = Math.floor(grainClock / GRAIN_STEP_MS) % GRAIN_OFFSETS.length

          if (frameIndex !== lastFrameIdx || grainStep !== lastGrainStep || activeClip !== lastClipRef) {
            draw(activeClip, frameIndex, grainStep)
            lastFrameIdx = frameIndex
            lastGrainStep = grainStep
            lastClipRef = activeClip
          }

          rafId = requestAnimationFrame(tick)
        }

        const startLoop = () => {
          if (cancelled || rafId || !isVisible || !isPageVisible) return
          lastTick = performance.now()
          rafId = requestAnimationFrame(tick)
        }

        const stopLoop = () => {
          if (rafId) {
            cancelAnimationFrame(rafId)
            rafId = 0
          }
        }

        const io = new IntersectionObserver(
          ([entry]) => {
            isVisible = entry.isIntersecting
            if (isVisible) startLoop()
            else stopLoop()
          },
          { threshold: 0.02 }
        )
        io.observe(frameEl)

        const onVisChange = () => {
          isPageVisible = document.visibilityState !== 'hidden'
          if (isPageVisible) startLoop()
          else stopLoop()
        }
        document.addEventListener('visibilitychange', onVisChange)

        startLoop()

        // Store cleanup hooks on closure
        cleanupExtras = () => {
          stopLoop()
          io.disconnect()
          document.removeEventListener('visibilitychange', onVisChange)
        }
      })
      .catch(() => {
        // Keep the crisp static fallback visible if sprite load fails
      })

    let cleanupExtras = null
    return () => {
      cancelled = true
      queuedManualClipRef.current = null
      clearTimeout(clickStateRef.current.timer)
      if (rafId) cancelAnimationFrame(rafId)
      cleanupExtras?.()
    }
  }, [])

  const handleMouseDown = (e) => {
    // Prevent accidental text selection on double/triple clicks
    if (e.detail >= 2) e.preventDefault()
  }

  // Each click on the character plays the next clip: skip song, warm hands, ...
  const handleCharacterClick = () => {
    const state = clickStateRef.current
    state.next = state.next === 'skip-song' ? 'warm-hands' : 'skip-song'
    queuedManualClipRef.current = state.next
  }

  return (
    <div ref={frameRef} className={`about-poster__frame${ready ? ' is-animated' : ''}`}>
      <img
        className="about-poster__img"
        src={STILL_SRC}
        alt={alt}
        width={POSTER_WIDTH}
        height={POSTER_HEIGHT}
        decoding="async"
        fetchPriority="high"
        draggable="false"
      />
      <span className="about-poster__grain" aria-hidden="true" />
      <canvas
        ref={canvasRef}
        className="about-poster__canvas"
        width={POSTER_WIDTH}
        height={POSTER_HEIGHT}
        aria-hidden="true"
      />
      <div
        className="about-poster__hitbox"
        onMouseDown={handleMouseDown}
        onClick={handleCharacterClick}
        aria-hidden="true"
      />
    </div>
  )
})

export default CliffAnimation
