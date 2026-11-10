import { useLayoutEffect, useRef } from 'react'
import { projects, site } from '../content.js'
import { gsap, prefersReducedMotion } from '../lib/smoothScroll.js'
import ProjectCard from '../components/ProjectCard.jsx'
import './Projects.css'

/** (02) Selected work — projects presented as release posters. */
export default function Projects() {
  const root = useRef(null)

  useLayoutEffect(() => {
    if (prefersReducedMotion()) return

    const ctx = gsap.context(() => {
      // Header: lines rise out of their masks
      gsap.from('.work__heading-line > span', {
        yPercent: 110,
        duration: 1.2,
        ease: 'expo.out',
        stagger: 0.08,
        scrollTrigger: { trigger: '.work__header', start: 'top 80%' },
      })

      gsap.utils.toArray('.poster').forEach((card) => {
        const frame = card.querySelector('.poster__frame')
        const inner = card.querySelector('.poster__parallax')
        const meta = card.querySelectorAll('.poster__reveal')

        // Reveal: frame unmasks bottom → top, card settles up
        const tl = gsap.timeline({
          scrollTrigger: { trigger: card.parentElement, start: 'top 85%' },
        })
        tl.from(card, { y: 60, duration: 1.4, ease: 'power3.out' }, 0)
          .fromTo(
            frame,
            { clipPath: 'inset(100% 0% 0% 0%)' },
            { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.4, ease: 'expo.out' },
            0,
          )
          .from(
            meta,
            { opacity: 0, y: 16, duration: 0.9, ease: 'power3.out', stagger: 0.06 },
            0.35,
          )

        // Image parallax inside the frame
        gsap.fromTo(
          inner,
          { yPercent: -6 },
          {
            yPercent: 6,
            ease: 'none',
            scrollTrigger: { trigger: card, start: 'top bottom', end: 'bottom top', scrub: true },
          },
        )
      })
    }, root)

    return () => ctx.revert()
  }, [])

  return (
    <section id="work" className="work" ref={root} aria-labelledby="work-title">
      <header className="work__header">
        <div className="work__labels">
          <p className="mono">(02) — Selected work</p>
          <p className="mono work__coords">{site.coords}</p>
          <p className="mono work__count">
            {String(projects.length).padStart(2, '0')} drops
          </p>
        </div>
        <h2 id="work-title" className="work__heading">
          <span className="work__heading-line"><span>Lines</span></span>
          <span className="work__heading-line"><span>I've drawn.</span></span>
        </h2>
      </header>

      <ol className="work__grid">
        {projects.map((project, i) => (
          <li key={project.id} className={`work__item work__item--${(i % 3) + 1}`}>
            <ProjectCard project={project} total={projects.length} />
          </li>
        ))}
      </ol>
    </section>
  )
}
