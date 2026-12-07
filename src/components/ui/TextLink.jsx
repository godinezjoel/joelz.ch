import SketchUnderline from '../SketchUnderline.jsx'
import { primeSweepUnderline, setUnderlineOrigin } from '../underlineOrigin.js'
import './TextLink.css'

/**
 * The one text link: a hand-drawn ink underline.
 *
 * - `variant="caps"` (default): small uppercase UI link (nav, "More about me",
 *   socials). The underline draws in from where the cursor enters.
 * - `variant="inline"`: a link inside a sentence. Takes the surrounding text
 *   style; the underline is always drawn, the link dims slightly on hover.
 * - `variant="large"`: big standalone text such as an email address. Takes the
 *   surrounding text style; wide underline drawn in on hover.
 * - `sweep`: draw in left-to-right, sweep out to the right (footer email)
 * - `muted`: quieter colour until hovered
 * - `as`: element or component to render ('a', PortalLink, Link, 'button', ...)
 */
export default function TextLink({
  as: Comp = 'a',
  variant = 'caps',
  sweep = false,
  muted = false,
  className = '',
  onPointerEnter,
  onPointerLeave,
  onFocus,
  children,
  ...rest
}) {
  const wide = variant !== 'caps'
  const mode = variant === 'inline' ? 'static' : sweep ? 'sweep' : 'origin'
  const tracksOrigin = mode === 'origin'

  const classes = [
    'tlink',
    `tlink--${variant}`,
    muted && 'tlink--muted',
    className,
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <Comp
      {...(Comp === 'button' && !rest.type ? { type: 'button' } : null)}
      className={classes}
      onPointerEnter={(e) => {
        if (tracksOrigin) setUnderlineOrigin(e)
        if (mode === 'sweep') primeSweepUnderline(e)
        onPointerEnter?.(e)
      }}
      onPointerLeave={(e) => {
        if (tracksOrigin) setUnderlineOrigin(e)
        onPointerLeave?.(e)
      }}
      onFocus={(e) => {
        if (mode === 'sweep') primeSweepUnderline(e)
        onFocus?.(e)
      }}
      {...rest}
    >
      {children}
      <SketchUnderline variant={wide ? 'wide' : 'default'} mode={mode} />
    </Comp>
  )
}
