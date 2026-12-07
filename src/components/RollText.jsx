import './RollText.css'

/**
 * Editorial per-letter vertical roll on parent hover/focus.
 * Keeps native text in `.sr-only` for clean accessibility while rolling
 * visual glyph pairs inside `overflow: clip` slots.
 */
export default function RollText({ text, className = '' }) {
  const chars = [...String(text ?? '')]
  return (
    <span className={`roll-text${className ? ` ${className}` : ''}`}>
      <span className="sr-only">{text}</span>
      <span className="roll-text__visual" aria-hidden="true">
        {chars.map((ch, i) => {
          const glyph = ch === ' ' ? '\u00A0' : ch
          return (
            <span key={i} className="roll-text__slot" style={{ '--ri': i }}>
              <span className="roll-text__top">{glyph}</span>
              <span className="roll-text__bot">{glyph}</span>
            </span>
          )
        })}
      </span>
    </span>
  )
}
