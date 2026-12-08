# Feature Specification: 002 — Atelier Cu-122 Visual Redesign & GitHub Pages Deployment

## 1. Objective
Rebuild the entire visual design system, color palette, typography, and responsive layout of the ME315 HCC Copper Digital Twin from scratch according to `DESIGN.md` ("Atelier Cu-122 · Warm Obsidian & Burnished Copper Instrument") — eliminating crowded box-in-box clutter, making the 3D Factory Line a full-width Hero Canvas with frosted glass floating HUD controls, guaranteeing flawless mobile phone usability, and publishing permanently to **GitHub Pages** (`https://chgffgt5-svg.github.io/me315-hcc-copper-twin/`).

## 2. Strict Invariants (Do NOT Alter)
- `src/engine/physics.ts`, `src/engine/alloys.ts`, `src/engine/types.ts`, `src/engine/physics.test.ts` (7/7 tests) remain **100% unchanged**.
- `src/data/inspectorKnowledge.ts` and `src/data/processComparison.ts` remain intact in engineering accuracy and Arabic translations.
- `FactoryScene3D.tsx` and `TubeSpecimen3D.tsx` retain all 3D geometry, 6-stage animation, FLIR thermal mode, defect VFX, and raycasting (only scene background/fog hex aligned to warm obsidian `#0b0b0e` so the Hero Canvas blends seamlessly).
- Secret Arabic Defense Mode (`Shift + D` or triple-click `HCC` emblem, `Esc` to close) retains full functionality with refined visual styling.

## 3. Acceptance Criteria
- [ ] `DESIGN.md` authored and strictly followed across `tokens.css`, `app.css`, all components, and all 5 spaces.
- [ ] Space 01 presents the 3D HCC Factory Line as a full-width Hero Canvas with floating frosted-glass HUD controls and clean architectural metric strips below (zero nested card clutter, restrained warm obsidian + burnished copper palette).
- [ ] Zero horizontal overflow and crisp layout on both Desktop (`1280×800`) and Mobile (`390×844`) viewports.
- [ ] `npm test` passes `7/7` and `npm run build` succeeds cleanly with single-file `dist/index.html`.
- [ ] Public GitHub repo `chgffgt5-svg/me315-hcc-copper-twin` created, code + GitHub Pages deployment live, and the public HTTPS GitHub Pages URL verified directly in a real browser with `0` console errors.
