import { useLayoutEffect, useRef } from 'react'
import { gsap, prefersReducedMotion } from '../lib/smoothScroll.js'
import { site } from '../content.js'
import './About.css'

// Editorial statement, revealed word by word on scroll.
const STATEMENT =
  'Apprentice developer at Swiss Post by day. On weekends I chase fresh lines in the Alps. I build web things the same way — fast, precise, and with style.'

const WHAT_I_DO = ['Web development', 'Interfaces & motion', 'Landing pages', 'Motion design videos']
const OFF_SCREEN = ['Skiing', 'Streetwear', 'Football']

export default function About() {
  const root = useRef(null)

  useLayoutEffect(() => {
    if (prefersReducedMotion()) return

    const ctx = gsap.context(() => {
      // Words: faint "untracked snow" -> ink, scrubbed with scroll.
      gsap.fromTo(
        '.about__word',
        { opacity: 0.14 },
        {
          opacity: 1,
          ease: 'none',
          stagger: 0.1,
          scrollTrigger: {
            trigger: '.about__statement',
            start: 'top 80%',
            end: 'bottom 45%',
            scrub: true,
          },
        }
      )

      // Grid items rise in once.
      gsap.from('.about__reveal', {
        y: 40,
        opacity: 0,
        duration: 1.1,
        ease: 'power3.out',
        stagger: 0.12,
        scrollTrigger: { trigger: '.about__grid', start: 'top 80%', once: true },
      })

      // Image settles from a slight zoom.
      gsap.from('.about__img', {
        scale: 1.12,
        ease: 'none',
        scrollTrigger: { trigger: '.about__figure', start: 'top bottom', end: 'bottom top', scrub: true },
      })
    }, root)

    return () => ctx.revert()
  }, [])

  return (
    <section id="about" className="about" ref={root} aria-labelledby="about-title">
      <header className="about__head">
        <h2 id="about-title" className="mono">(03) — About</h2>
        <span className="mono about__coords">{site.coords}</span>
      </header>

      <p className="about__statement">
        <span className="sr-only">{STATEMENT}</span>
        <span aria-hidden="true">
          {STATEMENT.split(' ').map((w, i) => (
            <span className="about__word" key={i}>
              {w}{' '}
            </span>
          ))}
        </span>
      </p>

      <div className="about__grid">
        <figure className="about__figure about__reveal">
          <div className="about__frame">
            <img
              className="about__img"
              src="/images/about.jpg"
              alt="Fresh ski tracks carved into a steep, snow-covered Alpine slope"
              loading="lazy"
              decoding="async"
            />
            <span className="about__crosshair" aria-hidden="true" />
          </div>
          <figcaption className="mono about__caption">
            <span>Fig. 03 — Home slopes</span>
            <span>{site.coords}</span>
          </figcaption>
        </figure>

        <div className="about__lists">
          <div className="about__block about__reveal">
            <h3 className="mono about__label">What I do</h3>
            <ul className="about__do">
              {WHAT_I_DO.map((item, i) => (
                <li key={item}>
                  <span className="mono about__idx">{String(i + 1).padStart(2, '0')}</span>
                  {item}
                </li>
              ))}
            </ul>
          </div>

          <div className="about__block about__reveal">
            <h3 className="mono about__label">Off the screen</h3>
            <ul className="about__off">
              {OFF_SCREEN.map((item) => (
                <li key={item} className="mono">{item}</li>
              ))}
            </ul>
          </div>

          <p className="about__note about__reveal">
            Based in {site.location}. Currently building at Swiss Post and taking on a few
            freelance projects on the side.
          </p>
        </div>
      </div>
    </section>
  )
}
