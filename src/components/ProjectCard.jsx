import './ProjectCard.css'

/** A single project rendered as a release poster. Whole card is one link. */
export default function ProjectCard({ project, total }) {
  const { id, title, kind, year, stack, summary, coords, image, accent } = project
  const pad = (n) => String(n).padStart(2, '0')

  // Hide a missing image so the cobalt frame shows through
  const onError = (e) => {
    e.currentTarget.style.display = 'none'
  }

  return (
    <a
      href="#"
      className={`poster poster--${accent}`}
      aria-label={`${title} — ${kind}, ${year}. View project`}
    >
      <div className="poster__frame">
        <div className="poster__parallax">
          <img
            className="poster__img"
            src={image}
            alt=""
            loading="lazy"
            decoding="async"
            onError={onError}
          />
        </div>
        <span className="poster__tint" aria-hidden="true" />
        <span className="poster__dots" aria-hidden="true" />

        {/* Poster furniture over the image */}
        <span className="poster__corner poster__corner--tl mono" aria-hidden="true">
          Drop {id}/{pad(total)}
        </span>
        <span className="poster__corner poster__corner--tr mono" aria-hidden="true">
          {coords}
        </span>
        <svg className="poster__mark" viewBox="0 0 100 100" aria-hidden="true">
          <circle cx="50" cy="50" r="38" />
          <line x1="50" y1="0" x2="50" y2="100" />
          <line x1="0" y1="50" x2="100" y2="50" />
        </svg>
        <span className="poster__cta mono" aria-hidden="true">
          View project <span className="poster__arrow">→</span>
        </span>
      </div>

      <div className="poster__body">
        <span className="poster__num poster__reveal" aria-hidden="true">{id}</span>
        <div className="poster__text">
          <h3 className="poster__title poster__reveal">{title}</h3>
          <p className="poster__meta mono poster__reveal">
            <span>{kind}</span>
            <span>{year}</span>
            <span>{stack.join(' / ')}</span>
          </p>
          <p className="poster__summary poster__reveal">{summary}</p>
        </div>
      </div>
    </a>
  )
}
