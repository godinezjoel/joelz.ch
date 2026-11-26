# Visual & Style Guide — joelz.ch ("Draw Your Line")

> **Audience:** AI coding agents, designers, and developers working on `joelz.ch`.
> **Purpose:** Single source of truth for the visual language, inspiration, design tokens, typography, motion physics, layering, and strict restraint rules of Joel Godinez's portfolio. Read this before creating or modifying any section, component, or asset.

---

## 1. Core Creative Concept & Storyline

**"Draw Your Line"** — *Technical Streetwear & Alpine Culture meets Swiss Creative Development.*

The portfolio is designed around a cohesive visual metaphor:
- **The page (`--snow`) is fresh snow.** Calm, editorial, off-white paper/snow canvas with subtle analog film grain.
- **Scrolling is an alpine descent.** The user starts at the peak (`2847 m` in Hero) and descends through Selected Work and About down to the valley (`0 m`, the dark "Night Run" Contact section).
- **The orange ski trace ([`SkiLine`](src/components/SkiLine.jsx)) is the red thread ("roter Faden").** A procedural safety-orange carving trace draws itself live down the entire `<main>` container as the user scrolls, physically connecting every section.

### What This Aesthetic IS vs. IS NOT

| ✅ DO (Brand DNA) | ❌ AVOID (Anti-Patterns) |
|---|---|
| Oakley Factory Team / Arc'teryx System_A / Nike Lab editorial rigor | Generic dark SaaS/AI templates with glowing purple/blue gradients |
| Printed sports & football zines (halftone dots, risograph grain, bold vertical/wide type) | Hacker/terminal/CLI aesthetics (green monospace prompts, ASCII art) |
| Swiss graphic grid discipline + asymmetric poster drops | Chaotic maximalism or rainbow color palettes |
| Kinetic, physical motion (carving curves, speed-streak blur, crisp clip reveals) | Bouncy/cartoonish UI animations or gratuitous full-screen 3D noise |
| High-contrast clarity & WCAG-conscious accessibility | Hard-to-read tiny orange text on light backgrounds |

---

## 2. Visual Inspiration & References

1. **Alpine / Technical Sportswear Poster ("Oakley — Draw Your Line")**
   - **Palette:** Snow white, deep cobalt sky, safety orange skis/accents, crisp ink black.
   - **Graphic motifs:** GPS coordinates in monospace `(46.6606° N, 8.0536° E)`, small technical block captions placed cleanly at corners.
   - **Motion language:** Directional speed-streak blur when moving fast.
2. **Vintage & Modern Football / Sports Posters (Neymar Santos, Nike R9 2002)**
   - **Texture:** Analog film/paper noise, duotone color washes, halftone dot matrices over photography.
   - **Contrast:** Stark negative space paired with oversized display typography and handwritten/graphic focal numbers.
3. **Swiss Creative Dev & Awwwards Craft**
   - References: `oulei.ch`, `andreas.vision`, `ntch.design`, `dejiajetomobi.com`, `codeofsagar.in`.
   - Strict 12-column grids, butter-smooth scroll physics (Lenis), bespoke micro-interactions where hover and keyboard focus share identical visual polish.

---

## 3. Color System & Contrast Rules

Defined exclusively in [`src/index.css`](src/index.css). **Never hardcode hex colors inside component CSS.**

| Token | Value | Role | Contrast & Usage Rules |
|---|---|---|---|
| `--snow` | `#f4f3ef` | Primary page canvas ("snow") & light text on dark sections | Warm off-white (never sterile `#ffffff`). Pairs with global `0.07` opacity SVG fractalNoise grain (`body::after`). |
| `--snow-2` | `#e9e7e1` | Subtle dividers, muted borders, inactive HUD track | Use for hairline separators inside light sections. |
| `--ink` | `#0d0d10` | Primary typography, structural rules, dark "Night Run" background (`#contact`) | Deep ink black. Used for all standard body copy on `--snow`. |
| `--ink-soft` | `#55555c` | Secondary labels, mono metadata, captions, muted copy | Meets WCAG AA contrast on `--snow`. |
| `--cobalt` | `#1435e0` | Image fallback backgrounds, duotone multiply washes, focus outlines on light surfaces | High-saturation athletic blue. Do not overuse as background for large text blocks. |
| `--orange` | `#ff5a1f` | Signature ski trace, directional marks, large display numbers/words, hover accents on dark `#contact` | **STRICT ACCESSIBILITY RULE:** Never use `--orange` for small body text or tiny labels on `--snow` (contrast ratio ~3:1 is too low). Restrict `--orange` on `--snow` to graphics, borders, dots, and large display numbers/headlines (≥ 18pt bold / ≥ 24pt), or use freely on `--ink` (`#contact`). |
| `--yellow` | `#e8c426` | Printed sports-poster yellow (Neymar zine accent), behind portrait cutouts, solid sticker/stamp backgrounds paired with `--ink` text | **STRICT ACCESSIBILITY RULE:** Never use `--yellow` for text on `--snow`. Use `--yellow` only for solid fills/badges holding `--ink` text, oversized `Krait` backdrop type on `--cobalt`/`--ink`, or minimal marker doodles. |

### Alpha / Translucent Variants
When semi-transparent overlays are needed, use CSS Color 4 syntax matching the token RGBs:
- `rgb(244 243 239 / <alpha>)` for `--snow`
- `rgb(13 13 16 / <alpha>)` for `--ink`
- `rgb(255 90 31 / <alpha>)` for `--orange`
- `rgb(232 196 38 / <alpha>)` for `--yellow`

---

## 4. Typography & Hierarchy

Three distinct font voices work together, declared in [`index.html`](index.html) and [`src/index.css`](src/index.css):

1. **Primary Display & Body — `Archivo` (`--font-display`, `--font-body`)**
   - Loaded as a variable font (`wdth 62..125`, `wght 100..900`).
   - **Wide Display Hero / Statement:** `font-stretch: 125%` (or `112%` for editorial statements), `font-weight: 700–900`, tight tracking (`-0.03em` to `-0.035em`), tight leading (`0.94` for hero, `1.18` for statements).
   - **Body Copy:** `1rem` (`0.875rem–0.95rem` for poster-style notes), `line-height: 1.6`, `max-width: 34ch–36ch` for crisp editorial column proportions.
2. **Graphic Accent Display — `Krait` (`--font-accent`, local `public/fonts/KraitSolid.otf`)**
   - Falls back to `var(--font-display)`.
   - Used for bold graphic poster headers and monumental numerals:
     - Project drop numbers (`.poster__num`, `clamp(3.5rem, 7vw, 6.25rem)`)
     - Section display titles (`"LINES I'VE DRAWN."` in [`Projects.css`](src/sections/Projects.css))
     - Night Run finale CTA (`"LET'S DRAW YOUR LINE."` in [`Contact.css`](src/sections/Contact.css))
   - Always `font-stretch: normal; font-weight: 400; text-transform: uppercase; letter-spacing: 0.015em;`.
3. **Technical Telemetry — `Geist Mono` (`--font-mono`)**
   - Use the global `.mono` utility class: `0.75rem`, `uppercase`, `letter-spacing: 0.02em`.
   - Used for GPS coordinates, section indices `(02) — SELECTED WORK`, tech stacks, image captions (`Fig. 03 — Home slopes`), altitude HUD, and pill tags.

---

## 5. Layout Grid, Spacing & Layering

### Global Grid Tokens
- `--max: 1600px` max container width, centered (`margin: 0 auto`).
- `--gutter: clamp(1rem, 2.5vw, 2rem)` consistent outer padding and column gap.
- `--nav-h: 64px` fixed header height.
- **12-column CSS Grid** (`repeat(12, minmax(0, 1fr))`) on desktop, collapsing cleanly to 6 columns or 1 column down to `375px`.
- **One loud moment per screen:** Never stack multiple competing visual fireworks in the same viewport. Let negative space (`--snow`) frame each focal piece.

### Z-Index Architecture (Crucial for the Ski Line)
Sections on snow (`Hero`, `Projects`, `About`) **must not** have opaque backgrounds, allowing `--snow` and the procedural ski trace to flow uninterrupted.

| Layer | `z-index` | Element | Behavior |
|---|---|---|---|
| Base Snow | `0` | `body` (`--snow`) | Base canvas |
| Ski Trace | `1` | [`SkiLine`](src/components/SkiLine.jsx) (`svg` inside `<main>`) | `position: absolute; pointer-events: none; aria-hidden="true"`. Curves behind foreground posters/copy and over open snow. |
| Interactive Content | `2` | `.hero__body`, `.work__grid`, `.about__statement`, `.about__lists`, `#contact` | Sits above the orange line so copy and clickable cards remain unobstructed. `#contact` uses `background: var(--ink)` as the full-width "Night Run" terminator. |
| Altitude HUD | `50` | [`AltitudeMeter`](src/components/AltitudeMeter.jsx) | Fixed right-edge telemetry (`2847 m → 0 m`), switches to `.altitude-hud--dark` over `#contact`. Hidden below `768px`. |
| Navigation | `100` | [`Nav`](src/sections/Nav.jsx) | Fixed top bar; hides on scroll down, returns on scroll up, switches to `.is-dark` over `#contact`. |
| Contact Trigger | `120` | [`ContactDrawer`](src/components/ContactDrawer.jsx) button | Always-accessible top-right frosted pill (`is-dark` over `#contact`). |
| Modals / Drawers | `220+` | [`ContactDrawer`](src/components/ContactDrawer.jsx), [`ProjectModal`](src/components/ProjectModal.jsx) | Full-screen backdrop + panel; locks Lenis (`lenis?.stop()`) and `body` scroll while open. |
| Film Grain Overlay | `9999` | `body::after` | Fixed pointer-events-none paper texture across the entire viewport. |
| Skip Link | `10000` | `.skip-link` | Accessible keyboard skip link at top-left. |

---

## 6. Image & Poster Treatment

All visual assets live in `public/images/` and are referenced from [`src/content.js`](src/content.js).

### Art Direction for Photography & Visuals
- **Palette lock:** Deep cobalt blue, safety orange accents, crisp snow white, deep charcoal/black shadows.
- **No generic stock smiles or laptop mockups.** Imagery should feel editorial, kinetic, and tactile (motion blur, chalk dust, light trails, alpine ridges, analog film grain).
- **Fallback resilience:** Every image frame (`hero__media-frame`, `poster__frame`, `about__frame`) sets `background: var(--cobalt)` and hides broken `<img>` elements via `onError` so layouts never show broken image icons.

### The "Release Poster" Card Pattern ([`ProjectCard`](src/components/ProjectCard.jsx))
1. **Default state:**
   - Full-color crisp photography (`object-fit: cover; transform: scale(1.01)`) — **no dither, grayscale, or halftone overlays**.
   - Mono corner tags (`DROP 01/03`, project GPS coords).
2. **Hover & `:focus-visible` state (strictly identical):**
   - Subtle zoom (`scale(1.035)`) paired with a brief optical rack-focus blur reveal (`feGaussianBlur` settling `4 → 0`).
   - `"VIEW PROJECT →"` pill wipes in from left via `clip-path: inset(0 0 0 0)` alongside a `--yellow` zine drop stamp (always visible on `@media (hover: none)` touch devices).
   - Title underline draws in via `background-size: 100% 2px`.

### Home About & Playful Zine Layering (About & Modals — "A + C" Restraint)
Keep Hero and the resting scroll disciplined; concentrate playful streetwear/retro-print touches in **About** and inside **hover/focus/modal** states:
- **Home About Poster ([`About.jsx`](src/sections/About.jsx)):** `4:5` portrait frame showcasing Joel's real photography from Birg / Schilthorn in Lauterbrunnen (`/images/about.jpg`) with corner telemetry tags (`BIRG · SCHILTHORN` and `(46.5618° N, 7.8576° E)`).
- **Two-Layer Interactive Portrait ([`ZinePortrait`](src/components/ZinePortrait.jsx)):** Top layer renders full-color ski gear photography (`/images/about-ski.jpg`); hovering with a pointer opens a live radial mask revealing the bottom layer with `--yellow` `Krait` backdrop type on `--cobalt` and minimal `--orange`/`--yellow` SVG marker doodles (crown, eye-star). Keyboard (`Enter`/`Space`) and touch tap toggle full reveal (`aria-pressed`).
- **Print Catalog Specs ([`ZineBarcode`](src/components/ZineBarcode.jsx)):** Inline deterministic SVG barcodes and `--yellow` edition stamps inside [`ProjectModal`](src/components/ProjectModal.jsx) for a technical streetwear lookbook finish.

---

### Buttons — one system ([`index.css`](src/index.css) `.btn`)

Every clickable button or button-styled link uses the shared `.btn` class. Never restyle a button's colours or hover inside a component file.

- **Shape & type:** pill (`999px`), `--font-mono`, uppercase, `0.06em` tracking.
- **One hover for everything:** `:hover` = `:focus-visible` = `.is-cursor-active` → `--yellow` fill, `--yellow` border, `--ink` text. No lift/translate (the custom cursor's magnetic pull owns `transform`).
- **`--orange` is never a button hover.** It belongs to the ski line, dots and display accents.
- **Variants change only the resting state:** `.btn` (outline), `.btn--solid` (ink fill, primary action), `.btn--quiet` (no border, inline actions), `.btn--on-dark` (outline on `--ink`).
- **Sizes:** `.btn--xs` 24px (HUD), `.btn--sm` 36px, default 44px, `.btn--lg` 56px (page CTAs, form submit). `.btn--icon` for icon-only circles.
- **Component overrides** (position, frosted background) must be written as `.btn.component`, because `index.css` loads after component CSS.
- Text links (e.g. drawer email) use the same yellow marker highlight on hover, never orange text on `--snow`.

## 7. Motion Physics & Signature Effects

Smooth scroll and animation primitives live in [`src/lib/smoothScroll.js`](src/lib/smoothScroll.js).
- **Lenis:** `duration: 1.15`, `smoothWheel: true`, synced to `gsap.ticker` and `ScrollTrigger.update`.
- **Standard Easing Tokens:**
  - `--ease-out: cubic-bezier(0.16, 1, 0.3, 1)` (GSAP `expo.out` / `power3.out` equivalent) — fast launch, silky settle, **zero cartoonish bounce**.
  - `--ease-in-out: cubic-bezier(0.65, 0, 0.35, 1)` for subtle ambient loops.

### Signature Scroll & Velocity Systems
1. **Procedural Playful Ski Line ([`SkiLine.jsx`](src/components/SkiLine.jsx))**
   - Replaces mechanical sine-wave loops with authentic freeride skiing choreography: sweeping high-G carves, snappy double wiggles (moguls), diagonal slashes across the face, and asymmetric drifts.
   - Uses Catmull-Rom spline tangents with strictly clamped monotonic $y$ progression (preventing scroll-scrub reversals while allowing full lateral expressiveness).
   - Includes interactive reroll: users can click the tip marker (`.skiline__tip`) or the `RUN 01 ⟳` pill in [`AltitudeMeter.jsx`](src/components/AltitudeMeter.jsx) to generate a fresh, randomized alpine descent in real time.
   - Scrubbed via `ScrollTrigger` so the drawn tip tracks near viewport center; finishes into the `#contact` boundary.
2. **Oakley Directional Velocity Blur ([`MotionBlurDefs.jsx`](src/components/MotionBlurDefs.jsx))**
   - Reads `lenis.velocity` on every GSAP tick.
   - When `|velocity| > 14`, applies `html.is-streaking` and dynamically drives vertical `feGaussianBlur` filters (`#oakley-scroll-blur` on media frames, softer `#oakley-scroll-text-blur` on display headlines) plus `--scroll-skew` (`±2.2deg` max).
   - Completely disables filters at rest (`stdDeviation="0 0"`) for zero idle GPU cost.
3. **Hero Speed Entrance ([`Hero.jsx`](src/sections/Hero.jsx))**
   - Uses horizontal entrance blur filters (`#oakley-hero-img-blur`, `#oakley-hero-text-blur`) combined with staggered character rise (`yPercent: 115 → 0`) and clip-path unmasking, settling cleanly to sharp text/image.
4. **Word-by-Word Scroll Reveal ([`About.jsx`](src/sections/About.jsx))**
   - Editorial statement scrubs word opacities (`0.14 → 1`) across scroll progress while keeping the full sentence accessible via `.sr-only`.

---

## 8. Accessibility & Code Hygiene Checklist

Every PR / agent change must pass these rules:

- [ ] **Reduced Motion:** Guard all GSAP/Lenis/SVG-filter setups with `prefersReducedMotion()`. CSS transitions/animations are already neutralized globally in `index.css`. When reduced motion is active, the static final state (including the full `SkiLine`) must render cleanly.
- [ ] **Keyboard Parity:** Every `:hover` effect on interactive elements (`ProjectCard`, `Nav`, `Contact` email/copy) must have an identical `:focus-visible` rule.
- [ ] **Modal/Drawer Hygiene:** Lock Lenis (`lenis?.stop()`) and body scroll when overlays open, support `Escape` to close, restore/manage focus cleanly, and expose `aria-modal` / `aria-label`.
- [ ] **Semantic Landmarks & Headings:** Exactly one `<h1>` in `Hero.jsx`; sequential `<h2>`/`<h3>` per section; decorative SVGs/HUDs marked `aria-hidden="true"`.
- [ ] **No Style Drift:** Use `src/content.js` for copy/project data, `src/index.css` for design tokens, and plain component-scoped `.css` files (no Tailwind or CSS-in-JS).
- [ ] **Build Verification:** Always verify changes with `npx vite build` (exit 0) and inspect responsiveness from desktop (`1600px`) down to mobile (`375px`).

---

## 9. File Map for Agents

```text
c:\DEV\joelz.ch
├── public/
│   ├── fonts/KraitSolid.otf         # Graphic display font (--font-accent)
│   ├── images/                      # hero.jpg, about.jpg (Birg/Schilthorn), about-ski.jpg, project-01..03.jpg
│   └── logo.svg                     # Brand mark (auto-inverts in dark Nav)
└── src/
    ├── index.css                    # Design tokens, grain overlay, motion-blur hooks
    ├── content.js                   # All copy, coordinates, socials, project items
    ├── App.jsx                      # Router shell: CustomCursor, MotionBlurDefs, Nav, ContactDrawer
    ├── lib/smoothScroll.js          # Lenis + GSAP ScrollTrigger + prefersReducedMotion
    ├── data/toolIcons.js            # SVG icon definitions for AboutMe toolkit grid
    ├── pages/
    │   ├── Home.jsx                 # Main descent page: AltitudeMeter + SkiLine + Hero/Projects/About/Contact
    │   └── AboutMe.jsx / .css       # Dedicated /about page: ZinePortrait, Toolkit, ExperienceAccordion, CTA
    ├── components/
    │   ├── SkiLine.jsx / .css       # Procedural playful orange ski trace + run reroll
    │   ├── AltitudeMeter.jsx / .css # Right-edge elevation HUD (2847 m → 0 m) + RUN 01 ⟳ trigger
    │   ├── MotionBlurDefs.jsx       # Velocity-driven SVG directional blur filters
    │   ├── ZinePortrait.jsx / .css  # Two-layer ski-gear -> summit reveal portrait
    │   ├── ZineBarcode.jsx / .css   # Deterministic catalog barcode SVG strip
    │   ├── ExperienceAccordion.jsx / .css # Interactive track-record accordion on /about
    │   ├── CustomCursor.jsx / .css  # Yellow circle cursor + subtle sticky button morph
    │   ├── ProjectCard.jsx / .css   # Full-color release poster card with rack-focus hover
    │   ├── ProjectModal.jsx / .css  # Full project detail viewer + catalog spec
    │   └── ContactDrawer.jsx / .css # Persistent top-right contact pill + slide-over drawer
    └── sections/
        ├── Nav.jsx / .css           # Minimal fixed header with dark-section inversion
        ├── Hero.jsx / .css          # 12-col poster hero, dynamic name sizing, streak intro
        ├── Projects.jsx / .css      # (02) Selected Work asymmetric 3-drop poster grid
        ├── About.jsx / .css         # (03) Scrubbed word-reveal story + Birg/Schilthorn poster
        └── Contact.jsx / .css       # (04) Night Run dark finale + copy email + finish line
```
