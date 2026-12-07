/**
 * Snap a collapsed `.sketch-underline` to `pct` without animating so the next
 * hover/focus reveal draws outward from the new entry point instead of the
 * previous exit point. Skipped if the underline is already visible or mid-move.
 */
function snapIfCollapsed(el, pct) {
  const svg = el.querySelector('.sketch-underline')
  if (!svg) return
  const cp = getComputedStyle(svg).clipPath
  if (!cp || !cp.startsWith('inset(')) return
  const parts = cp.slice(6, cp.lastIndexOf(')')).trim().split(/\s+/)
  const right = parseFloat(parts[1] ?? parts[0])
  const left = parseFloat(parts[3] ?? parts[1] ?? parts[0])
  if (Number.isNaN(right) || Number.isNaN(left) || right + left < 92) return

  svg.style.transition = 'none'
  svg.style.clipPath = `inset(-4px ${(100 - pct).toFixed(1)}% -4px ${pct.toFixed(1)}%)`
  svg.getBoundingClientRect()
  svg.style.transition = ''
  svg.style.clipPath = ''
}

/**
 * Pointer handler for links with a hand-drawn sketch underline. Stores where
 * the cursor crossed the link's edge, horizontally only, as `--ux` / `--uxr`.
 * The sketch underline reveals outward from that point along the bottom without
 * distorting the drawn curve: from the middle it spreads both ways, from the
 * left edge it draws to the right.
 *
 * Use it for both enter and leave so the line also retracts toward the point
 * where the cursor leaves, like the Contact button's fill.
 */
export function setUnderlineOrigin(e) {
  const el = e.currentTarget
  const r = el.getBoundingClientRect()
  if (!r.width) return
  const pct = Math.min(100, Math.max(0, ((e.clientX - r.left) / r.width) * 100))
  const isEnter = e.type === 'pointerenter'
  if (isEnter) snapIfCollapsed(el, pct)
  el.style.setProperty('--ux', `${pct.toFixed(1)}%`)
  el.style.setProperty('--uxr', `${(100 - pct).toFixed(1)}%`)
}

/**
 * Enter/focus handler for sweep-mode underlines (draw in left-to-right, sweep
 * out to the right on leave, e.g. the footer email).
 */
export function primeSweepUnderline(e) {
  snapIfCollapsed(e.currentTarget, 0)
}
