# Implementation Plan: 003 — Bright Studio Lighting, 5 Pro Features & 100% Secret Mode

## 1. Physics Extensions (Backward-Compatible, Zero Drift on Existing 7/7 Tests)
- `src/engine/types.ts` & `src/engine/physics.ts`:
  - Add optional `coolingWaterFlowLpm?: number` (defaults to `45` L/min in `DEFAULT_INPUTS` and inside `computeHCCProcess`).
  - Compute `effectiveHInterfaceW = inp.hInterfaceW * (flow / 45)^0.35`, so at default `45 L/min` the factor is identically `1.000`, keeping `Ts = 17.6 s`, `Cm_eff = 23.5 s/cm²`, and all `7/7` baseline tests identical to the last decimal!
  - Expose `radialHeatFluxKwM2 = (effectiveHInterfaceW * dTMold) / 1000` and `coolingWaterFlowLpm` on `ComputedProcess`.
  - Add pure helper `evaluateHydrostaticTest(calc, appliedBar)` returning `{ astmProofBar, astmRatedBar, effectiveBar, status: 'PASS' | 'FAIL_POROSITY' | 'FAIL_CRACK', leakThresholdBar, hoopStressMpa, reason }`.

## 2. Bright Studio Lighting Utility (`src/components/studioLighting.ts`)
- Create reusable `setupStudioEnvironment(renderer, scene)` that:
  - Uses `PMREMGenerator` + `RoomEnvironment` -> `scene.environment`.
  - Sets `renderer.toneMapping = THREE.ACESFilmicToneMapping`, `renderer.toneMappingExposure = 1.4`.
  - Adds `HemisphereLight(0xf4f8ff, 0x4a403a, 1.4)`, Key `DirectionalLight(0xfff8f0, 3.2)`, Cool Fill `DirectionalLight(0xdbeafe, 1.8)`, and Rim `DirectionalLight(0xffffff, 2.0)`.
  - Returns a clean `dispose()` function to release `PMREMGenerator` & `envRT` on unmount.

## 3. 3D Components
- **`FactoryScene3D.tsx`**:
  - Upgrade to `setupStudioEnvironment` + lightened brushed steel (`#9aa6b5`–`#c4cdd8`), cast iron (`#4b5563`), copper (`#e67e3c`–`#f49b63`), `envMapIntensity = 1.6`, and localized point lights on launder, cooling nozzles, and boring bar.
  - Upgrade **Cooling Jacket** to full manifold + 5 brass/steel header rings + 20 conical spray nozzles + 320-particle mist cones scaling with `coolingWaterFlowLpm`.
  - Add **Single-Context Dual-Scissor Split-Screen Curtain** rendering Golden Reference (`75 G / 1116 RPM`) on the left and Comparison Run (`40 G` default / slider) on the right with synchronized camera!
  - Add **Stage 7 (`hydro`)** seamlessly inside the 3D Hero Stage OR dedicated **`HydrostaticScene3D.tsx`**: rendering the hydraulic clamp stand, red/steel clamping end-caps, water feed manifold, copper tube with porosity speckles (when `GF_ID < 60 G`), subtle hoop stress glow (when passing), and dramatic 3D pressurized water jet sprays bursting from wall pores when `appliedBar > 11 Bar` on a low-G tube!
  - Support **Auto Demo Tour** smooth camera + stage choreography with instant abort on any user `pointerdown` / `wheel` / `touchstart`.
- **`TubeSpecimen3D.tsx`**: Upgrade to `setupStudioEnvironment` with bright metallic reflections (`envMapIntensity = 1.6`).

## 4. UI Components (Strictly Matching Existing Atelier Cu-122 CSS)
- **`MillTestReportModal.tsx`**: Formal ASTM B88 / UNS C12200 / EN 10204 3.1 Mill Test Report certificate with auto-populated run values, Hydrostatic Test result, QA Approval/Reject stamp, and Print/Save PDF action.
- **`FactoryLineSpace.tsx`**: Integrate Split-Screen Curtain toggle + draggable handle + Comparison bar (`40 G Low`, `Live Run`, `130 G High`), `Auto Demo Tour` button + caption pill, `Cooling Water Flow (L/min)` slider, and `S7 Hydro Test` station controls (`0–50 Bar` pressure slider + `Reference 75 G` vs `Comparison 40 G` tube switch).
- **100% Arabic Secret Defense Mode (`inspectorKnowledge.ts`, `DefenseDrawer.tsx`, `App.tsx`)**:
  - Expand `INSPECTOR_KNOWLEDGE` to cover 100% of every box, card, slider, button, stage pill, chart, and 3D part with the exact 4-question Arabic structure (`1. ما هو هذا المربع / العنصر؟`, `2. ما وظيفته في خط الإنتاج؟`, `3. على ماذا يعتمد / ما قانونه؟`, `4. ماذا يحدث لو غيّرناه؟`).
  - Wire a global click listener in `App.tsx` when `defenseOpen === true` so clicking ANY `[data-inspect]` element anywhere on the page immediately displays its Arabic explanation in the Defense Drawer!

## 5. Verification & Deployment
- Run `npm test` (existing 7 + new cooling/hydrostatic tests) and `npm run build`.
- Sync `dist/index.html` -> `docs/index.html`, verify locally in browser (Desktop + Mobile, bright 3D lighting, all 5 features, 100% Secret Mode), push to `chgffgt5-svg/me315-hcc-copper-twin`, and verify live GitHub Pages URL!
