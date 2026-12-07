# _parked — pieces kept for the rebuild

Not imported by the app. Copy a piece back into `src/` when you want it.
The full old site is in git: commit `98b546e` ("Snapshot: 'Draw Your Line' site before blank-slate restart").

## goggles-portrait/
The paper-cutout portrait: drag/hover to reveal Joel behind the goggles (WebGL water reveal, falls back to plain images).

- `WaterPortrait.jsx` / `.css`
- `images/portrait-gear.webp`, `images/portrait-face.webp` → copy to `public/images/`
- Needs: `shared/smoothScroll.js` (gsap + prefersReducedMotion)

```jsx
<WaterPortrait
  gearImage="/images/portrait-gear.webp"
  faceImage="/images/portrait-face.webp"
  alt="Paper cutout of Joel in a helmet, goggles and face mask. Underneath, the same cutout of him in just a beanie with the goggles pushed up."
/>
```

## shared/
- `smoothScroll.js` — Lenis + GSAP ScrollTrigger setup (`initSmoothScroll()`, `lenis`, `gsap`, `prefersReducedMotion`).
- `site.js` — the old `site` object (name, email, status, socials, portrait paths). The live contact details are in `src/site.js`.
