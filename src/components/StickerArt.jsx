/**
 * Hand-drawn stickers for the "Off the screen" pinwall: black marker on
 * paper, die-cut along the drawing. Only the print is drawn here; the white
 * paper edge comes from the shared #ots-cut filter (<StickerDefs />), which
 * grows the drawing's outline and roughens it a little, like a hand cut.
 *
 * Per sticker: `w` = width as a % of the board, `vb` = viewBox,
 * `cut: false` for things that are pinned rather than stuck (the note).
 * Keep about 8 units of room inside the viewBox for the paper edge.
 */

/* Hand-drawn twin-tip silhouettes for the Faction Prodigy 1 pair (subtle organic hand-sketched asymmetry) */
const PRODIGY_LEFT =
  'M30.4 13.2 C38.8 12.8 44.4 18.6 44.6 31.2 C45.0 54.5 41.8 83.5 41.3 114.5 C40.9 145.5 44.8 176.5 44.5 198.8 C44.2 212.2 39.6 220.4 31.9 220.1 C23.6 219.7 19.2 212.0 18.9 198.2 C18.6 175.8 22.3 145.2 21.8 114.8 C21.3 84.2 17.8 54.5 18.3 31.0 C18.7 18.8 22.4 13.5 30.4 13.2 Z'
const PRODIGY_RIGHT =
  'M71.5 14.6 C79.8 14.3 84.3 20.4 84.1 32.8 C83.8 55.6 80.1 85.4 80.3 116.8 C80.5 147.8 83.4 177.8 82.8 200.2 C82.2 213.6 77.5 221.5 69.8 221.1 C61.9 220.7 57.4 213.0 57.7 199.4 C58.0 177.2 61.3 147.4 60.8 116.2 C60.3 85.2 57.2 55.6 57.6 32.6 C58.0 20.1 63.3 14.9 71.5 14.6 Z'

const HEART = 'M118 30 C112 18 96 20 100 34 C102 42 112 48 118 54 C124 48 134 42 136 34 C140 20 124 18 118 30 Z'

/* Slightly uneven hand-drawn keycap path (deterministic jitter per key) */
function sketchKey(x, y, w, h, seed) {
  const j = (n) => ((((seed * 73 + n * 37) % 11) - 5) * 0.24)
  const f = (v) => v.toFixed(1)
  const x0 = x + j(1)
  const y0 = y + j(2)
  const x1 = x + w + j(3)
  const y1 = y + j(4)
  const x2 = x + w + j(5)
  const y2 = y + h + j(6)
  const x3 = x + j(7)
  const y3 = y + h + j(8)
  const mx = (x0 + x1) / 2
  const my = (y0 + y3) / 2
  return `M${f(x0)} ${f(y0 + 1.6)} Q${f(mx)} ${f(y0 - 0.6 + j(9))} ${f(x1)} ${f(y1 + 1.4)} Q${f(x1 + 0.6 + j(10))} ${f(my)} ${f(x2)} ${f(y2 - 1.4)} Q${f(mx)} ${f(y2 + 0.6 + j(11))} ${f(x3)} ${f(y3 - 1.3)} Q${f(x0 - 0.6 + j(12))} ${f(my)} ${f(x0)} ${f(y0 + 1.6)} Z`
}

/* Chunky hand-sketched mechanical keyboard rows: [width, accent] */
const KB_ROWS = [
  { y: 44, h: 12, keys: [[17, 'ink'], [16], [16], [16], [16], [16], [16], [16], [23]] },
  { y: 60.5, h: 12, keys: [[23], [16], [16], [16], [16], [16], [16], [16], [17]] },
  { y: 77, h: 12, keys: [[26], [16], [16], [16], [16], [16], [16], [34, 'hatch']] },
  { y: 93.5, h: 11.5, keys: [[20], [17], [65, 'space'], [15], [14.5], [14.5], [14.5]] },
]

/* A stamp: paper with a perforated edge (holes punched by a mask), and a
   thin frame inside. Children draw the picture in the 4…w+4 box. */
function Stamp({ id, w, h, children }) {
  const step = 8
  const holes = []
  for (let x = 4 + step / 2; x < w + 4; x += step) holes.push([x, 4], [x, h + 4])
  for (let y = 4 + step / 2; y < h + 4; y += step) holes.push([4, y], [w + 4, y])
  return (
    <>
      <defs>
        <mask id={`stamp-${id}`}>
          <rect x="0" y="0" width={w + 8} height={h + 8} fill="#fff" />
          {holes.map(([x, y]) => (
            <circle key={`${x}-${y}`} cx={x} cy={y} r="2.6" fill="#000" />
          ))}
        </mask>
      </defs>
      <g mask={`url(#stamp-${id})`}>
        <rect className="paper" x="4" y="4" width={w} height={h} />
        <rect className="stamp-frame" x="10" y="10" width={w - 12} height={h - 12} />
        {children}
      </g>
    </>
  )
}

/* Round cancellation with wavy lines, half over the picture */
function Postmark({ cx, cy, town }) {
  return (
    <g className="postmark">
      <circle cx={cx} cy={cy} r="15" />
      <circle cx={cx} cy={cy} r="11" />
      <text x={cx} y={cy + 2.5} textAnchor="middle" fontSize="6">
        {town}
      </text>
      <path d={`M${cx - 52} ${cy - 6} q6 -4 12 0 t12 0 t12 0 t12 0 M${cx - 52} ${cy} q6 -4 12 0 t12 0 t12 0 t12 0 M${cx - 52} ${cy + 6} q6 -4 12 0 t12 0 t12 0 t12 0`} />
    </g>
  )
}

export const STICKER_ART = {
  /* Me, lifting my name */
  me: {
    w: 15,
    vb: '0 0 172 218',
    art: (
      <>
        <path className="line-ink" strokeWidth="5" d="M10 24 L162 18" />
        <text className="t-marker ink-text" x="14" y="66" fontSize="64">
          joel
        </text>
        <path className="line-ink" strokeWidth="9" d="M46 70 L48 98 L66 114 M120 66 L116 98 L100 114" />
        <circle className="ink" cx="83" cy="120" r="15" />
        <path className="line-ink" strokeWidth="3.5" d="M73 109 L64 95 M79 106 L77 90 M87 106 L92 91 M93 110 L104 98" />
        <circle className="paper" cx="78" cy="119" r="2.6" />
        <circle className="paper" cx="88" cy="119" r="2.6" />
        <path className="line-ink" strokeWidth="10" d="M66 114 L83 142 L100 114 M83 134 L83 162 L64 178 L62 202 L46 204 M83 162 L104 174 L114 198 L130 200" />
      </>
    ),
  },

  /* Hand-drawn Faction Prodigy 1 twin-tip skis: black topsheet, ff + FACTION tips, Walkman & headphones, hatched lower graphic, white tails with 1 */
  skis: {
    w: 7.9,
    vb: '0 0 102 234',
    art: (
      <>
        <defs>
          <clipPath id="ots-ski-l">
            <path d={PRODIGY_LEFT} />
          </clipPath>
          <clipPath id="ots-ski-r">
            <path d={PRODIGY_RIGHT} />
          </clipPath>
        </defs>

        {/* Unified white paper backing so the pair cuts out as one clean hand-cut sticker */}
        <path
          className="paper"
          d="M30.4 13.2 C38.8 12.8 44.4 18.6 44.6 31.2 L51 40 L57.6 32.6 C58.0 20.1 63.3 14.9 71.5 14.6 C79.8 14.3 84.3 20.4 84.1 32.8 C83.8 55.6 80.1 85.4 80.3 116.8 C80.5 147.8 83.4 177.8 82.8 200.2 C82.2 213.6 77.5 221.5 69.8 221.1 C61.9 220.7 57.4 213.0 57.7 199.4 L51 190 L44.5 198.8 C44.2 212.2 39.6 220.4 31.9 220.1 C23.6 219.7 19.2 212.0 18.9 198.2 C18.6 175.8 22.3 145.2 21.8 114.8 C21.3 84.2 17.8 54.5 18.3 31.0 C18.7 18.8 22.4 13.5 30.4 13.2 Z"
        />

        {/* LEFT SKI */}
        <g clipPath="url(#ots-ski-l)">
          {/* Matte black topsheet */}
          <path className="ink" d={PRODIGY_LEFT} />

          {/* Upper-left Faction twin-F monogram */}
          <path
            className="line-paper"
            style={{ strokeWidth: 2.3 }}
            d="M25.6 44.2 L25.9 33.8 C25.9 31.0 24.5 29.8 22.3 30.0 M29.7 44.2 L29.4 33.8 C29.4 31.0 30.8 29.8 33.0 30.1 M22.6 35.8 L32.7 35.3"
          />

          {/* Tilted retro cassette player (Walkman) bleeding across to right ski */}
          <g transform="translate(33.5 81) rotate(-38)">
            {/* Tactile top transport buttons */}
            <path className="paper" d="M-9.5 -11 L-9.5 -13.9 L-5.2 -14.0 L-5.0 -11 M-2.8 -11.1 L-2.7 -14.1 L1.8 -14.1 L1.9 -11.1 M4.0 -11.0 L4.1 -13.5 L8.2 -13.4 L8.2 -10.9" />
            <path className="line-ink" style={{ strokeWidth: 1.15 }} d="M-9.5 -11 L-9.5 -13.8 L-5.2 -13.9 L-5.0 -11 M-2.8 -11.1 L-2.7 -14.0 L1.8 -14.0 L1.9 -11.1" />
            {/* Main Walkman casing */}
            <path
              className="paper"
              d="M-13.6 -10.8 Q0 -11.9 13.6 -10.4 Q14.6 1 13.6 13.4 Q0 14.5 -13.4 13.2 Q-14.4 1 -13.6 -10.8 Z"
            />
            <path
              className="line-ink"
              style={{ strokeWidth: 1.45 }}
              d="M-13.6 -10.8 Q0 -11.9 13.6 -10.4 Q14.6 1 13.6 13.4 Q0 14.5 -13.4 13.2 Q-14.4 1 -13.6 -10.8 Z"
            />
            {/* Cassette deck door seam, window & tape spools */}
            <path className="line-ink" style={{ strokeWidth: 1.25 }} d="M-12.2 -5.2 Q0 -5.9 12.2 -5.0 M-7.2 -1.8 L7.2 -2.1 L6.8 8.0 L-7.4 8.3 Z" />
            <circle className="ink" cx="-2.6" cy="3.1" r="1.8" />
            <circle className="ink" cx="3.1" cy="2.9" r="1.8" />
            {/* Sketchy metallic body shading ticks */}
            <path
              className="line-ink"
              style={{ strokeWidth: 0.95 }}
              d="M-11.2 -8.6 L-4.5 -8.8 M1.5 -8.6 L9.8 -8.4 M-11.5 -1.4 L-9.2 -1.5 M-11.5 1.8 L-9.2 1.7 M-11.5 5.0 L-9.2 4.9 M-11.4 8.0 L-9.2 7.9 M-10.6 11.2 L9.8 10.8 M9.2 -1.2 L11.8 -1.3 M9.2 2.0 L11.8 1.9 M9.2 5.2 L11.8 5.1 M9.2 8.2 L11.8 8.1"
            />
          </g>

          {/* Looping headphone cord swinging from Walkman toward right ski */}
          <path
            className="line-paper"
            style={{ strokeWidth: 2.1 }}
            d="M32.4 94.5 C26.8 99.8 29.6 107.6 36.8 106.5 C41.4 105.8 43.4 103.6 46 102.4"
          />

          {/* Subtle center mount ticks & badge */}
          <path className="line-paper" style={{ strokeWidth: 1.1 }} d="M23.6 123.2 L26.2 123.1 M23.7 127.0 L25.9 127.0 M28.8 129.8 L34.4 129.7" />
          <path className="paper" d="M29.6 123.5 L33.5 123.4 L33.6 127.4 L29.7 127.5 Z" />

          {/* Lower dithered / hatched graphic rising diagonally */}
          <path className="paper" d="M17 161.5 L45 144.8 L46 182.6 L17 182.6 Z" />
          {/* Hand-drawn diagonal halftone hatching */}
          <path
            className="line-ink"
            style={{ strokeWidth: 1.35 }}
            d="M36 151.5 L44 146.8 M28.5 159.0 L43.8 150.0 M20.5 167.0 L43.8 153.6 M19 171.4 L43.8 157.2 M19 175.6 L44.2 161.2 M19.5 179.4 L44.5 165.0 M23.8 181.4 L44.5 169.0 M29.8 181.6 L44.5 173.0 M35.8 181.8 L44.5 176.6"
          />
          {/* Cross-hatched checkerboard pocket at bottom-right */}
          <path
            className="line-ink"
            style={{ strokeWidth: 1.15 }}
            d="M32 169 L37.6 179.6 M35.8 167.0 L41.5 178.6 M39.6 165.4 L44.2 174.5 M28.2 172.6 L33.0 180.8"
          />
          {/* Bold black diagonal slashes & dark pixel flecks */}
          <path
            className="line-ink"
            style={{ strokeWidth: 3.1 }}
            d="M20.2 171.6 L40.6 160.2 M29.6 175.2 L39.6 169.8"
          />
          <path
            className="ink"
            d="M24.2 157.4 L28.0 155.2 L29.2 157.5 L25.4 159.7 Z M34.8 153.5 L38.4 151.8 L39.4 154.0 L35.8 155.8 Z M21.4 177.4 L24.6 177.0 L25.0 179.6 L21.6 180.0 Z"
          />

          {/* Crisp white tail block & subtle spec line */}
          <path className="paper" d="M16 182.4 Q31.5 181.5 46 182.6 L46 222 L16 222 Z" />
          <path className="line-ink" style={{ strokeWidth: 1.55 }} d="M17 182.4 Q31.5 181.5 46 182.6" />
          <path className="line-ink" style={{ strokeWidth: 0.95 }} d="M21.8 186.9 L41.2 186.7 M22.2 189.4 L25.2 189.3 M38.2 189.3 L40.8 189.2" />
        </g>

        {/* RIGHT SKI */}
        <g clipPath="url(#ots-ski-r)">
          {/* Matte black topsheet */}
          <path className="ink" d={PRODIGY_RIGHT} />

          {/* Bold hand-drawn vertical FACTION wordmark along upper-right tip */}
          <g transform="translate(79.1 27.6) rotate(90)">
            <path
              className="line-paper"
              style={{ strokeWidth: 1.85 }}
              d="M0.3 7.7 L0.1 0.3 L4.8 0.2 M0.4 3.9 L3.9 3.7 M6.7 7.7 L9.2 0.2 L11.8 7.7 M7.6 5.2 L10.9 5.1 M18.4 1.4 C15.9 -0.2 13.6 1.3 13.7 4.0 C13.8 6.8 15.9 8.1 18.4 6.7 M20.3 0.3 L25.3 0.1 M22.8 0.3 L22.7 7.7 M27.8 0.3 L27.7 7.7 M32.9 0.2 C35.4 0.2 36.0 2.0 35.8 4.0 C35.6 6.1 34.9 7.8 32.8 7.8 C30.5 7.8 29.9 5.9 30.1 3.8 C30.3 1.8 30.9 0.2 32.9 0.2 Z M38.2 7.7 L38.1 0.2 L43.2 7.6 L43.3 0.2"
            />
          </g>

          {/* Corner of Walkman peeking across from left ski */}
          <path className="paper" d="M56.2 72.5 L66.2 84.2 L57.0 94.8 Z" />
          <path className="line-ink" style={{ strokeWidth: 1.2 }} d="M57.6 76.2 L64.8 84.2 L57.8 92.2 M58.4 81.2 L62.0 85.0 M58.0 85.8 L60.8 88.8" />

          {/* Retro Walkman headphones: curved wire headband arching over two angled foam earpads + cord */}
          <path
            className="line-paper"
            style={{ strokeWidth: 1.75 }}
            d="M65.8 78.2 C72.2 75.8 79.4 77.6 82.4 83.2 M79.2 89.2 C80.2 93.4 78.8 97.6 75.8 100.2"
          />
          {/* Upper-right foam earpad (angled cushion with marker foam shading) */}
          <path
            className="paper"
            d="M75.8 81.2 C79.6 81.0 82.0 83.6 81.4 86.8 C80.8 89.8 77.8 91.2 74.6 90.4 C71.6 89.6 70.4 86.8 71.4 84.0 C72.2 82.0 73.8 81.3 75.8 81.2 Z"
          />
          <path
            className="line-ink"
            style={{ strokeWidth: 1.1 }}
            d="M72.8 83.4 L79.0 82.4 M72.2 85.8 L79.8 84.6 M73.0 88.2 L79.4 87.0"
          />
          {/* Lower-center foam earpad (cushioned pad with cable entering from left) */}
          <path
            className="paper"
            d="M71.0 94.2 C75.0 94.0 77.6 96.6 77.0 100.2 C76.4 103.6 73.4 105.4 69.8 104.8 C66.4 104.2 64.6 101.2 65.6 97.8 C66.2 95.4 68.4 94.4 71.0 94.2 Z"
          />
          <path
            className="line-ink"
            style={{ strokeWidth: 1.1 }}
            d="M67.4 96.4 L74.4 95.4 M66.8 98.8 L75.2 97.6 M67.6 101.4 L74.8 100.2 M69.2 103.4 L73.4 102.6"
          />
          {/* Headphone cord & slim connector continuing cleanly from left ski */}
          <path className="line-paper" style={{ strokeWidth: 2.1 }} d="M56.8 102.4 C61.2 102.0 65.0 101.0 68.4 99.6" />
          <path className="line-ink" style={{ strokeWidth: 1.15 }} d="M68.2 98.4 L72.4 97.4 L73.0 99.8 L68.8 100.8 Z" />

          {/* Subtle center mount ticks, dot & badge */}
          <circle className="line-paper" style={{ strokeWidth: 1 }} cx="70.2" cy="118.2" r="1.8" opacity="0.65" />
          <path className="line-paper" style={{ strokeWidth: 1.1 }} d="M62.4 124.0 L65.1 123.9 M62.5 127.8 L64.8 127.8 M67.6 130.6 L73.4 130.5" />
          <path className="paper" d="M68.5 124.3 L72.4 124.2 L72.5 128.2 L68.6 128.3 Z" />

          {/* Lower dithered / hatched graphic with organic ragged top edge */}
          <path
            className="paper"
            d="M57.5 143.4 L60.8 142.2 L63.5 143.6 L66.8 141.6 L69.8 143.2 L73.4 141.4 L76.6 143.0 L79.8 141.8 L83 143.4 L84 183.6 L56 183.6 Z"
          />
          {/* Hand-sketched diagonal halftone hatching (matching left ski's zine texture) */}
          <path
            className="line-ink"
            style={{ strokeWidth: 1.35 }}
            d="M58.5 147.8 L70.5 142.2 M58.5 151.8 L78.5 142.8 M58.5 155.8 L82.0 145.4 M58.5 159.8 L82.0 149.4 M58.5 163.8 L82.2 153.4 M58.5 167.8 L82.2 157.4 M58.5 171.8 L82.4 161.4 M58.5 175.8 L82.4 165.4 M58.5 179.8 L82.6 169.4 M61.8 182.0 L82.6 173.4 M68.5 182.2 L82.6 177.2"
          />
          {/* Cross-hatch texture along lower-left diagonal block */}
          <path
            className="line-ink"
            style={{ strokeWidth: 1.15 }}
            d="M61.2 164.8 L70.2 181.6 M65.2 163.4 L74.6 181.4 M69.6 162.8 L79.2 181.2 M58.8 170.8 L65.4 181.8"
          />
          {/* Sketchy dark X/cross accents near top & bold diagonal slash sloping down-right */}
          <path
            className="line-ink"
            style={{ strokeWidth: 2.5 }}
            d="M62.0 146.5 L68.2 152.2 M68.2 146.2 L61.8 152.5 M73.5 146.8 L79.2 152.0 M79.0 146.5 L73.6 152.2"
          />
          <path className="line-ink" style={{ strokeWidth: 3.1 }} d="M60.4 160.2 L78.8 179.8" />
          <path className="ink" d="M60.6 176.6 L64.0 176.2 L64.4 179.2 L61.0 179.6 Z M76.4 177.0 L79.8 176.6 L80.2 179.6 L76.8 179.8 Z" />

          {/* Crisp white tail block with spec pill, hairline & bold black 1 */}
          <path className="paper" d="M56 183.4 Q70.5 182.5 84 183.6 L84 223 L56 223 Z" />
          <path className="line-ink" style={{ strokeWidth: 1.55 }} d="M56 183.4 Q70.5 182.5 84 183.6" />
          <path className="ink" d="M60.8 186.1 L66.6 185.9 L66.5 188.4 L60.9 188.5 Z" />
          <path className="line-ink" style={{ strokeWidth: 0.95 }} d="M60.8 189.9 L75.5 189.7 M61.2 191.9 L65.2 191.8" />
          {/* Bold Prodigy 1 numeral on right tail */}
          <path className="ink" d="M76.0 187.0 L78.5 185.7 L79.8 185.8 L79.5 194.3 L77.0 194.3 L77.3 188.1 L76.0 188.4 Z" />
        </g>

        {/* Bold hand-drawn marker outlines around both twin-tip skis */}
        <path className="line-ink" style={{ strokeWidth: 3.5 }} d={PRODIGY_LEFT} />
        <path className="line-ink" style={{ strokeWidth: 3.5 }} d={PRODIGY_RIGHT} />
      </>
    ),
  },

  /* Hand-drawn chunky gym dumbbell: 3/4 shaded weight plates & knurled grip bar */
  gym: {
    w: 14.5,
    vb: '0 0 184 102',
    art: (
      <>
        {/* White paper backing for clean die-cut sticker edge */}
        <path
          className="paper"
          d="M11 45 C12 43 15 43 17 44 L17 31 C18 24 28 24 32 28 L33 17 C35 11 48 11 52 17 L53 40 L60 42 C82 40 105 40 125 41 L132 39 L133 16 C137 10 150 11 153 17 L154 27 C159 23 168 24 169 31 L169 43 C172 42 174 44 174 49 C174 54 172 56 169 55 L168 68 C167 75 157 76 153 72 L152 84 C149 90 136 90 132 84 L131 61 L125 58 C104 60 80 60 59 59 L53 61 L51 85 C47 91 34 91 31 85 L30 73 C25 77 17 75 16 69 L16 57 C13 58 10 56 10 51 C10 48 10 46 11 45 Z"
        />

        {/* End bar nubs sticking out left & right */}
        <path className="ink" d="M16 44 C11 44 10 47 10 51 C10 55 11 57 16 57 Z M168 43 C173 43 175 46 175 50 C175 54 173 56 168 56 Z" />

        {/* Left outer smaller weight plate */}
        <path
          className="line-ink"
          strokeWidth="4.4"
          d="M24 27 C29 27 32 31 32 37 C32 48 32 60 31 69 C30 74 26 76 22 75 C17 74 16 70 16 63 C16 52 16 41 17 33 C18 28 20 27 24 27 Z"
        />
        <path className="line-ink" strokeWidth="2.4" d="M18 59 L29 63 M18 66 L28 70" />

        {/* Left big inner weight plate (chunky 3/4 depth with shaded bottom) */}
        <path
          className="paper"
          d="M41 14 C48 14 53 19 53 27 C54 44 53 64 52 79 C51 86 46 89 40 88 C34 88 31 83 31 75 C30 58 31 38 32 23 C33 17 36 14 41 14 Z"
        />
        <path
          className="line-ink"
          strokeWidth="4.6"
          d="M41 14 C48 14 53 19 53 27 C54 44 53 64 52 79 C51 86 46 89 40 88 C34 88 31 83 31 75 C30 58 31 38 32 23 C33 17 36 14 41 14 Z"
        />
        <path className="line-ink" strokeWidth="2.4" d="M44 21 C46 37 46 61 45 81 M32 65 L44 70 M32 73 L44 78 M34 80 L43 84 M36 22 L41 24" />

        {/* Right outer smaller weight plate */}
        <path
          className="line-ink"
          strokeWidth="4.4"
          d="M160 26 C165 26 168 30 168 36 C169 47 168 59 167 68 C166 73 162 75 158 74 C153 73 152 69 152 62 C152 51 153 40 153 32 C154 27 157 26 160 26 Z"
        />
        <path className="line-ink" strokeWidth="2.4" d="M155 58 L166 62 M155 65 L165 69" />

        {/* Right big inner weight plate (chunky 3/4 depth with shaded bottom) */}
        <path
          className="paper"
          d="M142 13 C149 13 154 18 154 26 C155 43 154 63 153 78 C152 85 147 88 141 87 C135 87 132 82 132 74 C131 57 132 37 133 22 C134 16 137 13 142 13 Z"
        />
        <path
          className="line-ink"
          strokeWidth="4.6"
          d="M142 13 C149 13 154 18 154 26 C155 43 154 63 153 78 C152 85 147 88 141 87 C135 87 132 82 132 74 C131 57 132 37 133 22 C134 16 137 13 142 13 Z"
        />
        <path className="line-ink" strokeWidth="2.4" d="M140 20 C138 36 138 60 139 80 M140 66 L152 62 M140 74 L152 70 M141 81 L150 78 M145 21 L150 23" />

        {/* Locking collars beside the big plates */}
        <path className="ink" d="M53 39 L60 40 L60 61 L52 61 Z M124 39 L132 38 L132 60 L124 60 Z" />

        {/* Center steel grip bar with hand-drawn knurling */}
        <path className="paper" d="M59 43 C80 41 105 41 125 42 L125 57 C104 59 80 59 59 57 Z" />
        <path className="line-ink" strokeWidth="4.2" d="M59 43 C80 41 105 41 125 42 M59 57 C80 59 104 59 125 57" />
        {/* Diagonal knurled grip ticks across the middle of the bar */}
        <path
          className="line-ink"
          strokeWidth="2.4"
          d="M71 45 L76 55 M79 44 L84 56 M87 44 L92 56 M95 44 L100 56 M103 44 L108 55 M111 45 L115 55"
        />
      </>
    ),
  },

  /* Wired earbuds: hand-drawn EarPods with sculpted nozzles, loose looped wire & mic remote */
  earbuds: {
    w: 11,
    vb: '0 0 152 176',
    art: (
      <>
        {/* Casual looping cord: relaxed circular loop on the left, mic remote on the right */}
        <path
          className="line-ink"
          strokeWidth="3.8"
          d="M44 74 C47 89 35 103 26 98 C19 94 24 83 34 86 C45 89 44 109 53 119 C59 125 65 128 69 133 M101 86 C99 91 98 94 97 97 M91 116 C87 125 78 128 71 133 M70 136 C73 143 66 146 69 153"
        />

        {/* Left EarPod (profile facing right: rounded shell + angled protruding ear-nozzle + slim stem) */}
        <path
          className="paper"
          d="M27 33 C25 22 35 14 46 16 C51 17 55 20 62 22 C66 24 66 32 62 36 C57 39 51 39 47 43 C46 45 46 48 47 52 L49 71 C49 75 42 76 41 72 L37 49 C30 47 28 40 27 33 Z"
        />
        <path
          className="line-ink"
          strokeWidth="4.2"
          d="M27 33 C25 22 35 14 46 16 C51 17 55 20 62 22 C66 24 66 32 62 36 C57 39 51 39 47 43 C46 45 46 48 47 52 L49 71 C49 75 42 76 41 72 L37 49 C30 47 28 40 27 33 Z"
        />
        {/* Elongated speaker mesh at nozzle edge + subtle shell contour & stem cuff */}
        <path className="ink" d="M58 24 C62 24 64 28 62 32 C60 35 56 34 55 31 C55 27 56 24 58 24 Z" />
        <path className="line-ink" strokeWidth="2.4" d="M36 24 C42 22 46 27 45 34 M41 64 L48 63" />

        {/* Right EarPod (slightly lower, angled profile facing left) */}
        <path
          className="paper"
          d="M123 44 C124 33 114 25 103 27 C98 28 94 31 87 33 C83 35 83 43 87 47 C92 50 98 50 102 54 C103 56 103 59 102 63 L98 83 C97 87 104 88 106 84 L111 60 C118 58 122 51 123 44 Z"
        />
        <path
          className="line-ink"
          strokeWidth="4.2"
          d="M123 44 C124 33 114 25 103 27 C98 28 94 31 87 33 C83 35 83 43 87 47 C92 50 98 50 102 54 C103 56 103 59 102 63 L98 83 C97 87 104 88 106 84 L111 60 C118 58 122 51 123 44 Z"
        />
        <path className="ink" d="M91 35 C87 35 85 39 87 43 C89 46 93 45 94 42 C94 38 93 35 91 35 Z" />
        <path className="line-ink" strokeWidth="2.4" d="M113 35 C107 33 103 38 104 45 M100 75 L107 76" />

        {/* In-line volume / mic remote on right wire */}
        <path className="paper" d="M93 96 L101 98 L95 118 L87 116 Z" />
        <path className="line-ink" strokeWidth="3.2" d="M93 96 L101 98 L95 118 L87 116 Z" />
        <path className="line-ink" strokeWidth="2" d="M94 102 L97 103 M92 107 L95 108 M91 112 L94 113" />

        {/* Y-splitter bead */}
        <path className="ink" d="M65 130 C68 128 73 128 75 131 C76 135 72 138 69 138 C66 138 64 134 65 130 Z" />

        {/* 3.5mm audio jack plug */}
        <path className="paper" d="M63 152 L74 151 L75 162 L64 163 Z" />
        <path className="line-ink" strokeWidth="3.4" d="M63 152 L74 151 L75 162 L64 163 Z M69 163 L70 170" />
        <path className="line-ink" strokeWidth="2" d="M65 157 L73 156" />

        {/* Tiny floating sketched music note */}
        <path className="line-ink" strokeWidth="2.8" d="M77 25 L79 10 L90 13 L89 19" />
        <path className="ink" d="M73 23 C76 21 80 23 79 27 C78 30 73 30 71 27 C70 25 71 24 73 23 Z" />
      </>
    ),
  },

  /* The record player: hand-drawn marker turntable; tap it and the vinyl spins (around 70, 74) */
  music: {
    w: 15,
    vb: '0 0 176 154',
    art: (
      <>
        {/* Turntable plinth / box with organic hand-drawn edges */}
        <path
          className="paper"
          d="M12 19 C54 14 120 13 162 18 C167 19 169 23 169 29 C170 62 169 102 166 129 C165 135 163 139 157 141 C116 144 58 144 19 140 C14 139 11 135 11 129 C9 98 9 56 10 26 C10 21 11 19 12 19 Z"
        />
        {/* Little rubber feet */}
        <path className="ink" d="M22 140 L20 148 L36 147 L37 140 Z M139 140 L140 147 L155 146 L154 139 Z" />
        {/* Deck top outline */}
        <path
          className="line-ink"
          strokeWidth="4.6"
          d="M12 19 C54 14 120 13 162 18 C167 19 169 23 169 29 C170 60 169 96 166 122 C165 128 162 131 156 132 C116 135 58 134 19 130 C13 129 10 125 10 119 C9 90 9 54 10 26 C10 21 11 19 12 19 Z"
        />
        {/* 3D front lip & quick marker hatching */}
        <path className="line-ink" strokeWidth="3.8" d="M11 123 C12 134 15 139 22 140 C64 143 118 143 156 140 C163 139 166 134 166 124" />
        <path
          className="line-ink"
          strokeWidth="2.2"
          d="M27 131 L24 139 M44 132 L41 140 M62 133 L59 140 M82 134 L79 141 M102 134 L99 141 M122 133 L119 140 M142 132 L139 139 M156 131 L154 138"
        />

        {/* Deck controls: start/stop button bottom-left, pitch slider right */}
        <path className="line-ink" strokeWidth="2.8" d="M18 112 L30 111 L30 122 L18 122 Z" />
        <path className="ink" d="M36 115 C39 115 40 119 37 120 C34 120 33 116 36 115 Z" />
        <path className="line-ink" strokeWidth="2.8" d="M153 74 L152 117" />
        <path className="paper" d="M145 91 L159 90 L159 98 L145 98 Z" />
        <path className="line-ink" strokeWidth="3" d="M145 91 L159 90 L159 98 L145 98 Z" />
        <path className="line-ink" strokeWidth="1.8" d="M143 79 L147 79 M143 85 L147 85 M143 105 L147 105 M143 113 L147 113" />
      </>
    ),
    /* Rendered above #ots-cut so the spinning vinyl never triggers 60fps filter re-rasterization */
    overlay: (
      <>
        {/* Spinning vinyl record centered at (70, 74) */}
        <g className="stk-record">
          {/* Slightly wobbly hand-drawn vinyl disc */}
          <path
            className="ink"
            d="M70 22 C99 21 122 44 121 73 C121 103 98 125 69 125 C40 125 18 103 19 74 C19 45 41 23 70 22 Z"
          />
          {/* Broken hand-sketched white groove arcs & shine slashes (clearly visible while spinning) */}
          <path
            className="line-paper"
            strokeWidth="2.2"
            d="M35 45 C44 34 57 29 72 29 M30 58 C34 45 45 36 58 33 M44 49 C51 42 60 39 70 39"
          />
          <path
            className="line-paper"
            strokeWidth="2"
            d="M105 97 C98 108 86 115 72 116 M109 86 C106 98 97 107 86 111 M97 94 C91 101 82 105 73 106"
          />
          <path
            className="line-paper"
            strokeWidth="1.4"
            opacity="0.55"
            d="M27 78 C28 92 36 105 49 111 M91 34 C104 41 112 54 113 69"
          />
          {/* Roomy hand-drawn center label so "play" breathes cleanly */}
          <path
            className="paper"
            d="M70 52 C82 51 92 61 91 74 C91 86 81 95 70 95 C57 95 48 86 49 74 C49 62 58 52 70 52 Z"
          />
          <path className="line-ink" strokeWidth="1.6" d="M58 60 Q70 55 82 60 M59 88 Q70 92 81 87" />
          <text className="t-marker ink-text" x="70" y="80" textAnchor="middle" fontSize="14.5" transform="rotate(-6 70 74)">
            play
          </text>
          <path className="ink" d="M70 62 C72 62 73 65 70 66 C68 66 68 62 70 62 Z" />
        </g>

        {/* Stationary S-curve tonearm with counterweight & white knockout halo over vinyl */}
        <path className="paper" d="M145 25 C154 25 160 32 159 41 C158 49 151 54 143 53 C135 52 130 45 131 37 C132 29 138 25 145 25 Z" />
        <path className="line-ink" strokeWidth="3.6" d="M145 25 C154 25 160 32 159 41 C158 49 151 54 143 53 C135 52 130 45 131 37 C132 29 138 25 145 25 Z" />
        {/* Counterweight cylinder at top-right of pivot */}
        <path className="ink" d="M148 27 L154 19 L160 24 L154 32 Z" />
        <path className="line-paper" strokeWidth="9" d="M144 39 C142 58 139 74 128 84 C121 90 115 93 108 97" />
        <path className="line-ink" strokeWidth="4.6" d="M144 39 C142 58 139 74 128 84 C121 90 115 93 108 97" />
        {/* Headshell / cartridge resting on grooves */}
        <path className="paper" d="M111 89 L118 96 L104 108 L97 100 Z" />
        <path className="line-ink" strokeWidth="3.6" d="M111 89 L118 96 L104 108 L97 100 Z" />
        <path className="ink" d="M101 99 L106 105 L112 99 L107 93 Z" />
      </>
    ),
  },

  /* Hand-sketched sloppy cheeseburger: puffy uneven bun, ruffled lettuce, dark grilled patty, melty cheese */
  burger: {
    w: 11,
    vb: '0 0 148 136',
    art: (
      <>
        {/* White paper backing for clean die-cut sticker edge */}
        <path
          className="paper"
          d="M24 56 C18 32 36 13 69 12 C104 11 124 27 123 51 C131 55 132 66 123 71 C128 77 128 90 120 94 C120 108 113 120 96 121 L46 122 C29 122 22 110 23 95 C15 91 14 78 22 72 C13 68 14 58 24 56 Z"
        />

        {/* Top bun (slightly lopsided/puffy hand-drawn dome) */}
        <path
          className="line-ink"
          strokeWidth="4.8"
          d="M23 54 C18 30 37 13 69 12 C103 11 124 26 123 51 C122 55 115 57 104 56 C82 54 55 56 32 57 C25 57 23 56 23 54 Z"
        />
        {/* Quick bun shadow hatching on shaded right side */}
        <path className="line-ink" strokeWidth="2.2" d="M108 29 L116 34 M111 38 L119 42 M103 44 L114 49" />
        {/* Uneven tilted hand-drawn sesame seeds */}
        <path
          className="ink"
          d="M44 26 C49 23 52 27 47 30 C44 31 42 28 44 26 Z M66 20 C72 19 74 24 68 26 C65 26 64 22 66 20 Z M87 25 C93 25 94 30 88 31 C85 30 85 26 87 25 Z M54 38 C60 37 61 42 55 43 C52 42 52 39 54 38 Z M77 35 C83 33 85 38 80 41 C77 41 75 37 77 35 Z M96 38 C101 37 103 42 98 44 C95 43 94 39 96 38 Z M35 40 C40 38 42 43 37 45 C34 45 33 41 35 40 Z"
        />

        {/* Billowy ruffled lettuce leaf poking past the bun */}
        <path
          className="line-ink"
          strokeWidth="4.4"
          d="M23 56 C12 59 13 70 25 71 C33 72 37 64 46 66 C54 68 58 75 68 72 C77 69 81 63 91 66 C100 68 104 74 114 71 C124 68 131 69 131 61 C131 55 125 52 120 53"
        />

        {/* Chunky dark marker-filled grilled burger patty (bumpy hand-drawn outline + marker highlight specks) */}
        <path
          className="ink"
          d="M23 73 C15 76 15 89 24 93 C44 97 100 96 120 93 C129 90 129 77 121 72 C104 71 42 71 23 73 Z"
        />
        <path
          className="line-paper"
          strokeWidth="2.4"
          d="M26 83 L35 82 M53 86 L62 86 M103 82 L114 81 M108 88 L117 87"
        />

        {/* Gooey melted cheese flaps draping crisply over the dark patty */}
        <path
          className="paper"
          d="M24 70 L53 71 C49 79 44 88 39 91 C35 92 30 82 24 70 Z"
        />
        <path
          className="line-ink"
          strokeWidth="3.8"
          d="M24 70 L53 71 C49 79 44 88 39 91 C35 92 30 82 24 70 Z"
        />
        <path
          className="paper"
          d="M62 71 L107 70 C102 82 95 96 89 101 C85 103 80 99 76 90 C71 81 66 75 62 71 Z"
        />
        <path
          className="line-ink"
          strokeWidth="4"
          d="M62 71 L107 70 C102 82 95 96 89 101 C85 103 80 99 76 90 C71 81 66 75 62 71 Z"
        />
        <path className="line-ink" strokeWidth="2.2" d="M84 78 L87 91" />

        {/* Squished hand-drawn bottom bun */}
        <path
          className="line-ink"
          strokeWidth="4.8"
          d="M24 94 C22 108 29 120 47 121 C67 122 90 121 104 119 C117 117 122 106 120 93"
        />
        <path className="line-ink" strokeWidth="2.2" d="M105 104 L114 100 M107 112 L116 108 M96 117 L107 114" />
      </>
    ),
  },

  /* Hand-drawn game controller: slightly tilted chunky gamepad with wavy cord & PlayStation-style buttons */
  gaming: {
    w: 14,
    vb: '0 0 174 134',
    art: (
      <>
        {/* Relaxed wavy controller cord trailing off top-right */}
        <path className="line-ink" strokeWidth="4" d="M84 32 C82 21 89 14 98 15 C106 16 109 8 119 7" />

        {/* Shoulder bumpers (slightly asymmetrical) */}
        <path className="paper" d="M34 40 C37 26 53 23 62 29 L60 36 L34 40 Z M110 28 C120 23 135 26 138 38 L111 35 Z" />
        <path className="line-ink" strokeWidth="3.8" d="M35 39 C37 26 53 24 61 29 M111 28 C120 24 135 26 138 37" />

        {/* Main controller shell (subtle natural hand-drawn tilt/asymmetry) */}
        <path
          className="paper"
          d="M46 34 C66 30 105 29 125 32 C143 35 154 48 157 70 C160 91 154 113 141 116 C130 118 123 106 116 95 C111 88 106 86 96 86 L74 87 C65 87 60 90 55 98 C49 109 42 120 31 117 C18 114 13 92 16 71 C19 50 30 36 46 34 Z"
        />
        <path
          className="line-ink"
          strokeWidth="4.8"
          d="M46 34 C66 30 105 29 125 32 C143 35 154 48 157 70 C160 91 154 113 141 116 C130 118 123 106 116 95 C111 88 106 86 96 86 L74 87 C65 87 60 90 55 98 C49 109 42 120 31 117 C18 114 13 92 16 71 C19 50 30 36 46 34 Z"
        />

        {/* Quick marker shadow hatching along lower grips */}
        <path
          className="line-ink"
          strokeWidth="2.4"
          d="M21 96 L27 106 M27 102 L34 113 M35 105 L41 114 M127 98 L133 109 M136 102 L142 112 M144 98 L150 107 M149 88 L155 96"
        />

        {/* Hand-drawn outlined D-pad cross */}
        <path
          className="line-ink"
          strokeWidth="3.6"
          d="M42 45 L51 45 L51 54 L59 54 L59 62 L51 62 L50 71 L42 70 L42 62 L33 62 L34 54 L42 54 Z"
        />
        <path className="line-ink" strokeWidth="2" d="M46 49 L46 53 M46 63 L46 67 M37 58 L41 58 M52 58 L56 58" />

        {/* Center touchpad & start/select ticks */}
        <path className="line-ink" strokeWidth="2.8" d="M74 41 L97 40 L96 54 L75 54 Z M72 60 L78 60 M93 60 L99 60" />

        {/* Two solid-cap sketched thumbsticks with white crescent shine */}
        <path
          className="line-ink"
          strokeWidth="2.8"
          d="M65 65 C73 65 77 71 76 78 C75 84 68 87 62 86 C55 85 52 79 53 73 C54 67 59 65 65 65 Z"
        />
        <path className="ink" d="M65 68 C70 68 73 72 72 76 C71 81 67 83 62 82 C58 81 56 77 57 73 C58 69 61 68 65 68 Z" />
        <path className="line-paper" strokeWidth="2" d="M61 72 Q65 70 68 72" />

        <path
          className="line-ink"
          strokeWidth="2.8"
          d="M106 66 C114 66 118 72 117 79 C116 85 109 88 103 87 C96 86 93 80 94 74 C95 68 100 66 106 66 Z"
        />
        <path className="ink" d="M106 69 C111 69 114 73 113 77 C112 82 108 84 103 83 C99 82 97 78 98 74 C99 70 102 69 106 69 Z" />
        <path className="line-paper" strokeWidth="2" d="M102 73 Q106 71 109 73" />

        {/* Four sketched face buttons (△, ○, ×, □ style doodles) */}
        <path className="line-ink" strokeWidth="3" d="M124 41 L130 50 L119 50 Z" />
        <path className="line-ink" strokeWidth="3" d="M137 52 C141 52 143 56 142 59 C141 63 136 64 133 61 C131 58 133 52 137 52 Z" />
        <path className="line-ink" strokeWidth="3.2" d="M121 63 L129 71 M129 63 L121 71" />
        <path className="line-ink" strokeWidth="3" d="M109 53 L118 52 L118 61 L109 61 Z" />
      </>
    ),
  },

  fam: {
    w: 11,
    vb: '0 0 150 100',
    art: (
      <>
        <text className="t-marker ink-text" x="10" y="84" fontSize="66">
          fam
        </text>
        <path className="ink" d={HEART} />
      </>
    ),
  },

  /* Hand-drawn alpine mountain range: craggy Swiss peaks, bright snow caps, hatched rock faces, tiny pines */
  mountain: {
    w: 15,
    vb: '0 0 188 134',
    art: (
      <>
        {/* White paper backing */}
        <path
          className="paper"
          d="M12 114 C23 95 35 76 45 61 L51 56 L58 43 L66 53 L74 63 C82 49 91 34 98 25 L104 15 L112 27 L120 37 L134 62 L148 50 C156 64 167 86 177 110 C152 116 118 118 88 116 C56 115 30 118 12 114 Z"
        />

        {/* Craggy hand-sketched peak silhouettes */}
        <path
          className="line-ink"
          strokeWidth="4.6"
          d="M13 113 C23 96 34 78 44 62 L49 59 L58 43 L65 53 L75 64"
        />
        <path
          className="line-ink"
          strokeWidth="4.8"
          d="M64 78 C74 62 84 44 92 31 L97 27 L104 15 L111 26 L118 33 C128 50 140 74 152 102"
        />
        <path
          className="line-ink"
          strokeWidth="4.4"
          d="M134 64 L142 57 L148 50 L156 63 L161 73 L176 110"
        />

        {/* Loose hand-drawn ground line with slight sketch breaks */}
        <path className="line-ink" strokeWidth="4" d="M10 114 C44 118 84 114 124 116 M132 116 C150 116 165 113 179 111" />

        {/* Central jagged alpine ridge spines */}
        <path
          className="line-ink"
          strokeWidth="3.4"
          d="M104 17 C102 27 106 36 102 47 C97 58 103 69 98 82 C95 91 98 100 95 109"
        />
        <path className="line-ink" strokeWidth="3" d="M58 44 C56 54 61 63 57 74 C54 84 58 93 55 104" />
        <path className="line-ink" strokeWidth="2.8" d="M148 52 C146 62 150 72 146 85 C144 92 147 98 145 106" />

        {/* Crisp jagged snow-cap contours (keeping the summit caps bright white paper!) */}
        <path
          className="line-ink"
          strokeWidth="2.8"
          d="M82 49 L89 44 L94 52 L102 46 L110 51 L117 42 L126 47 M42 66 L50 61 L57 68"
        />

        {/* Organic varied-length marker hatching on the rocky shadow faces below the snowline */}
        <path
          className="line-ink"
          strokeWidth="2.8"
          d="M106 31 L113 35 M102 54 L126 67 M101 64 L121 75 M115 69 L134 80 M100 74 L137 94 M98 84 L124 98 M116 90 L139 102 M97 95 L121 108 M104 106 L116 111"
        />
        <path
          className="line-ink"
          strokeWidth="2.6"
          d="M58 63 L70 70 M57 73 L66 78 M56 83 L67 89 M56 93 L68 100 M61 102 L70 107"
        />
        <path
          className="line-ink"
          strokeWidth="2.6"
          d="M148 64 L158 70 M147 74 L163 83 M146 84 L167 96 M146 94 L166 105"
        />

        {/* Tiny sketchy alpine pine cluster at the foot */}
        <path
          className="line-ink"
          strokeWidth="2.8"
          d="M27 114 L27 92 M21 108 L27 100 L33 108 M22 101 L27 95 L32 101 M24 95 L27 90 L30 95 M40 115 L40 99 M35 110 L40 103 L45 110 M36 104 L40 98 L44 104 M50 115 L50 105 M46 111 L50 106 L54 111"
        />
      </>
    ),
  },

  /* Brand logos, redrawn as stickers from the references, in ink only
     (the flags are the only colour on the board) */
  supreme: {
    w: 15,
    vb: '0 0 200 72',
    art: (
      <>
        <rect className="supreme-red" x="8" y="8" width="184" height="56" />
        <text className="t-logo paper-text" x="100" y="50" textAnchor="middle" fontSize="38" transform="skewX(-12) translate(10 0)">
          Supreme
        </text>
      </>
    ),
  },

  /* The ape head: silhouette with a ragged fur edge, brow band, muzzle */
  bape: {
    w: 9,
    vb: '0 0 124 156',
    art: (
      <>
        <path
          className="ink"
          d="M66 6 C96 6 116 28 118 60 C120 86 112 106 114 126 C108 142 88 150 66 148 L60 146 L56 151 L53 144 L44 142 C30 136 24 124 25 108 L18 106 L25 100 L19 94 L26 89 C22 79 22 67 26 57 L19 52 L28 48 C32 24 46 6 66 6 Z"
        />
        <path className="paper" d="M40 38 C40 27 57 24 73 25 C86 26 92 30 90 37 C84 41 73 36 64 37 C56 38 46 42 40 38 Z" />
        <ellipse className="paper" cx="39" cy="50" rx="3.6" ry="5" />
        <path className="paper" d="M47 48 C51 42 61 42 66 48 C70 53 68 61 62 63 C56 65 47 63 45 57 C44 53 45 50 47 48 Z" />
        <path className="line-ink" strokeWidth="1.6" d="M51 53 Q56 56 61 52" />
        <rect className="paper" x="50" y="67" width="10" height="4" rx="2" />
      </>
    ),
  },

  /* Dev tools: hand-sketched mechanical keyboard with coiled cable & chunky marker keys */
  keyboard: {
    w: 16.5,
    vb: '0 0 226 128',
    art: (
      <>
        {/* Hand-drawn coiled aviator cable */}
        <path
          className="line-ink"
          strokeWidth="4"
          d="M66 36 C66 22 73 15 83 16 C90 17 91 25 85 26 C80 27 80 16 90 15 C99 14 101 24 95 25 C89 26 90 14 101 14 C110 14 112 23 106 24 C101 25 103 15 114 15 C124 15 133 11 140 6"
        />

        {/* White paper case backing (top deck + 3D front lip) */}
        <path
          className="paper"
          d="M13 38 C58 34 158 34 210 36 C215 37 217 42 217 48 C218 68 217 94 215 109 C214 115 210 119 203 119 C152 121 68 122 20 120 C14 119 11 114 10 107 C9 88 9 58 10 44 C10 40 11 38 13 38 Z"
        />

        {/* Top deck outline */}
        <path
          className="line-ink"
          strokeWidth="4.8"
          d="M13 38 C58 34 158 34 210 36 C215 37 217 42 217 48 C218 66 217 88 215 102 C214 108 210 111 203 111 C152 113 68 114 19 112 C13 111 10 107 10 100 C9 82 9 58 10 44 C10 40 11 38 13 38 Z"
        />

        {/* 3D front edge lip + marker shading */}
        <path
          className="line-ink"
          strokeWidth="4"
          d="M11 105 C12 115 15 119 22 120 C72 122 154 121 203 119 C210 118 214 113 215 104"
        />
        <path
          className="line-ink"
          strokeWidth="2.4"
          d="M28 113 L26 119 M50 113 L48 120 M74 114 L72 120 M98 114 L96 120 M122 114 L120 120 M146 113 L144 120 M170 113 L168 119 M194 112 L192 118"
        />

        {/* Chunky individually hand-wobbled keycaps */}
        {KB_ROWS.map((row, r) => {
          let x = 21
          return row.keys.map(([kw, style], k) => {
            const x0 = x
            x += kw + 4.1
            const d = sketchKey(x0, row.y, kw, row.h, r * 20 + k + 5)
            if (style === 'ink') {
              return <path key={`${r}-${k}`} className="ink" d={d} />
            }
            if (style === 'hatch') {
              return (
                <g key={`${r}-${k}`}>
                  <path className="line-ink" strokeWidth="2.8" d={d} />
                  <path
                    className="line-ink"
                    strokeWidth="2.4"
                    d={`M${x0 + 6} ${row.y + 10} L${x0 + 11} ${row.y + 2} M${x0 + 14} ${row.y + 10} L${x0 + 19} ${row.y + 2} M${x0 + 22} ${row.y + 10} L${x0 + 27} ${row.y + 2} M${x0 + 29} ${row.y + 10} L${x0 + 33} ${row.y + 3}`}
                  />
                </g>
              )
            }
            if (style === 'space') {
              return (
                <g key={`${r}-${k}`}>
                  <path className="line-ink" strokeWidth="3" d={d} />
                  <path className="line-ink" strokeWidth="2" d={`M${x0 + 18} ${row.y + 6.5} Q${x0 + kw / 2} ${row.y + 5.2} ${x0 + kw - 18} ${row.y + 6.5}`} />
                </g>
              )
            }
            return <path key={`${r}-${k}`} className="line-ink" strokeWidth="2.8" d={d} />
          })
        })}
      </>
    ),
  },

  /* Claude: the spark */
  claude: {
    w: 8,
    vb: '0 0 100 100',
    art: <path className="claude-ray" d="M50 50 L90.0 48.4 M50 50 L75.9 67.1 M50 50 L70.3 82.1 M50 50 L48.3 78.9 M50 50 L30.5 87.2 M50 50 L20.5 64.8 M50 50 L13.0 51.5 M50 50 L25.0 33.5 M50 50 L28.1 15.3 M50 50 L51.9 18.1 M50 50 L66.7 18.1 M50 50 L75.0 37.5" />,
  },

  /* Gemini: the four-point sparkle */
  gemini: {
    w: 7,
    vb: '0 0 108 108',
    art: (
      <>
        <path
          className="ink"
          d="M54 6 C54 34 74 54 102 54 C74 54 54 74 54 102 C54 74 34 54 6 54 C34 54 54 34 54 6 Z"
        />
      </>
    ),
  },

  /* VS Code: the folded ribbon */
  vscode: {
    w: 8,
    vb: '0 0 108 108',
    art: (
      <>
        <polygon className="vsc" points="76,7 100,18 100,90 76,101 35,62 17,76 8,71 8,37 17,32 35,46" />
        <polygon className="vsc-dark" points="76,7 100,18 100,90 76,101" />
        <polygon className="paper" points="76,33 76,75 50,54" />
        <polygon className="paper" points="17,44 17,64 27,54" />
      </>
    ),
  },

  /* Naruto: Sasuke's three tomoe, tails curling outward, clockwise */
  tomoe: {
    w: 8,
    vb: '0 0 132 132',
    art: (
      <>
        {[0, 120, 240].map((deg) => (
          <g key={deg} transform={`translate(66 66) rotate(${deg}) translate(0 -31)`}>
            <circle className="ink" cx="0" cy="0" r="12.5" />
            <path className="ink" d="M12.2 3.5 C15.5 -9 8 -20 -7 -25 C1 -18 4.5 -11.5 1.5 -12.4 Z" />
          </g>
        ))}
      </>
    ),
  },

  /* Hunter x Hunter: the spider, number 0 on its back */
  spider: {
    w: 11,
    vb: '0 0 200 200',
    art: (
      <>
        <path className="line-ink spider-leg" d="M90 80 L70 64 L62 34 Q64 22 74 16 M88 88 L50 78 L38 46 Q38 34 46 26 M88 108 L46 116 L30 148 Q32 162 44 170 M92 124 L72 142 L66 174 Q70 186 82 192 M 110 80 L 130 64 L 138 34 Q 136 22 126 16 M 112 88 L 150 78 L 162 46 Q 162 34 154 26 M 112 108 L 154 116 L 170 148 Q 168 162 156 170 M 108 124 L 128 142 L 134 174 Q 130 186 118 192" />
        <path className="line-ink" strokeWidth="5" d="M94 66 Q90 54 93 44 M106 66 Q110 54 107 44" />
        <ellipse className="ink" cx="100" cy="74" rx="15" ry="12" />
        <path className="ink" d="M100 84 C122 84 128 100 126 116 C124 132 110 138 100 146 C90 138 76 132 74 116 C72 100 78 84 100 84 Z" />
        <ellipse className="paper" cx="100" cy="112" rx="8" ry="14" />
        <ellipse className="ink" cx="100" cy="112" rx="4" ry="10" />
      </>
    ),
  },

  /* TV: hand-drawn chunky retro CRT with crooked rabbit ears, glass glare & retro sparkle */
  tv: {
    w: 12,
    vb: '0 0 166 154',
    art: (
      <>
        {/* Crooked rabbit-ear antennas & little signal waves */}
        <path className="paper" d="M64 43 C66 34 83 33 86 42 Z" />
        <path className="line-ink" strokeWidth="3.8" d="M65 42 C66 34 83 33 85 41 M72 36 C63 26 54 18 43 13 M78 35 C86 27 95 21 107 15" />
        <path className="ink" d="M42 8 C46 8 48 12 46 16 C43 18 39 17 38 13 C38 10 39 8 42 8 Z M107 10 C111 10 113 14 111 18 C108 20 104 19 103 15 C103 12 104 10 107 10 Z" />
        <path className="line-ink" strokeWidth="2.4" d="M32 16 C30 11 33 6 38 6 M25 18 C22 10 27 3 34 2" />

        {/* White paper backing for 3/4 TV box */}
        <path
          className="paper"
          d="M16 46 C46 41 102 39 134 44 C143 45 151 50 153 55 C154 76 153 102 150 122 C149 128 142 133 132 135 C98 138 48 138 22 135 C15 134 12 129 12 121 C11 98 12 70 13 54 C13 48 14 46 16 46 Z"
        />

        {/* Little crooked peg feet */}
        <path className="ink" d="M27 135 L25 146 L40 145 L42 136 Z M112 135 L114 145 L129 144 L128 134 Z" />

        {/* Front casing outline (subtly organic & lopsided) */}
        <path
          className="line-ink"
          strokeWidth="4.8"
          d="M17 46 C46 40 102 40 132 44 C138 45 141 49 141 56 C142 78 141 105 139 124 C138 131 134 134 126 135 C95 137 48 138 22 134 C15 133 13 128 13 121 C12 98 13 70 14 54 C14 48 15 46 17 46 Z"
        />

        {/* Slight 3D right side depth wall + diagonal marker hatching */}
        <path className="line-ink" strokeWidth="4.2" d="M135 44 C144 46 151 50 153 55 C154 76 153 102 150 122 C149 128 142 132 134 134" />
        <path
          className="line-ink"
          strokeWidth="2.4"
          d="M141 56 L152 52 M141 67 L152 63 M141 78 L153 74 M141 89 L152 85 M141 100 L151 96 M140 111 L150 107 M139 122 L149 118"
        />

        {/* Bulgy pillow CRT glass screen */}
        <path
          className="line-ink"
          strokeWidth="4"
          d="M25 58 C48 53 84 53 102 57 C107 58 109 62 109 68 C110 83 109 102 107 114 C106 120 102 123 95 124 C74 126 46 126 29 123 C23 122 21 118 21 111 C20 96 20 77 21 65 C21 60 23 58 25 58 Z"
        />
        {/* Glass reflection streaks & sketchy retro CRT broadcast static */}
        <path className="line-ink" strokeWidth="2.8" d="M30 74 L44 61 M31 85 L54 62" />
        <path
          className="line-ink"
          strokeWidth="2.6"
          d="M32 95 Q44 90 56 95 T80 94 Q89 92 97 95 M36 108 Q50 104 64 109 T94 107"
        />
        <path
          className="line-ink"
          strokeWidth="2.4"
          d="M66 71 L82 70 M89 70 L97 70 M60 80 L74 80 M82 79 L96 79 M42 84 L48 84 M52 116 L66 116 M76 115 L88 115"
        />

        {/* Side control dials & speaker slits */}
        <path
          className="line-ink"
          strokeWidth="3"
          d="M124 58 C130 58 133 62 132 67 C131 72 126 74 122 73 C117 72 116 66 118 62 C119 59 121 58 124 58 Z M121 63 L128 69"
        />
        <path
          className="line-ink"
          strokeWidth="3"
          d="M124 79 C129 79 132 83 131 88 C130 92 125 94 121 93 C117 91 116 86 118 82 C119 80 121 79 124 79 Z M123 82 L126 90"
        />
        <path className="line-ink" strokeWidth="2.8" d="M117 104 L132 103 M117 110 L133 110 M118 116 L131 116 M118 122 L132 121" />
      </>
    ),
  },

  /* Flags as postage stamps: perforated edge, value, country, a postmark */
  swiss: {
    w: 8.5,
    vb: '0 0 100 124',
    cut: false,
    art: (
      <Stamp id="swiss" w={92} h={116}>
        <rect className="flag-red" x="14" y="14" width="72" height="72" />
        <rect className="paper" x="26.5" y="42.8" width="47" height="14.4" />
        <rect className="paper" x="42.8" y="26.5" width="14.4" height="47" />
        <text className="t-stamp paper-text" x="19" y="26" fontSize="9">
          1.20
        </text>
        <text className="t-stamp ink-text" x="50" y="104" textAnchor="middle" fontSize="11" letterSpacing="2">
          HELVETIA
        </text>
        <Postmark cx={74} cy={80} town="BERN" />
      </Stamp>
    ),
  },

  guatemala: {
    w: 12,
    vb: '0 0 134 108',
    cut: false,
    art: (
      <Stamp id="guatemala" w={126} h={100}>
        <rect className="flag-sky" x="14" y="14" width="106" height="64" />
        <rect className="paper" x="49.3" y="14" width="35.4" height="64" />
        <path className="flag-leaf" d="M60 56 A12 12 0 0 1 63 36 M74 56 A12 12 0 0 0 71 36" />
        <path className="line-ink thin" d="M61 54 L73 38 M73 54 L61 38" />
        <rect className="paper line-ink thin" x="62" y="42" width="10" height="7" rx="1.5" />
        <text className="t-stamp paper-text" x="18" y="25" fontSize="9">
          Q 5
        </text>
        <text className="t-stamp ink-text" x="67" y="93" textAnchor="middle" fontSize="11" letterSpacing="2">
          GUATEMALA
        </text>
        <Postmark cx={106} cy={72} town="CORREOS" />
      </Stamp>
    ),
  },

  /* Pinned, not stuck: a note card with a pushpin */
  goals: {
    w: 14,
    vb: '0 0 160 140',
    cut: false,
    art: (
      <>
        <rect className="note" x="6" y="12" width="148" height="122" rx="2" />
        {[62, 88, 114].map((y) => (
          <path key={y} className="rule" d={`M16 ${y} H144`} />
        ))}
        <text className="t-hand ink-text" x="22" y="52" fontSize="30">
          goals:
        </text>
        <path className="line-ink thin" d="M22 58 Q50 54 92 57" />
        <text className="t-hand ink-text" x="28" y="84" fontSize="25">
          – be free
        </text>
        <text className="t-hand ink-text" x="28" y="110" fontSize="25">
          – live life
        </text>
        <circle className="pin-shadow" cx="84" cy="22" r="8" />
        <circle className="ink" cx="80" cy="18" r="8" />
        <circle className="paper" cx="77" cy="15" r="2.4" opacity="0.6" />
      </>
    ),
  },

  /* Hand-drawn stack of dollar bills: chunky 3/4 strapped bundle with pinched waist, curled top corner & bold $ band */
  money: {
    w: 13.2,
    vb: '0 0 184 134',
    art: (
      <>
        {/* Unified white paper backing for clean hand-cut sticker edge */}
        <path
          className="paper"
          d="M16 37 C46 34 64 34 78 31 C98 28 118 23 138 19 C148 31 159 44 167 56 C165 60 163 62 161 63 C162 75 163 87 163 99 C145 101 128 103 119 104 C107 106 96 108 82 110 C67 112 54 115 41 117 C32 104 23 90 17 75 C16 62 15 49 16 37 Z"
        />

        {/* Tiny dark shadow wedge tucked beneath the playfully curled front-right tip of the top bill */}
        <path
          className="ink"
          d="M143 65 C151 63 159 60 166 56 C164 60 163 63 161 64 C155 66 149 66 143 65 Z"
        />

        {/* Shaded left short thickness wall: 4 airy hand-drawn bill edges + subtle lower-left marker shadow ticks */}
        <path
          className="line-ink"
          strokeWidth="2.1"
          d="M17 45 C24 58 31 72 39 87 M17 54 C23 65 29 77 36 89 M17 62 C24 76 32 90 40 104 M18 69 C25 82 32 96 40 111"
        />
        <path
          className="line-ink"
          strokeWidth="2"
          d="M21 77 L26 72 M25 87 L31 81 M30 97 L36 91 M35 107 L40 102"
        />

        {/* Front long thickness wall: 4 airy uneven stacked bill layers (left & right of the strap) */}
        <path
          className="line-ink"
          strokeWidth="2.1"
          d="M40 87 C53 85 67 83 80 81 M40 96 C51 94 61 92 70 91 M75 90 L81 89 M40 104 C54 102 68 99 81 97 M41 111 C55 109 69 106 81 103"
        />
        <path
          className="line-ink"
          strokeWidth="2.1"
          d="M120 75 C134 73 148 71 162 69 M120 83 C135 81 149 79 164 77 M120 91 C132 89 144 88 154 86 M158 86 L162 85 M120 97 C134 96 149 94 162 93"
        />

        {/* Bold Sharpie outer contour of the 3D cash stack (cinched at the band, gently puffed ends, curled top-right corner) */}
        <path
          className="line-ink"
          strokeWidth="4.8"
          d="M16 37 C46 34 64 34 78 31 C98 28 118 23 138 19 C148 31 159 44 167 56 C155 61 137 65 119 68 C105 70 93 72 80 74 C66 76 52 78 39 79 C30 65 22 51 16 37 Z"
        />
        <path
          className="line-ink"
          strokeWidth="4.8"
          d="M16 38 C15 50 16 63 17 75 C24 89 32 104 41 117 C55 114 68 111 81 109 C95 106 108 105 120 103 C135 101 149 100 163 99 C163 87 162 75 161 63"
        />
        {/* Vertical front-left corner edge separating left & front stack walls */}
        <path className="line-ink" strokeWidth="4.2" d="M39 80 C39 92 40 104 41 116" />

        {/* Top dollar bill: classic notched inner banknote frame on the exposed left & right wings */}
        <path
          className="line-ink"
          strokeWidth="2.3"
          d="M60 40 C52 41 44 41 37 42 C38 46 36 48 31 48 C35 55 38 61 42 67 C47 66 51 68 53 71 C61 70 69 69 76 68"
        />
        <path
          className="line-ink"
          strokeWidth="2.3"
          d="M101 34 C109 32 117 31 124 29 C125 33 129 34 134 33 C139 39 143 45 147 51 C142 52 139 55 140 58 C132 59 124 61 116 62"
        />

        {/* Clean twin sketchy banknote seals on left & right wings */}
        <path
          className="line-ink"
          strokeWidth="2.2"
          d="M52 49 C58 48 63 52 62 57 C62 61 57 64 51 63 C46 62 43 58 45 53 C46 51 49 49 52 49 Z"
        />
        <path className="ink" d="M53 54 C55 54 56 56 54 57 C52 58 51 55 53 54 Z" />

        <path
          className="line-ink"
          strokeWidth="2.2"
          d="M123 39 C129 38 134 42 133 47 C132 51 127 54 122 53 C117 52 114 48 116 43 C117 41 120 39 123 39 Z"
        />
        <path className="ink" d="M124 44 C126 44 127 46 125 47 C123 48 122 45 124 44 Z" />

        {/* Solid black marker currency strap wrapping snugly over the top & down the front stack */}
        <path
          className="ink"
          d="M57 32 C70 30 84 28 97 26 C106 40 114 54 121 68 C122 80 122 92 122 104 C108 106 94 108 81 110 C80 98 80 86 79 73 C71 59 64 46 57 32 Z"
        />

        {/* Crisp white paper fold line along the 3D bend of the strap + tiny edge highlight */}
        <path className="line-paper" strokeWidth="2.2" d="M82 73 C94 72 106 70 118 68" />
        <path className="line-paper" strokeWidth="2" d="M111 96 L117 95" />

        {/* Bold chunky hand-drawn white $ right on top of the black currency strap */}
        <path
          className="line-paper"
          strokeWidth="4.4"
          d="M95 41 C89 35 72 37 75 46 C78 54 100 48 103 56 C105 64 88 67 81 60"
        />
        <path className="line-paper" strokeWidth="3.5" d="M81 35 Q89 51 97 66" />
      </>
    ),
  },
}

/** The shared die-cut filter: mount once, above the stickers. */
export function StickerDefs() {
  return (
    <svg className="stk-defs" width="0" height="0" aria-hidden="true" focusable="false">
      <defs>
        <filter id="ots-cut" x="-20%" y="-20%" width="140%" height="140%" colorInterpolationFilters="sRGB">
          <feMorphology in="SourceAlpha" operator="dilate" radius="6" result="grown" />
          <feTurbulence type="fractalNoise" baseFrequency="0.06" numOctaves="2" seed="4" result="noise" />
          <feDisplacementMap in="grown" in2="noise" scale="4" xChannelSelector="R" yChannelSelector="G" result="edge" />
          <feFlood floodColor="#fbf8f2" />
          <feComposite in2="edge" operator="in" result="paper" />
          <feMerge>
            <feMergeNode in="paper" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
    </svg>
  )
}

/** The sticker as an inline SVG (decorative: the button around it is labelled). */
export function Sticker({ id }) {
  const s = STICKER_ART[id]
  return (
    <svg className="stk__svg" viewBox={s.vb} aria-hidden="true" focusable="false" overflow="visible">
      <g className="stk__art" filter={s.cut === false ? undefined : 'url(#ots-cut)'}>
        {s.art}
      </g>
      {s.overlay && <g className="stk__art">{s.overlay}</g>}
    </svg>
  )
}
