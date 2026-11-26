import { useMemo } from 'react'
import './ZineBarcode.css'

/** Deterministic editorial barcode strip (Supreme / technical catalog motif). */
export default function ZineBarcode({ code = 'JOELZ-2026', label, className = '' }) {
  const bars = useMemo(() => {
    const items = []
    let x = 0
    // Start guard bars
    items.push({ x: 0, w: 2 }, { x: 4, w: 1 })
    x = 7

    for (let i = 0; i < code.length; i++) {
      const ch = code.charCodeAt(i)
      const w1 = (ch % 3) + 1
      const g1 = ((ch >> 2) % 2) + 1
      const w2 = ((ch >> 3) % 3) + 1
      const g2 = ((ch >> 5) % 2) + 1
      items.push({ x, w: w1 })
      x += w1 + g1
      items.push({ x, w: w2 })
      x += w2 + g2
    }

    // End guard bars
    items.push({ x, w: 1 }, { x: x + 3, w: 2 })
    return { items, width: x + 5 }
  }, [code])

  return (
    <div className={`zbar ${className}`.trim()} aria-hidden="true">
      <svg
        className="zbar__svg"
        viewBox={`0 0 ${bars.width} 28`}
        preserveAspectRatio="none"
      >
        {bars.items.map((b, i) => (
          <rect key={i} x={b.x} y={0} width={b.w} height={28} fill="currentColor" />
        ))}
      </svg>
      <span className="zbar__code mono">{label || code}</span>
    </div>
  )
}
