import { useLayoutEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { gsap, prefersReducedMotion } from '../lib/smoothScroll.js'
import { site } from '../content.js'
import WaterPortrait from '../components/WaterPortrait.jsx'
import ExperienceAccordion from '../components/ExperienceAccordion.jsx'
import Contact from '../sections/Contact.jsx'
import { TOOL_ICON_DATA } from '../data/toolIcons.js'
import './AboutMe.css'

const LANGUAGES = ['German', 'English', 'Spanish']

const ToolIcon = ({ name }) => {
  const data = TOOL_ICON_DATA[name]
  if (!data) return null
  return (
    <svg viewBox={data.viewBox} width="28" height="28" fill="currentColor" role="img">
      {data.paths.map((d, i) => (
        <path key={i} d={d} />
      ))}
    </svg>
  )
}

const TOOLKIT = [
  {
    idx: '01',
    group: 'Languages',
    items: ['JavaScript', 'TypeScript', 'Java', 'Python', 'C#', 'R'],
  },
  {
    idx: '02',
    group: 'Frontend',
    items: ['CSS', 'HTML', 'React', 'Angular', '.NET MAUI'],
  },
  {
    idx: '03',
    group: 'Backend & Cloud',
    items: ['Node.js', 'Spring Boot', 'AWS', 'Azure', 'MySQL', 'Docker'],
  },
  {
    idx: '04',
    group: 'Tools & Creative',
    items: ['Git', 'GitHub', 'Figma', 'Canva', 'Unity'],
  },
]

export default function AboutMe() {
  const rootRef = useRef(null)

  useLayoutEffect(() => {
    if (prefersReducedMotion()) return
    const ctx = gsap.context(() => {
      gsap.from('.aboutme__reveal', {
        y: 28,
        opacity: 0,
        duration: 0.9,
        ease: 'expo.out',
        stagger: 0.08,
      })
      // CTA headline slide up
      gsap.from('.aboutme__cta-line-inner', {
        yPercent: 110,
        duration: 1.2,
        ease: 'expo.out',
        stagger: 0.12,
        scrollTrigger: { trigger: '.aboutme__cta', start: 'top 88%', once: true },
      })
    }, rootRef)
    return () => ctx.revert()
  }, [])

  const openContact = () => {
    window.dispatchEvent(new CustomEvent('joelz:open-contact'))
  }

  return (
    <>
      <main id="main" className="aboutme" ref={rootRef}>
      <div className="aboutme__head aboutme__reveal">
        <h1 className="aboutme__title">
          Behind the <em>goggles.</em>
        </h1>
      </div>

      {/* Section 1: Sticky portrait left, scrolling bio + toolkit right */}
      <div className="aboutme__grid">
        <div className="aboutme__figure aboutme__reveal">
          <WaterPortrait
            gearImage={site.aboutPortrait.gearImage}
            faceImage={site.aboutPortrait.faceImage}
            alt={site.aboutPortrait.alt}
          />
        </div>

        <div className="aboutme__col">
          <p className="aboutme__lead aboutme__reveal">
            I&rsquo;m Joel, 18, from Bern. I&rsquo;m training to be an application developer
            (Informatiker EFZ) at Swiss Post, and I build my own apps on the side, like the gym
            tracker I use every session.
          </p>

          <p className="aboutme__copy aboutme__reveal">
            It started with a self-built PC in 7th grade and a Unity game for my final school
            project. The apprenticeship is where it really took off: banking frontends, internal
            tools, and a side project that&rsquo;s never far away. I also grew a faceless social
            media account to 26k followers, which taught me a lot about what keeps people&rsquo;s
            attention.
          </p>

          <p className="aboutme__copy aboutme__reveal">
            For me it&rsquo;s all about the aesthetics. I love websites that look good, and I sweat
            the small details until mine do too. The same goes for photography: I like going out
            and shooting pictures that just look right. If I weren&rsquo;t a developer, I&rsquo;d
            probably be a Mediamatiker, the Swiss apprenticeship in media and design, and that
            might be where I head after this one.
          </p>

          <p className="aboutme__copy aboutme__reveal">
            I&rsquo;m half Swiss, half Guatemalan. My dad is from Guatemala, so I grew up with
            Spanish and with his food. Tamales are my favourite, and if you ever get the chance
            to try them, do.
          </p>

          <p className="aboutme__copy aboutme__reveal">
            Off screen you&rsquo;ll find me skiing at First in Grindelwald or elsewhere in the
            Jungfrau region, at the gym, or out with friends. I&rsquo;m also really into
            fashion.
          </p>

          <div className="aboutme__block aboutme__reveal">
            <h2 className="mono aboutme__label">Toolkit</h2>
            <div className="aboutme__toolkit">
              {TOOLKIT.map((cat) => (
                <div key={cat.idx} className="aboutme__tool-group">
                  <h3 className="mono aboutme__tool-head">
                    <span>{cat.idx}</span> — {cat.group}
                  </h3>
                  <ul className="aboutme__tools-grid">
                    {cat.items.map((tool) => (
                      <li key={tool} className="aboutme__tool-card">
                        <span className="aboutme__tool-icon" aria-hidden="true">
                          <ToolIcon name={tool} />
                        </span>
                        <span className="aboutme__tool-name">{tool}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>

          <div className="aboutme__block aboutme__reveal">
            <h2 className="mono aboutme__label">Languages</h2>
            <ul className="aboutme__off">
              {LANGUAGES.map((item) => (
                <li key={item} className="mono">{item}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* Section 2: Flipped 2-col layout — Experience list left, sticky header right */}
      <section className="aboutme__experience aboutme__reveal" aria-labelledby="exp-heading">
        <div className="aboutme__exp-list">
          <ExperienceAccordion />
        </div>

        <aside className="aboutme__exp-side">
          <h2 id="exp-heading" className="aboutme__exp-title">
            Track <em>record.</em>
          </h2>
          <p className="aboutme__exp-note">
            It started with a self-built PC and a Unity game. Today I ship Angular and
            full-stack apps that real teams use every day.
          </p>
          <div className="aboutme__exp-status mono">
            <span className="aboutme__dot" aria-hidden="true" />
            <span>Informatiker EFZ &middot; in training</span>
          </div>
        </aside>
      </section>

      {/* Section 3: Closing CTA band */}
      <section className="aboutme__cta aboutme__reveal" aria-labelledby="about-cta-heading">
        <h2 id="about-cta-heading" className="aboutme__cta-title">
          <span className="aboutme__cta-line">
            <span className="aboutme__cta-line-inner">Let&rsquo;s work</span>
          </span>
          <span className="aboutme__cta-line">
            <span className="aboutme__cta-line-inner">
              <em className="aboutme__cta-accent">together<span className="aboutme__cta-q">.</span></em>
            </span>
          </span>
        </h2>

        <div className="aboutme__cta-actions">
          <button type="button" className="btn btn--solid btn--lg aboutme__cta-btn" onClick={openContact}>
            Get in touch
          </button>
          <Link to="/#work" className="btn btn--lg aboutme__cta-ghost">
            View selected work
          </Link>
        </div>
      </section>
      </main>
      <Contact />
    </>
  )
}
