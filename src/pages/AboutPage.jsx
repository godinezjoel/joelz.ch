import { useEffect, useRef } from 'react'
import { gsap } from 'gsap'
import CliffAnimation from '../components/CliffAnimation.jsx'
import GrainTrail from '../components/GrainTrail.jsx'
import OffTheScreen from '../components/OffTheScreen.jsx'
import { useReveal } from '../lib/reveal.js'
import { TECH_GROUPS } from '../data/aboutContent.js'
import { TOOL_BRAND_COLORS, TOOL_ICON_DATA } from '../data/toolIcons.js'
import './AboutPage.css'

const REDUCED = '(prefers-reduced-motion: reduce)'

const TIMELINE = [
  {
    where: 'Swiss Post, Internal Solutions',
    role: 'Full-stack apprentice',
    period: '2025 – now',
    current: true,
  },
  {
    where: 'Swiss Post / PostFinance',
    role: 'Frontend, Angular',
    period: '2024 – 2025',
  },
  {
    where: 'Swiss Post, OCC',
    role: 'Incident coordinator',
    period: '2024',
  },
]

/** One logo tile: ink on Linen, flips to an ink tile with the brand colour on hover. */
function TechTile({ name }) {
  const icon = TOOL_ICON_DATA[name]
  return (
    <li className="ab-tech__item" style={{ '--brand': TOOL_BRAND_COLORS[name] }} data-reveal="fade">
      {icon && (
        <svg className="ab-tech__icon" viewBox={icon.viewBox} aria-hidden="true" focusable="false">
          {icon.paths.map((d, i) => (
            <path key={i} d={d} />
          ))}
        </svg>
      )}
      <span className="ab-tech__name">{name}</span>
    </li>
  )
}

/**
 * About page: clean Swiss editorial layout starring the manga Cliff animation.
 *
 * 01  Hero & Bio + giant borderless Cliff centerpiece
 * 02  What I build & the technologies I use
 * 03  Off the screen (corkboard, Spotify player & closing outro)
 */
export default function AboutPage({ ready }) {
  const introRef = useRef(null)
  const heroNameRef = useRef(null)
  const cliffRef = useRef(null)
  useReveal(introRef)

  /* Crisp vertical mask entrance for the opening display name once PagePortal opens */
  useEffect(() => {
    const el = heroNameRef.current
    if (!el || !ready) return
    if (window.matchMedia(REDUCED).matches) {
      gsap.set(el.querySelectorAll('.ab-name__inner'), { clearProps: 'transform,opacity' })
      return
    }
    const items = el.querySelectorAll('.ab-name__inner')
    const tw = gsap.fromTo(
      items,
      { yPercent: 118 },
      {
        yPercent: 0,
        duration: 0.85,
        stagger: 0.06,
        ease: 'power4.out',
        clearProps: 'transform',
      }
    )
    return () => tw.kill()
  }, [ready])

  return (
    <div className="about-page">
      <div ref={introRef} className="ab-intro">
      <GrainTrail rgb={[12, 12, 11]} alpha={0.55} avoidInteractive fadeBottom={180} />
      {/* 01 — Opening Hero: Greeting, Bio & Giant Borderless Cliff Centerpiece */}
      <section className="ab-hero" aria-labelledby="ab-title">
        <div className="ab-hero__copy">
          <h1 ref={heroNameRef} id="ab-title" className="ab-name" aria-label="Hi, I’m Joel.">
            <span className="ab-name__mask" aria-hidden="true">
              <span className="ab-name__inner">Hi,</span>
            </span>{' '}
            <span className="ab-name__mask" aria-hidden="true">
              <span className="ab-name__inner">I’m</span>
            </span>{' '}
            <span className="ab-name__mask" aria-hidden="true">
              <span className="ab-name__inner ab-name__accent">Joel.</span>
            </span>
          </h1>

          <div className="ab-bio" data-reveal-block>
            <p className="ab-bio__lead" data-reveal="lines">
              18, from Bern. Full-stack apprentice at Swiss Post, perfectionist about the small
              interactions, and usually wearing earbuds while I build.
            </p>
          </div>

          <div className="ab-timeline-wrap" data-reveal-block>
            <ul className="ab-jobs" aria-label="Experience timeline" data-reveal="fade">
              {TIMELINE.map((job) => (
                <li key={job.where} className="ab-job">
                  <span className="ab-job__main">
                    <span className="ab-job__where">{job.where}</span>
                    <span className="ab-job__role">{job.role}</span>
                  </span>
                  <span className="ab-job__period">
                    {job.current && <span className="ab-job__dot" aria-hidden="true" />}
                    {job.period}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <figure className="ab-hero__cliff">
          <div className="ab-cliff-stage">
            <CliffAnimation
              ref={cliffRef}
              alt="Black-and-white manga ink illustration of Joel sitting sideways on an ice cliff ledge with an open laptop and wired earbuds"
            />

            <div className={`ab-cliff-callout${ready ? ' is-in' : ''}`}>
              <p className="ab-cliff-note">
                This is me,
                <br />
                coding on top of the world.
              </p>
              <svg
                className="ab-cliff-arrow"
                viewBox="0 0 64 38"
                fill="none"
                aria-hidden="true"
                focusable="false"
              >
                <path
                  className="ab-cliff-arrow__shaft"
                  d="M 4 30 Q 36 30 56 8"
                  pathLength="100"
                />
                <path
                  className="ab-cliff-arrow__head"
                  d="M 48.4 10.5 L 56 8 L 54.9 15.9"
                  pathLength="100"
                />
              </svg>
            </div>
          </div>
        </figure>
      </section>

      {/* 02 — What I Build */}
      <section className="ab-craft" aria-labelledby="ab-craft-title">
        <div className="ab-craft__head" data-reveal-block>
          <h2 id="ab-craft-title" className="ab-craft__title" data-reveal="lines">
            I build apps that look <span className="ab-accent">clean</span> and feel right.
          </h2>
        </div>

        <div className="ab-stack">
          {TECH_GROUPS.map((group) => (
            <div key={group.name} className="ab-stack__group" data-reveal-block>
              <div className="ab-stack__label" data-reveal="fade">
                <h3 className="ab-stack__name">{group.name}</h3>
                <p className="ab-stack__note">{group.note}</p>
              </div>
              <ul className="ab-tech" aria-label={group.name}>
                {group.items.map((name) => (
                  <TechTile key={name} name={name} />
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>
      </div>

      {/* 03 — Off the screen: Corkboard, Vinyl Player & Outro */}
      <OffTheScreen />
    </div>
  )
}
