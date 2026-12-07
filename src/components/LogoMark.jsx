/**
 * The J mark: navy rounded square with a Chewy "J" in Linen sitting in
 * the bottom-right corner (same composition as the original black logo).
 *
 * Geometry is in a 100×100 box. The favicon / app icons in /public were
 * rendered from these exact numbers, so change them together.
 */
export const MARK = {
  radius: 22, // corner radius
  fontSize: 96, // J size
  x: 87, // right edge of the J (text-anchor: end)
  y: 90, // baseline
  stroke: 3, // thickens Chewy's slim J so it reads at favicon size
}

export default function LogoMark({ className = '' }) {
  return (
    <svg className={className} viewBox="0 0 100 100" aria-hidden="true" focusable="false">
      <defs>
        <clipPath id="logo-mark-clip">
          <rect width="100" height="100" rx={MARK.radius} />
        </clipPath>
      </defs>
      <g clipPath="url(#logo-mark-clip)">
        <rect width="100" height="100" style={{ fill: 'var(--ink)' }} />
        <text
          x={MARK.x}
          y={MARK.y}
          textAnchor="end"
          fontSize={MARK.fontSize}
          strokeWidth={MARK.stroke}
          strokeLinejoin="round"
          style={{
            fontFamily: 'var(--font-statement)',
            fill: 'var(--cream)',
            stroke: 'var(--cream)',
          }}
        >
          J
        </text>
      </g>
    </svg>
  )
}
