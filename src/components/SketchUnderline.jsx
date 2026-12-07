import './SketchUnderline.css'

/**
 * Hand-drawn ink squiggle underline matching the sketch style on /about.
 *
 * - `variant="default"` matches `.story-squiggle` for short/medium labels
 *   (nav links, CTA links, turntable controls).
 * - `variant="wide"` keeps the same organic wave rhythm across longer text
 *   (email addresses, inline links) without stretching out the curves.
 * - `mode="origin"` (default) reveals from `--ux` (set by underlineOrigin.js)
 *   or left-to-right when `--ux` is unset.
 * - `mode="sweep"` draws in left-to-right on hover/focus and sweeps out to
 *   the right on leave (paired with `primeSweepUnderline`).
 * - `mode="static"` renders always drawn (for resting inline links).
 */
const PATHS = {
  default: {
    viewBox: '-2 0 104 12',
    d: 'M2 8 C 12 2, 20 12, 31 6 S 48 1, 59 7 S 80 11, 98 4',
  },
  wide: {
    viewBox: '-2 0 184 12',
    d: 'M2 8 C 14 2, 24 11, 37 6 S 58 2, 71 7 S 94 11, 110 5 S 136 3, 148 8 S 167 10, 178 4',
  },
}

export default function SketchUnderline({
  variant = 'default',
  mode = 'origin',
  className = '',
}) {
  const { viewBox, d } = PATHS[variant] ?? PATHS.default
  const classes = [
    'sketch-underline',
    variant !== 'default' && `sketch-underline--${variant}`,
    mode !== 'origin' && `sketch-underline--${mode}`,
    className,
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <svg
      className={classes}
      viewBox={viewBox}
      preserveAspectRatio="none"
      aria-hidden="true"
      focusable="false"
    >
      <path d={d} />
    </svg>
  )
}
