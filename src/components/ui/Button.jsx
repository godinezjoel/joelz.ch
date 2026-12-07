import Magnet from '../reactbits/Magnet.jsx'
import './Button.css'

/** The one magnetic pull every button shares. Spread it on a <Magnet> you place yourself. */
export const BUTTON_MAGNET = { padding: 40, magnetStrength: 3.5, maxOffset: 7 }

/**
 * Start the hover fill where the pointer enters, and shrink it back toward
 * where it leaves. Sets --bx / --by (origin) and --br (fill diameter).
 */
export function setFillOrigin(e) {
  const el = e.currentTarget
  const r = el.getBoundingClientRect()
  const x = e.clientX - r.left
  const y = e.clientY - r.top
  const diameter = Math.hypot(Math.max(x, r.width - x), Math.max(y, r.height - y)) * 2.1
  el.style.setProperty('--bx', `${x.toFixed(1)}px`)
  el.style.setProperty('--by', `${y.toFixed(1)}px`)
  el.style.setProperty('--br', `${diameter.toFixed(1)}px`)
}

/**
 * The site's ink button: crisp 3px corners, uppercase label, a circular fill
 * that grows from the cursor, and a magnetic pull.
 *
 * - `size`: 'md' (44px, header) or 'lg' (52px, primary actions)
 * - `as`: element or component to render ('button', 'a', PortalLink, ...)
 * - `magnet={false}`: skip the built-in <Magnet>, e.g. when something else must
 *   sit between the magnet and the button (wrap it yourself with BUTTON_MAGNET)
 * - `wrapperClassName`: class for the magnet wrapper (layout lives there)
 */
export default function Button({
  as: Comp = 'button',
  size = 'md',
  magnet = true,
  wrapperClassName = '',
  className = '',
  onPointerEnter,
  onPointerLeave,
  children,
  ...rest
}) {
  const button = (
    <Comp
      {...(Comp === 'button' && !rest.type ? { type: 'button' } : null)}
      className={`btn btn--${size}${className ? ` ${className}` : ''}`}
      onPointerEnter={(e) => {
        setFillOrigin(e)
        onPointerEnter?.(e)
      }}
      onPointerLeave={(e) => {
        setFillOrigin(e)
        onPointerLeave?.(e)
      }}
      {...rest}
    >
      {children}
    </Comp>
  )

  if (!magnet) return button
  return (
    <Magnet {...BUTTON_MAGNET} wrapperClassName={wrapperClassName}>
      {button}
    </Magnet>
  )
}
