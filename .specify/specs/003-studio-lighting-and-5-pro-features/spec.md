# Feature Specification: 003 — Bright Studio 3D Lighting, 5 Pro Features & 100% Secret Mode Coverage

## 1. Objective & Strict Constraints
Preserve the existing **Atelier Cu-122** visual theme, color palette, typography, layout, and all `7/7` physics unit tests completely intact. Do NOT add any audio or sound effects. Implement:
1. **Bright Studio 3D Lighting** (`RoomEnvironment` + `PMREMGenerator`, `envMapIntensity = 1.6`, 4-light studio rig, `ACESFilmicToneMapping` exposure `1.4`, lightened brushed steel & copper albedos) across all 3D WebGL views.
2. **Live Split-Screen Curtain (`0%–100%`)**: Draggable vertical comparison wipe over the main 3D canvas comparing **Left: Golden Reference (`75 G / 1116 RPM`)** vs **Right: Comparison Run (defaults to `40 G / ~815 RPM` showing Raining Defect, with live slider & `40 G Low`, `Live Run RPM`, `130 G High` presets)**.
3. **3D Hydrostatic Pressure Test Station (`S7 Hydro Test`)**: Hydraulic end-caps clamping the finished `UNS C12200` tube with `0–50 Bar` Pressure Slider (marked with `ASTM B88` proof pressure), quick toggle between `Reference Tube (75 G)` and `Comparison Tube (defaults to 40 G / Live Run)`, holding full pressure (`PASS`) at `60–85 G` and bursting 3D water leaks + pressure drop + `FAIL — Porosity Leakage` above `10–12 Bar` when cast at `< 60 G`.
4. **1-Click Cinematic Auto Demo Tour**: Smooth 4-viewpoint guided camera tour (1. Retracting launder at mold mouth → 2. Radial FLIR thermal solidification front → 3. Stage 6 CNC boring bar scraping 3.0 mm dross → 4. Hydrostatic Pressure Test station) with captions and instant cancel on any mouse drag, scroll, or touch input.
5. **3D Water-Spray Cooling Jacket + `Cooling Water Flow (L/min)` Slider**: External cooling manifolds + 20 spray nozzles + dynamic water mist density during Stage 4, coupled cleanly to Chvorinov's solidification time and radial heat flux while preserving default baseline physics (`45 L/min` = `1.00×` baseline).
6. **Official Mill Test Report (`MTR`) Modal**: Formal `ASTM B88 / UNS C12200 / EN 10204 3.1` quality certificate auto-populated with live run data, Hydrostatic Test `PASS / REJECT` status, QA stamp, and Print/Save PDF support.
7. **100% Interactive Arabic Secret Defense Mode Coverage**: Every single UI box, card, slider, button, KPI tile, stage pill, chart, and 3D part triggers a 4-part Arabic charter (`1. ما هو هذا المربع / العنصر؟`, `2. ما وظيفته في خط الإنتاج؟`, `3. على ماذا يعتمد / ما قانونه؟`, `4. ماذا يحدث لو غيّرناه؟`).

## 2. Acceptance Criteria
- [ ] Existing Atelier Cu-122 CSS palette, typography, and layout preserved untouched; zero audio code added.
- [ ] `npm test` passes all `7/7` existing physics tests + new tests covering cooling water flow coupling and hydrostatic test pass/fail logic.
- [ ] `npm run build` succeeds with zero TypeScript errors and outputs updated single-file `dist/index.html` & `docs/index.html`.
- [ ] Bright studio 3D lighting verified visually across Factory 3D, Split-Screen Curtain, Hydrostatic Test 3D, and Tube Specimen 3D.
- [ ] All 5 new features + 100% Arabic Secret Defense Mode coverage verified in browser (Desktop + Mobile) with `0` console errors.
- [ ] Updated build pushed to `chgffgt5-svg/me315-hcc-copper-twin` and live GitHub Pages URL verified.
