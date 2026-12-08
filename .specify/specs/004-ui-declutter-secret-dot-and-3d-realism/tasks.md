# Execution Tasks: 004 — Phase A & Phase B (Completed)

## Phase A — UI Declutter, Side Nav (`☰`), Secret Dot (`.`) & Freeze/Controls
- [x] **A1.** Move Spaces `01..05` into slide-out Navigation Drawer (`☰`) in `HeaderBar.tsx`.
- [x] **A2.** Add discreet `.` button after `PDF` (3 clicks activate Secret Mode + `ON/OFF` + `Single / Double Click` default `'double'`) and wire zero-conflict `dblclick` vs `pointerdown` in `App.tsx`.
- [x] **A3.** Declutter `FactoryLineSpace.tsx` with unified `Controls` panel and dedicated `Freeze` button beside `Play`.
- [x] **A4.** Verify `npm test` (9/9) and `npm run build` succeed before starting Phase B.

## Phase B — 3D Lighting, Transparency, Cameras, Slow-Mo Defects & Realistic Hydrostatic Test
- [x] **B1.** Calibrated Foundry Studio Lighting & procedural brushed-metal PBR (`studioLighting.ts`, `FactoryScene3D.tsx`, `TubeSpecimen3D.tsx`, `HydrostaticScene3D.tsx`).
- [x] **B2.** Stage 3 transparent mold + front-side pour camera + smooth stage transitions + independent Zoom In/Out (`+`/`-` & scroll) during locked Auto Demo Tour + Full Freeze.
- [x] **B3.** Split-Screen defect zoom-in + progressive Slow Motion (`1.0 -> 0.18 -> 0.0`) + realistic 3D molten droplet streaks (`InstancedMesh`) & jagged glowing hot-tear fissures.
- [x] **B4.** Realistic Hydrostatic Test sequence (`Run Test`: Clamping → Filling → Pressurizing → Hold/Leak, high-res 0–50 Bar analog pressure gauge, gauge/leak camera auto-focus, progressive water leak arcs, mist & wet puddle sheen).
- [x] **B5.** `npm test && npm run build` verification & direct push to GitHub Pages (browser QA explicitly skipped per user instruction).

## Phase B.1 — Polish Refinements (Completed)
- [x] **B6.** Start `Auto Tour` from Stage 1 (`S1 Preheat → S2 → S3 → S4 FLIR → S5 → S6 Boring + Showcase → S7 Hydro`) instead of `S3`.
- [x] **B7.** Remove Split-Screen stop/halt so both halves run continuously and clearly display the final defective casting.
- [x] **B8.** Always reset `S7 Hydro Test` to clean `0 Bar` pre-test state upon entry or specimen switch (never opens pre-burst).
- [x] **B9.** Add S6 Post-Boring Cinematic 3D Product Showcase Reveal (tube glides away from exit, stands at angled hero tilt ~56°, spins under warm spotlight with cinematic camera orbit and 1-click `Full Tube / Interior Cut` toggle).
