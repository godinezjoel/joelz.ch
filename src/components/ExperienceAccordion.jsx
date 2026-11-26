import { useState } from 'react'
import './ExperienceAccordion.css'

export const EXPERIENCES = [
  {
    id: 'post-internal',
    company: 'Swiss Post — Internal Solutions',
    role: 'Apprentice Informatiker EFZ, Full Stack',
    period: '2025 – Present',
    lead: 'I’m part of an apprentice team that builds web apps and internal tools for departments across Swiss Post.',
    highlights: [
      'Take tools from the first meeting with a department all the way to production, replacing work that used to be done by hand.',
      'Build both sides: responsive interfaces and the backend integrations behind them.',
      'We run our own sprints, plan the architecture together and review each other’s code.',
    ],
  },
  {
    id: 'post-finance',
    company: 'Swiss Post / PostFinance',
    role: 'Frontend Developer (Angular)',
    period: '2024 – 2025',
    lead: 'Worked on the apps PostFinance uses to manage customers and user accounts, where security comes first.',
    highlights: [
      'Built frontend modules in Angular and TypeScript on top of the PostFinance design system.',
      'Worked on customer and user-management flows that had to meet strict banking security rules.',
      'Learned from senior developers how to structure components, manage state and track down bugs properly.',
    ],
  },
  {
    id: 'post-occ',
    company: 'Swiss Post — Operations Control Center',
    role: 'Incident & Operations Coordinator',
    period: '2024',
    lead: 'An IT operations rotation in Swiss Post’s national Operations Control Center (OCC), where critical systems are monitored around the clock.',
    highlights: [
      'Took incoming alerts and support calls and passed them on to the right engineering team, fast.',
      'Saw up close how serious incidents get diagnosed and handled when systems across the country are affected.',
    ],
  },
  {
    id: 'early-foundations',
    company: 'School & side projects',
    role: 'Where it started',
    period: '2021 – 2024',
    lead: 'Long before the apprenticeship, I was already building things myself to see how they work.',
    highlights: [
      'Made Ghost Shooter, a 3D shooter in Unity and C# with three maps, my own character designs and a tutorial level. It was my final project in 9th grade.',
      'Built my first PC in 7th grade, which is where my interest in how computers work really started.',
    ],
  },
]

export default function ExperienceAccordion() {
  const [openIds, setOpenIds] = useState(() => new Set(['post-internal']))

  const toggle = (id) => {
    setOpenIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) {
        next.delete(id)
      } else {
        next.add(id)
      }
      return next
    })
  }

  return (
    <div className="exp-accordion" role="region" aria-label="Professional Experience">
      {EXPERIENCES.map((item) => {
        const isOpen = openIds.has(item.id)
        return (
          <article
            key={item.id}
            className={`exp-item ${isOpen ? 'is-open' : ''}`}
          >
            <button
              type="button"
              id={`exp-header-${item.id}`}
              className="exp-item__header"
              onClick={() => toggle(item.id)}
              aria-expanded={isOpen}
              aria-controls={`exp-content-${item.id}`}
            >
              <div className="exp-item__title-group">
                <h3 className="exp-item__company">{item.company}</h3>
                <span className="exp-item__role">{item.role}</span>
              </div>

              <div className="exp-item__meta">
                <span className="exp-item__period">{item.period}</span>
                <span className="exp-item__toggle" aria-hidden="true">
                  <svg
                    className="exp-item__icon"
                    width="16"
                    height="16"
                    viewBox="0 0 16 16"
                    fill="none"
                  >
                    <line x1="8" y1="2" x2="8" y2="14" stroke="currentColor" strokeWidth="1.4" />
                    <line x1="2" y1="8" x2="14" y2="8" stroke="currentColor" strokeWidth="1.4" />
                  </svg>
                </span>
              </div>
            </button>

            <div
              id={`exp-content-${item.id}`}
              className="exp-item__collapse"
              role="region"
              aria-labelledby={`exp-header-${item.id}`}
              aria-hidden={!isOpen}
            >
              <div className="exp-item__inner">
                <div className="exp-item__body">
                  <p className="exp-item__lead">{item.lead}</p>
                  {item.highlights?.length > 0 && (
                    <ul className="exp-item__list">
                      {item.highlights.map((highlight, idx) => (
                        <li key={idx}>{highlight}</li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </div>
          </article>
        )
      })}
    </div>
  )
}
