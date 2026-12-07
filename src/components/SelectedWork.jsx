import { useRef, useState } from 'react'
import { site } from '../site.js'
import TextLink from './ui/TextLink.jsx'
import { useReveal } from '../lib/reveal.js'
import './SelectedWork.css'

const PROJECTS = [
  {
    idx: '01',
    title: 'Internal Solutions',
    org: 'Swiss Post',
    role: 'Full-stack',
    stack: ['React', 'Spring Boot', 'TypeScript', 'MySQL'],
    period: '2025 – now',
    summary:
      'Building internal full-stack applications used daily across Swiss Post — clean interfaces backed by real production services.',
  },
  {
    idx: '02',
    title: 'PostFinance Frontend',
    org: 'Swiss Post',
    role: 'Frontend',
    stack: ['Angular', 'TypeScript', 'HTML / CSS'],
    period: '2024 – 2025',
    summary:
      'Modular frontend development in Angular, focusing on accessible components, predictable state, and crisp responsive layouts.',
  },
  {
    idx: '03',
    title: 'joelz.ch',
    org: 'Personal',
    role: 'Design & Code',
    stack: ['React', 'GSAP', 'Lenis', 'Motion'],
    period: '2026',
    summary:
      'This site. Designed and coded from scratch, from the layout to every animation.',
  },
  {
    idx: '04',
    title: 'Ghost Shooter',
    org: 'Personal',
    role: '3D Game',
    stack: ['Unity', 'C#'],
    period: '9th grade',
    summary:
      'A 3D shooter built from scratch in Unity and C# — enemy behaviour, level progression, and the project that started it all.',
  },
]

/**
 * Editorial 12-column Selected Work index on the Home page (#work).
 * Quiet rows (name + one meta line) that expand smoothly on click/tap to reveal
 * context and stack tags, without fake mockups or visual clutter.
 */
export default function SelectedWork() {
  const rootRef = useRef(null)
  const [openIdx, setOpenIdx] = useState(0)
  useReveal(rootRef)

  const github = site.socials.find((s) => s.label === 'GitHub')?.href

  return (
    <section ref={rootRef} id="work" className="work" aria-labelledby="work-title">
      <div className="work__head" data-reveal-block>
        <div className="work__intro">
          <h2 id="work-title" className="work__title" data-reveal="lines">
            Things I’ve <span className="work__accent">built.</span>
          </h2>
        </div>
      </div>

      <ol className="work__list" data-reveal-block>
        {PROJECTS.map((item, i) => {
          const isOpen = openIdx === i
          return (
            <li
              key={item.idx}
              className={`work__item${isOpen ? ' is-open' : ''}`}
              data-reveal="fade"
            >
              <button
                type="button"
                className="work__row"
                aria-expanded={isOpen}
                onClick={() => setOpenIdx(isOpen ? -1 : i)}
              >
                <span className="work__main">
                  <span className="work__name">{item.title}</span>
                  <span className="work__meta">
                    {item.org} · {item.role} · {item.period}
                  </span>
                </span>
                <span className="work__toggle" aria-hidden="true">
                  {isOpen ? '−' : '+'}
                </span>
              </button>

              <div className="work__panel" aria-hidden={!isOpen}>
                <div className="work__panel-inner">
                  <div className="work__details">
                    <p className="work__summary">{item.summary}</p>
                    <ul className="work__stack" aria-label="Tech stack">
                      {item.stack.map((tech) => (
                        <li key={tech} className="work__chip">
                          {tech}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            </li>
          )
        })}
      </ol>

      <div className="work__foot" data-reveal-block>
        <p className="work__foot-note" data-reveal="fade">
          Most production work lives behind internal repos — happy to walk through architecture live.
        </p>
        <div className="work__foot-links" data-reveal="fade">
          <TextLink href="#contact">Ask about a project</TextLink>
          {github && (
            <TextLink href={github} target="_blank" rel="noreferrer" muted>
              GitHub
            </TextLink>
          )}
        </div>
      </div>
    </section>
  )
}
