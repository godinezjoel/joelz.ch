import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import CliffAnimation from '../components/CliffAnimation.jsx'
import GrainTrail from '../components/GrainTrail.jsx'
import Turntable from '../components/Turntable.jsx'
import useSpotifyPlayer from '../components/useSpotifyPlayer.js'
import { setUnderlineOrigin } from '../components/underlineOrigin.js'
import { getLenis, scrollToY } from '../lib/smoothScroll.js'
import {
  ABOUT_INTRO,
  CHAPTERS,
  ELSEWHERE,
  HISTORY,
  RECORDS,
  SKILLS,
  SPECS,
} from '../data/aboutContent.js'
import './AboutPage.css'

gsap.registerPlugin(ScrollTrigger)

const SCENES = CHAPTERS.length
const STEPS = SCENES - 1

/** "I like to disappear into music, …": the word "music" gets the logo typeface. */
function MusicLine({ text }) {
  return (
    <p className="about-music__line">
      {text.split(/(music)/).map((part, i) =>
        part === 'music' ? (
          <span key={i} className="about-accent">
            {part}
          </span>
        ) : (
          part
        )
      )}
    </p>
  )
}

/**
 * About page. On desktop the cliff stays pinned while four scenes (Intro,
 * History, Skills, Elsewhere) take turns on the left. Scrolling is smooth
 * (Lenis, like the rest of the site) and settles on one scene per gesture;
 * each change plays as a single timeline: the old scene leaves, then the new
 * one rises in. Nothing is scrubbed, so scenes never overlap. On mobile and
 * with reduced motion the scenes simply stack.
 */
export default function AboutPage({ ready }) {
  const trackRef = useRef(null)
  const stageRef = useRef(null)
  const railRef = useRef(null)
  const sceneRefs = useRef([])
  const enterRef = useRef(null)
  const jumpRef = useRef(null)
  const mountedReady = useRef(ready)

  const [scene, setScene] = useState(0)
  const [pinned, setPinned] = useState(false)
  const player = useSpotifyPlayer(RECORDS)

  useLayoutEffect(() => {
    const track = trackRef.current
    const scenes = sceneRefs.current.filter(Boolean)
    if (!track || scenes.length !== SCENES) return

    const mm = gsap.matchMedia()

    // ---- Desktop: pinned cliff, one scene per scroll gesture ------------------
    mm.add('(min-width: 761px) and (prefers-reduced-motion: no-preference)', () => {
      setPinned(true)

      const items = scenes.map((el) => [...el.querySelectorAll('[data-item]')])
      const rules = scenes.map((el) => [...el.querySelectorAll('[data-rule]')])
      gsap.set(items.flat(), { opacity: 0, y: 24 })
      gsap.set(rules.flat(), { scaleX: 0, transformOrigin: 'left center' })

      let cur = -1
      let started = false
      let tl = null
      let snapUntil = 0
      let dir = 1
      let timer = 0

      const show = (next, delay = 0) => {
        if (next === cur) return
        const travel = cur === -1 || next > cur ? 1 : -1
        const hadScene = cur !== -1
        cur = next
        setScene(next)

        tl?.kill()
        tl = gsap.timeline({ delay })

        // 1. whatever is still visible leaves
        let exiting = false
        scenes.forEach((_, i) => {
          if (i === next) return
          const visible = items[i].some((el) => Number(gsap.getProperty(el, 'opacity')) > 0.02)
          if (!visible) return
          exiting = true
          tl.to(
            items[i],
            {
              opacity: 0,
              y: -travel * 26,
              duration: 0.42,
              ease: 'power2.in',
              stagger: { each: 0.022, from: travel > 0 ? 'start' : 'end' },
              overwrite: true,
            },
            0
          )
          tl.set(rules[i], { transformOrigin: 'right center' }, 0)
          tl.to(rules[i], { scaleX: 0, duration: 0.4, ease: 'power2.in', overwrite: true }, 0)
        })

        // 2. then the new one rises in
        const at = hadScene && exiting ? 0.4 : 0
        tl.set(rules[next], { transformOrigin: 'left center' }, at)
        tl.fromTo(
          items[next],
          { opacity: 0, y: travel * 34 },
          { opacity: 1, y: 0, duration: 0.95, ease: 'expo.out', stagger: 0.055, overwrite: true },
          at
        )
        tl.to(rules[next], { scaleX: 1, duration: 1.1, ease: 'expo.out', stagger: 0.055 }, at + 0.05)
      }

      // The scroll range of the pinned runway
      const st = ScrollTrigger.create({
        trigger: track,
        start: 'top top',
        end: 'bottom bottom',
        onUpdate: (self) => {
          if (!started || performance.now() < snapUntil) return
          show(Math.min(STEPS, Math.max(0, Math.round(self.progress * STEPS))))
        },
      })

      // Leaving the last scene: fade the content out before the footer rises under the header
      const exitFade = gsap.to([stageRef.current, railRef.current], {
        opacity: 0,
        y: -50,
        ease: 'none',
        scrollTrigger: { trigger: track, start: 'bottom bottom', end: 'bottom 40%', scrub: true },
      })

      // ---- settle on a scene after every gesture -------------------------------
      const lenis = getLenis()
      const sceneY = (i) => st.start + ((st.end - st.start) * i) / STEPS

      const goTo = (i, duration = 1) => {
        snapUntil = performance.now() + duration * 1000 + 150
        show(i)
        scrollToY(sceneY(i), { duration })
      }

      const arm = () => {
        clearTimeout(timer)
        timer = setTimeout(settle, 140)
      }
      function settle() {
        if (!started || !lenis) return
        if (Math.abs(lenis.velocity) > 0.5) return arm()
        const y = lenis.scroll
        if (y < st.start - 2 || y > st.end + 2) return
        const f = ((y - st.start) / (st.end - st.start)) * STEPS
        const raw = dir >= 0 ? Math.ceil(f - 0.2) : Math.floor(f + 0.2)
        const target = Math.min(STEPS, Math.max(0, raw))
        if (Math.abs(sceneY(target) - y) < 2) return show(target)
        goTo(target, 0.95)
      }

      const unsub = lenis?.on('scroll', (l) => {
        if (l.direction) dir = l.direction
        arm()
      })
      const onUser = () => {
        snapUntil = 0
      }
      window.addEventListener('wheel', onUser, { passive: true })
      window.addEventListener('touchstart', onUser, { passive: true })

      enterRef.current = (delay) => {
        started = true
        const f = (window.scrollY - st.start) / Math.max(1, st.end - st.start)
        show(Math.min(STEPS, Math.max(0, Math.round(f * STEPS))), delay)
      }
      jumpRef.current = (i) => goTo(i, 1.3)

      return () => {
        clearTimeout(timer)
        unsub?.()
        window.removeEventListener('wheel', onUser)
        window.removeEventListener('touchstart', onUser)
        tl?.kill()
        st.kill()
        exitFade.scrollTrigger?.kill()
        exitFade.kill()
        enterRef.current = null
        jumpRef.current = null
        setPinned(false)
      }
    })

    // ---- Mobile: stacked, each block rises in as it scrolls into view --------
    mm.add('(max-width: 760px) and (prefers-reduced-motion: no-preference)', () => {
      const all = scenes.flatMap((el) => [...el.querySelectorAll('[data-item]')])
      const rules = scenes.flatMap((el) => [...el.querySelectorAll('[data-rule]')])
      gsap.set(all, { opacity: 0, y: 22 })
      gsap.set(rules, { scaleX: 0, transformOrigin: 'left center' })
      ScrollTrigger.batch(all, {
        start: 'top 92%',
        once: true,
        onEnter: (batch) =>
          gsap.to(batch, { opacity: 1, y: 0, duration: 0.8, ease: 'expo.out', stagger: 0.06 }),
      })
      ScrollTrigger.batch(rules, {
        start: 'top 92%',
        once: true,
        onEnter: (batch) =>
          gsap.to(batch, { scaleX: 1, duration: 1, ease: 'expo.out', stagger: 0.06 }),
      })
    })

    return () => mm.revert()
  }, [])

  // Start the first scene once the page itself is revealed (intro / ink circle done opening)
  useEffect(() => {
    if (!ready) return
    enterRef.current?.(mountedReady.current ? 0.5 : 0.35)
  }, [ready])

  const frames = ELSEWHERE.frames

  return (
    <div className="about-page">
      <div ref={trackRef} className="about-track">
        <section className="about-poster" aria-label="About Joel">
          <GrainTrail rgb={[12, 12, 11]} alpha={0.55} avoidInteractive fadeBottom={180} />

          <div ref={stageRef} className="about-stage">
            {/* 01 Intro */}
            <article
              ref={(el) => (sceneRefs.current[0] = el)}
              className={`about-scene about-scene--intro${scene === 0 ? ' is-active' : ''}`}
              aria-label="Introduction"
              inert={pinned && scene !== 0}
            >
              <h1 className="about-title" data-item>
                <span className="about-title__hi">{ABOUT_INTRO.greeting}</span>{' '}
                <span className="about-title__name">{ABOUT_INTRO.name}</span>
              </h1>
              <p className="about-note" data-item>
                {ABOUT_INTRO.note}
              </p>

              <dl className="about-specs">
                <div className="about-rule" data-rule aria-hidden="true" />
                {SPECS.map((s) => (
                  <div key={s.label} className="about-spec" data-item>
                    <dt>{s.label}</dt>
                    <dd>{s.value}</dd>
                  </div>
                ))}
              </dl>

              <div className="about-music" data-item>
                <Turntable player={player} records={RECORDS} />
                <MusicLine text={ABOUT_INTRO.music} />
              </div>
            </article>

            {/* 02 History */}
            <article
              ref={(el) => (sceneRefs.current[1] = el)}
              className={`about-scene about-scene--history${scene === 1 ? ' is-active' : ''}`}
              aria-label="History"
              inert={pinned && scene !== 1}
            >
              <h2 className="about-heading" data-item>
                {HISTORY.heading}
              </h2>
              <p className="about-story" data-item>
                {HISTORY.text}
              </p>

              <div className="about-table" role="list">
                {HISTORY.places.map((p) => (
                  <div key={p.period} className="about-row" role="listitem">
                    <span className="about-rule" data-rule aria-hidden="true" />
                    <div className="about-row__grid about-row__grid--history" data-item>
                      <span className="about-row__k">{p.period}</span>
                      <span className="about-row__v">{p.where}</span>
                      <span className="about-row__m">{p.role}</span>
                    </div>
                  </div>
                ))}
                <div className="about-row about-row--end" aria-hidden="true">
                  <span className="about-rule" data-rule />
                </div>
              </div>
            </article>

            {/* 03 Skills */}
            <article
              ref={(el) => (sceneRefs.current[2] = el)}
              className={`about-scene about-scene--skills${scene === 2 ? ' is-active' : ''}`}
              aria-label="Skills"
              inert={pinned && scene !== 2}
            >
              <h2 className="about-heading" data-item>
                {SKILLS.heading}
              </h2>

              <div className="about-table" role="list">
                {SKILLS.groups.map((g) => (
                  <div key={g.idx} className="about-row" role="listitem">
                    <span className="about-rule" data-rule aria-hidden="true" />
                    <div className="about-row__grid about-row__grid--skills" data-item>
                      <span className="about-row__k">
                        <span className="about-row__idx">{g.idx}</span> {g.group}
                      </span>
                      <span className="about-row__v about-row__v--list">{g.items.join(', ')}</span>
                    </div>
                  </div>
                ))}
                <div className="about-row about-row--end" aria-hidden="true">
                  <span className="about-rule" data-rule />
                </div>
              </div>
            </article>

            {/* 04 Elsewhere */}
            <article
              ref={(el) => (sceneRefs.current[3] = el)}
              className={`about-scene about-scene--elsewhere${scene === 3 ? ' is-active' : ''}`}
              aria-label="Elsewhere"
              inert={pinned && scene !== 3}
            >
              <h2 className="about-heading" data-item>
                {ELSEWHERE.heading}
              </h2>

              <div className="about-frames">
                {frames.map((f, i) => (
                  <figure key={f.place} className="about-frame" data-item>
                    <div className={`about-frame__img${f.src ? '' : ' is-empty'}`}>
                      {f.src && (
                        <img
                          src={f.src}
                          alt={`${f.place}${f.year ? `, ${f.year}` : ''}`}
                          loading="lazy"
                        />
                      )}
                    </div>
                    <figcaption>
                      Frame {String(i + 1).padStart(2, '0')} · {f.place}
                      {f.year ? `, ${f.year}` : ''}
                    </figcaption>
                  </figure>
                ))}
              </div>

              <div className="about-table" role="list">
                {ELSEWHERE.rows.map((r) => (
                  <div key={r.label} className="about-row" role="listitem">
                    <span className="about-rule" data-rule aria-hidden="true" />
                    <div className="about-row__grid about-row__grid--skills" data-item>
                      <span className="about-row__k">{r.label}</span>
                      <span className="about-row__v about-row__v--list">{r.value}</span>
                    </div>
                  </div>
                ))}
                <div className="about-row about-row--end" aria-hidden="true">
                  <span className="about-rule" data-rule />
                </div>
              </div>
            </article>
          </div>

          {/* Bottom-left chapter rail */}
          <nav ref={railRef} className="about-rail" aria-label="About sections">
            <div className="about-rail__chapters">
              {CHAPTERS.map((ch, idx) => (
                <button
                  key={ch.id}
                  type="button"
                  className={`about-rail__btn${scene === idx ? ' is-active' : ''}`}
                  onClick={() => jumpRef.current?.(idx)}
                  onPointerEnter={setUnderlineOrigin}
                  onPointerLeave={setUnderlineOrigin}
                  aria-current={scene === idx ? 'step' : undefined}
                >
                  <span className="about-rail__num">{ch.num}</span>
                  <span className="about-rail__label">{ch.label}</span>
                </button>
              ))}
            </div>

            {player.playing && scene !== 0 ? (
              <button
                type="button"
                className="about-rail__np"
                onClick={player.pause}
                onPointerEnter={setUnderlineOrigin}
                onPointerLeave={setUnderlineOrigin}
              >
                Playing · {player.record.title} · Pause
              </button>
            ) : (
              <span className={`about-rail__hint${scene > 0 ? ' is-hidden' : ''}`} aria-hidden="true">
                Scroll
                <svg viewBox="0 0 16 16" width="12" height="12" fill="none">
                  <path
                    d="M8 3v10M4.5 9.5 8 13l3.5-3.5"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </span>
            )}
          </nav>

          {/* Right-anchored animated ink cliff */}
          <figure className="about-poster__art">
            <CliffAnimation alt="Black-and-white manga ink illustration of Joel sitting sideways on an ice cliff ledge with an open laptop and wired earbuds" />
          </figure>
        </section>
      </div>

      {/* Spotify's player lives here, out of sight */}
      <div ref={player.hostRef} className="about-audio-host" aria-hidden="true" />
    </div>
  )
}
