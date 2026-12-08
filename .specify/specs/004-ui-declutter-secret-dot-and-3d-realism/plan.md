# Implementation Plan: 004 — Phase A (UI/Controls) & Phase B (3D Realism)

## Phase A — UI Architecture, Side Navigation & Secret Dot (Execute Now)
1. **`src/components/HeaderBar.tsx`:**
   - Replace horizontal `.nav-strip` with a clean `☰` button opening a left slide-over Navigation Drawer for Spaces `01..05`.
   - Add a tiny discreet `.` button right after `PDF`: 3 rapid clicks activate Secret Mode and reveal a compact floating menu (`ON / OFF`, `Single Click`, `Double Click` default).
2. **`src/App.tsx`:**
   - Add `secretTrigger: 'single' | 'double'` (default `'double'`).
   - When `defenseOpen` is true and `secretTrigger === 'double'`, listen to `dblclick` on `[data-inspect]` so normal single-click interactions on buttons, sliders, and tabs work with zero conflict. When `secretTrigger === 'single'`, listen to `pointerdown` as before.
3. **`src/spaces/FactoryLineSpace.tsx`:**
   - Consolidate floating HUD & defect buttons into a single tidy `Controls` drawer/popover button (`Split-Screen`, `FLIR`, `Cutaway`, `Camera Presets`, `Zoom +/-`, `Defect Demos`) so the 3D Hero Canvas is completely clean.
   - Add `Freeze` button beside `Play` (passes `frozen` flag; ready for Phase B full-motion freeze in `FactoryScene3D` & `HydrostaticScene3D`).
4. **`src/styles/app.css`:** Add clean styles for left Nav Drawer, discreet `.` dot button & mini menu, and `Controls` floating panel.

## Phase B — 3D Models, Lighting, Cameras & Realism (Gated — Wait for User Go-Ahead)
- `src/components/studioLighting.ts`: Calibrated foundry lighting (`exposure: 1.05`, overhead `SpotLight`, procedural brushed-metal texture generator).
- `src/components/FactoryScene3D.tsx`: Transparent mold in `S3 Pour`, smooth cinematic camera per stage, persistent Auto Tour with independent zoom distance, `frozen` full-freeze support, progressive Slow Motion & 3D defect streaks/cracks in Split-Screen.
- `src/components/HydrostaticScene3D.tsx`: `Run Test` animated pressurization, internal translucent water column, 3D Pressure Gauge macro zoom, progressive seepage -> jet bursts + gauge needle drop on 40 G tube.
- `src/components/TubeSpecimen3D.tsx`: Match calibrated foundry lighting & brushed copper/steel materials.
