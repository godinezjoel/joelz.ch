import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import GrainTrail from './GrainTrail.jsx'
import { Sticker, StickerDefs, STICKER_ART } from './StickerArt.jsx'
import RubberSegment from './reactbits/RubberSegment.jsx'
import WarmTooltip, { WarmTooltipGroup } from './reactbits/WarmTooltip.jsx'
import Counter from './reactbits/Counter.jsx'
import DecryptedText from './reactbits/DecryptedText.jsx'
import useSpotifyPlayer from './useSpotifyPlayer.js'
import { useReveal } from '../lib/reveal.js'
import { OFF_SCREEN, RECORDS } from '../data/aboutContent.js'
import TextLink from './ui/TextLink.jsx'
import './OffTheScreen.css'

gsap.registerPlugin(ScrollTrigger)

const REDUCED = '(prefers-reduced-motion: reduce)'
const STICKERS = OFF_SCREEN.stickers

/* Hand-placed "slapped on" layout: centre x / y in % of the board, rotation */
const SLAP = {
  me: [10, 27, -6],
  skis: [26, 19, 8],
  music: [44, 23, 0],
  earbuds: [60, 14, 14],
  tv: [74, 20, -5],
  goals: [89, 22, 4],
  gemini: [48, 63, 10],
  claude: [70, 42, -8],
  spider: [86, 49, 6],
  swiss: [54, 45, -8],
  gym: [16, 62, -9],
  burger: [33, 68, 6],
  tomoe: [27, 44, -6],
  keyboard: [64, 66, -4],
  vscode: [79, 72, 8],
  bape: [93, 73, 8],
  gaming: [10, 84, 7],
  fam: [26, 88, -8],
  mountain: [44, 87, 3],
  guatemala: [60, 88, -6],
  supreme: [77, 90, -5],
  money: [40.5, 48, 3],
}

/* Sort: a neat grid of 9 per row in the order of OFF_SCREEN.stickers; a short last row is centred */
const PER_ROW = 9
const SORT_SCALE = 0.56
const sortPos = (i) => {
  const row = Math.floor(i / PER_ROW)
  const inRow = Math.min(PER_ROW, STICKERS.length - row * PER_ROW)
  return [50 + ((i % PER_ROW) - (inRow - 1) / 2) * 10.6, 19 + row * 31, 0]
}

/* Peel: off the board, into a heap in the empty space under the title and
   buttons (`zone`, in % of the board). When the layout is stacked (mobile)
   there is no such space, so they heap up below the board instead. */
const HEAP_GAP = 4 // % of the board kept clear under the buttons
// `half`: the sticker's half size in % of the board ([x, y]), padded for its tilt,
// so each one stays fully inside the free space
const peelPos = (rnd, zone, half) => {
  if (!zone) return [50 + (rnd() - 0.5) * 70, 128 + (rnd() - 0.5) * 22, (rnd() - 0.5) * 60]
  const x0 = zone.x0 + half[0]
  const x1 = Math.max(x0, zone.x1 - half[0])
  const y0 = zone.y0 + HEAP_GAP + half[1]
  const y1 = Math.max(y0, zone.y1 - half[1])
  // settle towards the bottom, like a real pile
  return [x0 + rnd() * (x1 - x0), y1 - Math.pow(rnd(), 1.6) * (y1 - y0), (rnd() - 0.5) * 60]
}

/* 20×20 line icons, stroked in currentColor so they flip with the pressed state */
/* 20×20 line icons on one grid: every glyph fills the same 3–17 box,
   stroked in currentColor so they flip with the pressed state */
const ICON_PROPS = {
  width: 17, height: 17, viewBox: '0 0 20 20', fill: 'none', stroke: 'currentColor',
  strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true,
}

const ScatterIcon = () => (
  <svg {...ICON_PROPS}>
    <rect x="3" y="3" width="6" height="6" rx="1" transform="rotate(-12 6 6)" />
    <rect x="11" y="4" width="6" height="6" rx="1" transform="rotate(12 14 7)" />
    <rect x="6" y="11" width="6" height="6" rx="1" transform="rotate(-6 9 14)" />
  </svg>
)

const TidyIcon = () => (
  <svg {...ICON_PROPS}>
    <rect x="3" y="3" width="6" height="6" rx="1" />
    <rect x="11" y="3" width="6" height="6" rx="1" />
    <rect x="3" y="11" width="6" height="6" rx="1" />
    <rect x="11" y="11" width="6" height="6" rx="1" />
  </svg>
)

const PeelIcon = () => (
  <svg {...ICON_PROPS}>
    {/* sticker with its bottom-right corner folded up */}
    <path d="M12 17H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v8z" />
    <path d="M17 12h-4a1 1 0 0 0-1 1v4" />
  </svg>
)

const MODES = [
  { id: 'slap', label: 'Scatter', hint: 'Slap them all back on, messy', Icon: ScatterIcon },
  { id: 'sort', label: 'Tidy up', hint: 'Line them up in a neat grid', Icon: TidyIcon },
  { id: 'peel', label: 'Peel off', hint: 'Peel every sticker off the board', Icon: PeelIcon },
]

function mulberry(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export default function OffTheScreen() {
  const rootRef = useRef(null)
  const deskRef = useRef(null)
  const boardRef = useRef(null)
  const headRef = useRef(null)
  const playerRef = useRef(null)
  const heapZone = useRef(null) // where peeled stickers land, in % of the board
  const peelSeed = useRef(5)
  const corkRef = useRef(null)
  const els = useRef({}) // id -> sticker button
  const pos = useRef({}) // id -> [x, y, rot] currently shown
  const zTop = useRef(STICKERS.length)
  const drag = useRef(null)
  const slapCount = useRef(0)
  const spin = useRef(null)
  const tooltipGroupRef = useRef(null)
  const [mode, setMode] = useState('slap')
  const [heapBelow, setHeapBelow] = useState(false) // stacked layout: heap under the board
  const [dragging, setDragging] = useState(false)
  const [tapped, setTapped] = useState(false) // the record has been pressed at least once
  const player = useSpotifyPlayer(RECORDS)
  const { playing, status, record } = player

  const reduced = () => window.matchMedia(REDUCED).matches
  useReveal(rootRef)

  /* The free space left of the board, under the buttons (and the player when
     it is open), as % of the board. null when the title sits above the board. */
  const measureHeap = () => {
    const board = boardRef.current?.getBoundingClientRect()
    const head = headRef.current?.getBoundingClientRect()
    if (!board || !head || head.right > board.left) return null
    const player = playerRef.current
    const top = Math.max(head.bottom, player?.classList.contains('is-on') ? player.getBoundingClientRect().bottom : 0)
    const zone = {
      x0: ((head.left - board.left) / board.width) * 100,
      x1: ((head.right - board.left) / board.width) * 100,
      y0: ((top - board.top) / board.height) * 100,
      y1: 100,
    }
    // too little room left (e.g. the player is open on a short board): fall back
    return zone.y1 - zone.y0 < 36 ? null : zone
  }

  /* Place every sticker for a mode; animated unless `instant` */
  const layout = useCallback((next, { instant = false } = {}) => {
    const rnd = mulberry(next === 'slap' ? 11 + slapCount.current * 97 : peelSeed.current)
    if (next === 'peel') {
      heapZone.current = measureHeap()
      setHeapBelow(!heapZone.current)
    }
    const fresh = next === 'slap' && slapCount.current > 0
    const scale = next === 'sort' ? SORT_SCALE : 1
    STICKERS.forEach(({ id }, i) => {
      const el = els.current[id]
      if (!el) return
      let p
      if (next === 'sort') p = sortPos(i)
      else if (next === 'peel') {
        // a tilted sticker needs a little more room than its box: pad by 20%
        const board = boardRef.current
        const half = [
          (el.offsetWidth * 0.6 * 100) / board.clientWidth,
          (el.offsetHeight * 0.6 * 100) / board.clientHeight,
        ]
        p = peelPos(rnd, heapZone.current, half)
      }
      else {
        const [x, y, r] = SLAP[id]
        // a re-slap lands roughly in the same spot, never exactly
        p = fresh ? [x + (rnd() - 0.5) * 7, y + (rnd() - 0.5) * 9, r + (rnd() - 0.5) * 14] : [x, y, r]
      }
      pos.current[id] = p
      const to = { left: `${p[0]}%`, top: `${p[1]}%`, rotation: p[2], scale }
      gsap.killTweensOf(el)
      if (instant || reduced()) {
        gsap.set(el, to)
        return
      }
      const delay = next === 'peel' ? (STICKERS.length - i) * 0.035 : i * 0.03
      // lift off the board, travel, press back down
      gsap
        .timeline({ delay })
        .to(el, { scale: scale * 1.12, duration: 0.16, ease: 'power2.out' })
        .to(el, { left: to.left, top: to.top, rotation: to.rotation, duration: 0.62, ease: 'power3.inOut' }, 0.06)
        .to(el, { scale, duration: 0.32, ease: 'back.out(3)' }, '-=0.12')
    })
  }, [])

  /* First paint: slapped layout, hidden until the desk scrolls in */
  useLayoutEffect(() => {
    STICKERS.forEach(({ id }) => gsap.set(els.current[id], { xPercent: -50, yPercent: -50 }))
    layout('slap', { instant: true })
    if (reduced()) return
    const items = STICKERS.map(({ id }) => els.current[id])
    gsap.set(items, { autoAlpha: 0 })
    const st = ScrollTrigger.create({
      trigger: deskRef.current,
      start: 'top 72%',
      once: true,
      onEnter: () => {
        items.forEach((el, i) => {
          const s = gsap.getProperty(el, 'scale')
          const r = gsap.getProperty(el, 'rotation')
          const twist = (i % 2 ? 1 : -1) * (8 + (i % 3) * 6)
          gsap.fromTo(
            el,
            { autoAlpha: 0, scale: s * 1.7, rotation: r + twist },
            { autoAlpha: 1, scale: s, rotation: r, duration: 0.42, ease: 'back.out(2.2)', delay: 0.15 + i * 0.07 }
          )
        })
      },
    })
    return () => st.kill()
  }, [layout])

  /* Cork: ink grain on darker linen, same stochastic dots as the mountains.
     Two layers of value noise make the clumps; redrawn only on resize. */
  useEffect(() => {
    const canvas = corkRef.current
    if (!canvas) return
    let raf = 0
    let key = ''
    const draw = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const W = Math.round(canvas.clientWidth * dpr)
      const H = Math.round(canvas.clientHeight * dpr)
      if (!W || !H || `${W}x${H}` === key) return
      key = `${W}x${H}`
      canvas.width = W
      canvas.height = H
      const ctx = canvas.getContext('2d')
      const img = ctx.createImageData(W, H)
      const px = new Uint32Array(img.data.buffer)
      const rnd = mulberry(23)
      const grid = (cell) => {
        const cw = Math.ceil(W / cell) + 2
        const ch = Math.ceil(H / cell) + 2
        const v = Float32Array.from({ length: cw * ch }, rnd)
        return (x, y) => {
          const gx = x / cell
          const gy = y / cell
          const ix = gx | 0
          const iy = gy | 0
          const fx = gx - ix
          const fy = gy - iy
          const a = v[iy * cw + ix] + (v[iy * cw + ix + 1] - v[iy * cw + ix]) * fx
          const b = v[(iy + 1) * cw + ix] + (v[(iy + 1) * cw + ix + 1] - v[(iy + 1) * cw + ix]) * fx
          return a + (b - a) * fy
        }
      }
      const fine = grid(5 * dpr)
      const coarse = grid(26 * dpr)
      const PAPER = 0xffc3d4e2 // #e2d4c3 (ABGR)
      const INK = 0xff2b2b2a
      for (let y = 0; y < H; y++) {
        for (let x = 0; x < W; x++) {
          const n = 0.55 * fine(x, y) + 0.45 * coarse(x, y)
          const t = 0.025 + 0.28 * Math.max(0, n - 0.34) ** 1.6
          px[y * W + x] = rnd() < t ? INK : PAPER
        }
      }
      ctx.putImageData(img, 0, 0)
    }
    const ro = new ResizeObserver(() => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(draw)
    })
    ro.observe(canvas)
    return () => {
      ro.disconnect()
      cancelAnimationFrame(raf)
    }
  }, [])

  const choose = (next) => {
    if (next === 'slap') slapCount.current += 1 // every press re-slaps a little differently
    if (next === 'peel') peelSeed.current = 5 + (Date.now() % 1000) // a new pile each peel
    setMode(next)
    tooltipGroupRef.current?.reset()
    layout(next)
  }

  /* Record spins while Spotify plays */
  useEffect(() => {
    const disc = els.current.music?.querySelector('.stk-record')
    if (!disc || reduced()) return
    const tw = gsap.to(disc, {
      rotation: 360,
      svgOrigin: '70 74',
      duration: 1.9,
      ease: 'none',
      repeat: -1,
      paused: true,
    })
    tw.timeScale(0)
    spin.current = tw
    return () => {
      gsap.killTweensOf(tw)
      tw.kill()
      spin.current = null
    }
  }, [])

  useEffect(() => {
    const tw = spin.current
    if (!tw) return
    gsap.killTweensOf(tw, 'timeScale')
    if (playing) {
      tw.play()
      gsap.to(tw, { timeScale: 1, duration: 0.9, ease: 'power2.out' })
    } else if (!tw.paused() || tw.timeScale() > 0) {
      gsap.to(tw, {
        timeScale: 0,
        duration: 1.4,
        ease: 'power2.out',
        onComplete: () => tw.pause(),
      })
    }
  }, [playing])

  /* Drag: pointer capture on the sticker, position kept in % of the board */
  const onDown = (e, id) => {
    if (e.button !== 0) return
    const el = els.current[id]
    const board = boardRef.current.getBoundingClientRect()
    const [x, y] = pos.current[id]
    drag.current = {
      id,
      sx: e.clientX,
      sy: e.clientY,
      ox: x,
      oy: y,
      w: board.width,
      h: board.height,
      moved: false,
      touch: e.pointerType !== 'mouse',
    }
    el.setPointerCapture(e.pointerId)
    el.style.zIndex = ++zTop.current
  }

  const onMove = (e) => {
    const d = drag.current
    if (!d) return
    const dx = e.clientX - d.sx
    const dy = e.clientY - d.sy
    const el = els.current[d.id]
    if (!d.moved) {
      if (Math.hypot(dx, dy) < 5) return
      d.moved = true
      setDragging(true)
      tooltipGroupRef.current?.reset()
      el.classList.add('is-lifted')
      gsap.to(el, { scale: (mode === 'sort' ? SORT_SCALE : 1) * 1.1, duration: 0.2, ease: 'power2.out' })
    }
    // keep the centre on the desk: a little past the board edges is fine, and into the heap while peeled
    const heap = mode === 'peel' ? heapZone.current : null
    const x = Math.min(Math.max(d.ox + (dx / d.w) * 100, heap ? heap.x0 + 2 : -4), 104)
    const y = Math.min(Math.max(d.oy + (dy / d.h) * 100, -4), mode === 'peel' && !heap ? 150 : 104)
    pos.current[d.id] = [x, y, pos.current[d.id][2]]
    gsap.set(el, { left: `${x}%`, top: `${y}%` })
  }

  const onUp = (e) => {
    const d = drag.current
    if (!d) return
    const el = els.current[d.id]
    el.releasePointerCapture?.(e.pointerId)
    if (d.moved) {
      el.classList.remove('is-lifted')
      setDragging(false)
      // slap it down where it was dropped
      gsap.to(el, { scale: mode === 'sort' ? SORT_SCALE : 1, duration: 0.34, ease: 'back.out(3)' })
      setTimeout(() => (drag.current = null), 0) // swallow the click that follows
    } else {
      drag.current = null
    }
  }

  const onClick = (id) => {
    if (drag.current?.moved) return
    if (id === 'music') {
      setTapped(true)
      player.toggle()
    }
  }


  const statusText =
    status === 'loading'
      ? 'Warming up…'
      : status === 'error'
        ? "Couldn't reach Spotify"
        : status === 'tap'
          ? 'Tap the record again to play'
          : playing
            ? 'Now spinning'
            : 'Paused'
  // the now-playing card only appears once the record has been tapped
  const playerOn = tapped || playing

  /* While peeled, keep the pile in the free space: re-pile (same pile) when
     the player opens below the buttons or the window changes size */
  const modeRef = useRef(mode)
  modeRef.current = mode
  const firstPlayer = useRef(true)
  useEffect(() => {
    if (firstPlayer.current) {
      firstPlayer.current = false
      return
    }
    if (modeRef.current !== 'peel') return
    const t = setTimeout(() => layout('peel'), 600) // after the player's open transition
    return () => clearTimeout(t)
  }, [playerOn, layout])

  useEffect(() => {
    if (mode !== 'peel') return
    let rt
    const onResize = () => {
      clearTimeout(rt)
      rt = setTimeout(() => layout('peel', { instant: true }), 150)
    }
    window.addEventListener('resize', onResize)
    return () => {
      clearTimeout(rt)
      window.removeEventListener('resize', onResize)
    }
  }, [mode, layout])

  return (
    <section ref={rootRef} className="ots" aria-labelledby="ots-title">
      <GrainTrail rgb={[12, 12, 11]} alpha={0.45} avoidInteractive fadeBottom={160} />

      <div className="ots__layout" data-reveal-block>
      <header ref={headRef} className="ots__head">
        <div>
          <h2 id="ots-title" className="ots__title" data-reveal="lines">
            {OFF_SCREEN.title}{' '}
            <span className="ots__accent">
              {OFF_SCREEN.accent}
            </span>
          </h2>
          <p className="ots__sub" data-reveal="lines">
            {OFF_SCREEN.sub}
          </p>
        </div>
        <div className="ots__modes-wrap" data-reveal="fade">
          <RubberSegment
            items={MODES.map((m) => ({
              value: m.id,
              label: m.label,
              icon: <m.Icon />,
            }))}
            value={mode}
            onChange={choose}
            onReselect={(val) => {
              if (val === 'slap') choose('slap')
            }}
            trackColor="rgb(12 12 11 / 0.07)"
            thumbColor="#0c0c0b"
            textColor="#0c0c0b"
            activeTextColor="#f1ebe0"
            size="lg"
            radius={3}
            inset={3}
            equalSlots
            draggable
            aria-label="Arrange the stickers"
            className="ots__modes"
          />
        </div>
      </header>

      <aside
        ref={playerRef}
        className={`ots__player${playing ? ' is-playing' : ''}${playerOn ? ' is-on' : ''}`}
        aria-label="Music"
        aria-hidden={!playerOn}
      >
        <div className="ots__player-inner">
          <div className="ots__card">
            <div className="ots__now">
              <span className="ots__disc" aria-hidden="true" />
              <div className="ots__now-text">
                <p className="sr-only" aria-live="polite">
                  {statusText}
                </p>
                <p className="ots__player-track">
                  <span className="ots__eq-wrap" aria-hidden="true">
                    <span className="ots__eq">
                      <i />
                      <i />
                      <i />
                    </span>
                  </span>
                  <DecryptedText
                    key={record.id}
                    text={record.title}
                    animateOn="view"
                    sequential
                    speed={24}
                    maxIterations={5}
                  />
                </p>
                <p className="ots__player-artist">{record.artist}</p>
              </div>
            </div>
            <div className="ots__player-steps">
              <TextLink as="button" variant="inline" onClick={player.prev} aria-label="Previous track" tabIndex={playerOn ? 0 : -1}>
                Prev
              </TextLink>
              <span className="ots__player-count" aria-hidden="true">
                <Counter
                  value={player.index + 1}
                  minDigits={2}
                  duration={0.4}
                  bounce={0.1}
                  motionBlur={false}
                  intro={false}
                  fontSize="inherit"
                  tabular
                />
                <span> / {String(RECORDS.length).padStart(2, '0')}</span>
              </span>
              <TextLink as="button" variant="inline" onClick={player.next} aria-label="Next track" tabIndex={playerOn ? 0 : -1}>
                Next
              </TextLink>
              <TextLink
                as="button"
                variant="inline"
                className="ots__player-toggle"
                onClick={player.toggle}
                tabIndex={playerOn ? 0 : -1}
              >
                {playing ? 'Pause' : 'Play'}
              </TextLink>
            </div>
            {/* Spotify's own player stays visible while it plays (their rules) */}
            <div ref={player.hostRef} className={`ots__embed${playerOn ? ' is-on' : ''}`} />
          </div>
        </div>
      </aside>

      <div ref={deskRef} className={`ots__desk is-${mode}${mode === 'peel' && heapBelow ? ' is-heap-below' : ''}`}>
        <div ref={boardRef} className="ots__board" data-reveal="rise">
          <canvas ref={corkRef} className="ots__cork" aria-hidden="true" />
          <StickerDefs />

          <WarmTooltipGroup
            ref={tooltipGroupRef}
            delay={240}
            warmWindow={360}
            travel={260}
            lean={0.5}
            tooltipClassName="ots__warm-tip"
          >
            {STICKERS.map(({ id, title, caption }) => {
              const btn = (
                <button
                  key={id}
                  ref={(el) => (els.current[id] = el)}
                  type="button"
                  className={`stk stk--${id}${id === 'music' && playing ? ' is-playing' : ''}`}
                  style={{ '--w': STICKER_ART[id].w }}
                  aria-label={
                    id === 'music' ? `${playing ? 'Pause' : 'Play'} ${record.title} by ${record.artist}` : title
                  }
                  aria-pressed={id === 'music' ? playing : undefined}
                  onPointerDown={(e) => onDown(e, id)}
                  onPointerMove={onMove}
                  onPointerUp={onUp}
                  onPointerCancel={onUp}
                  onPointerEnter={() => {
                    if (id === 'music') player.preload()
                  }}
                  onClick={() => onClick(id)}
                >
                  <Sticker id={id} />
                </button>
              )

              if (!caption) return btn
              const topY = pos.current[id]?.[1] ?? SLAP[id]?.[1] ?? 50
              return (
                <WarmTooltip
                  key={id}
                  asChild
                  disabled={dragging}
                  side={topY < 30 ? 'bottom' : 'top'}
                  surfaceColor="#fbf8f2"
                  inkColor="#0c0c0b"
                  radius={3}
                  gap={12}
                  arrow={false}
                  content={
                    <span className="ots__tip-content">
                      <span className="ots__tip-text">{caption}</span>
                    </span>
                  }
                >
                  {btn}
                </WarmTooltip>
              )
            })}
          </WarmTooltipGroup>
        </div>
      </div>
      </div>

      <footer className="ots__outro" data-reveal-block>
        <h2 className="ots__outro-title" data-reveal="lines">
          {OFF_SCREEN.outro.line}{' '}
          <span className="ots__accent">
            {OFF_SCREEN.outro.accent}
          </span>
        </h2>
        <p className="ots__outro-text" data-reveal="lines">
          {OFF_SCREEN.outro.text}{' '}
          <TextLink variant="inline" href="#contact">
            {OFF_SCREEN.outro.cta}
          </TextLink>
        </p>
      </footer>
    </section>
  )
}
