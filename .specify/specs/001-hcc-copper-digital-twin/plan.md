# Technical Implementation Plan: 001 — ME315 HCC Copper Digital Twin

## 1. Architecture & Tech Stack
- **Directory:** `/home/antigravity/me315-hcc-copper-twin` (independent from existing solar projects).
- **Framework:** `Vite` + `React 19` + `TypeScript` (strict mode).
- **3D WebGL Engine:** `three` (`Three.js`) rendered directly via dedicated React wrapper components (`FactoryScene3D.tsx`, `TubeSpecimen3D.tsx`) with custom PBR materials, procedural metallic roughness/normal detail, dynamic blackbody & FLIR Ironbow coloring, instanced particles for molten pouring stream / raining droplets / water-quench mist / boring chips, and clean OrbitControls + pointer raycasting (clicking 3D machine parts in Secret Defense Mode explains that exact machine component!).
- **Styling:** Pure custom Vanilla CSS (`src/styles/theme.css` + `src/styles/layout.css`) with CSS custom properties supporting 3 themes (`dark` Foundry SCADA, `light` Technical Lab, `blue` CAD Blueprint), dynamic font scaling (`100%–160%`), RTL support inside the Arabic Secret Defense Drawer, and `@media print` A4 PDF layout.
- **Offline Single-File Build:** `vite-plugin-singlefile` bundles JS + CSS + Three.js into a single self-contained `dist/index.html` with zero external CDN requests.
- **Testing:** `vitest` unit test suite covering the entire physics engine (`src/engine/physics.ts`) to guarantee exact numerical agreement with ASTM B88, ASM Vol. 15, CDA, and Groover equations.

## 2. Module Breakdown
```
me315-hcc-copper-twin/
├── .specify/
│   ├── memory/constitution.md
│   └── specs/001-hcc-copper-digital-twin/{spec.md,plan.md,tasks.md}
├── src/
│   ├── main.tsx
│   ├── App.tsx
│   ├── styles/
│   │   ├── tokens.css          # Theme tokens (Foundry Dark, Lab Light, Blueprint) + Print A4
│   │   └── app.css             # SCADA layout, telemetry cards, modals, RTL Defense Drawer
│   ├── engine/
│   │   ├── types.ts            # Input state, computed physics, defect flags, alloy schema
│   │   ├── alloys.ts           # UNS C12200 + 7 comparison alloys with CDA/ASM citations
│   │   ├── physics.ts          # Zero-arbitrary HCC physics solver (Groover, Chvorinov, Bernoulli, OEE)
│   │   └── physics.test.ts     # Automated verification tests
│   ├── data/
│   │   ├── inspectorKnowledge.ts # Unified English reference + Arabic Secret Defense Charter + Term Glossary + 10 Professor Q&As
│   │   └── processComparison.ts  # HCC vs Continuous Casting vs Sand Casting matrix
│   ├── components/
│   │   ├── HeaderBar.tsx       # Brand emblem (triple-click secret trigger), 5 tabs, text scale, theme, PDF, live status pill
│   │   ├── FactoryScene3D.tsx  # Full WebGL HCC De Lavaud line + FLIR + Retracting Launder + Raining/HotTear/ColdShut + Boring Bar
│   │   ├── TubeSpecimen3D.tsx  # WebGL CAD Tube + Section Cutaway + 3 metallurgical zones + As-Cast/Machined toggle
│   │   ├── TelemetryCharts.tsx # Live Canvas/SVG Thermal Cooling & G-Factor Window charts
│   │   ├── MicrostructureCard.tsx # Schematic Metallographic comparison (HCC vs Sand Casting)
│   │   ├── ReferencePopover.tsx   # Normal-mode "Why This Number?" English card
│   │   ├── DefenseDrawer.tsx      # Secret Arabic Defense Mode drawer (with term dictionary & Q&A tab)
│   │   └── ProcessCompareModal.tsx # Academic HCC vs Continuous Casting vs Sand Casting comparison
│   └── spaces/
│       ├── FactoryLineSpace.tsx   # Space 01: Live 3D HCC Line + Live RPM/Defect Controls + Economics/OEE
│       ├── TubeCadSpace.tsx       # Space 02: 3D CAD Specimen + Zones + Microstructure Preview
│       ├── SolverSpace.tsx        # Space 03: Live Inputs + 4 Suitability Gates + 4 Core Equations
│       ├── AlloySpace.tsx         # Space 04: Alloy Directory + Comparison trigger
│       └── VerdictSpace.tsx       # Space 05: Verdict Banner + Sensitivity + Assumptions/Refs + PDF
├── index.html
├── package.json
├── tsconfig.json
└── vite.config.ts
```

## 3. Physics Verification Rules
1. `GF_OD = (omega^2 * Ro) / g` and `GF_ID = (omega^2 * Ri) / g`; changing `RPM` updates both G-factors live, and changing `GF_OD` target updates `RPM` via Groover Eq. 11.3 `N = (30/pi) * sqrt(2*g*GF/Do)`.
2. `V_cast = pi/4 * (Do^2 - Di^2) * L`; `V_liq = V_cast * (rho_s / rho_l)`; `m_pour = m_cast * 1.03`.
3. `M = V_cast / (pi * Do * L)`; `Ts = t_cond(Chvorinov H13) + t_interf(Zircon wash h_i=1500)`; `Cm_eff = Ts / M^2`.
4. `t_pour = V_liq / (Cd * (pi/4 * d_spout^2) * sqrt(2 * g * h_head))`.
5. `E_melt = (c_s*(Tm - 25) + L_f + c_l*(T_pour - Tm)) / (3.6e6 * eta_furnace)`.
6. Defect states:
   - `raining`: `GF_ID < 60`
   - `hotTearing`: `GF_OD > 100`
   - `coldShut`: `t_pour >= Ts`
   - `aspectRatioWarn`: `L / Do > 12`
   - `drossWarn`: `a_id < 3.0`
   - `suitable`: `!raining && !hotTearing && !coldShut && !aspectRatioWarn && !drossWarn`
   - `OEE.quality`: `suitable ? 97.5% : 0% (Batch Rejected — Defect)` (with transparent formula `OEE = Availability × Performance × Quality`).

## 4. Verification Plan
1. Run `npm test` (`vitest run`) to verify all physics calculations, boundary defect triggers, and alloy overrides.
2. Run `npm run build` to verify TypeScript strict compilation and single-file HTML bundling.
3. Launch local preview server (`IsDaemon: true`) and delegate full interactive visual & functional audit to the `browser` subagent across all 5 spaces, FLIR mode, Raining defect mode, Boring Bar stage, Normal Reference Popover, and Secret Arabic Defense Mode (`Shift+D`), collecting verified screenshots for the Evidence Report.
