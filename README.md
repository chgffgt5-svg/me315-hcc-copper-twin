# ME315 · Horizontal Centrifugal Casting (HCC) 3D Digital Twin

**Live Factory Digital Twin:** https://chgffgt5-svg.github.io/me315-hcc-copper-twin/

Interactive WebGL 3D Factory SCADA & Engineering Solver for **Horizontal Centrifugal Casting (HCC)** of **UNS C12200 (DHP Copper)** solar water heater collector header pipes (`ASTM B88 Nominal 4"` = `104.78 mm OD`), designed for **ME315 — Manufacturing Processes & Engineering Materials**.

## Highlights
- **Zero Arbitrary Inputs:** Every constant, allowance, and equation is verified against **ASTM B88 / B75**, **ASM Handbook Vol. 2 & Vol. 15**, **Copper Development Association (CDA)**, and **Groover (*Fundamentals of Modern Manufacturing*, Ch. 10 & 11)**.
- **Hero 3D WebGL De Lavaud Production Cell:** 6-stage interactive cycle (`Preheat & Coat` → `Spin-Up` → `Retracting Pour` → `Directional Freeze & Quench` → `Extract` → `Stage 6 CNC ID Boring Bar`), **FLIR Ironbow Thermal Imaging**, cutaway view, and live physical defect rendering (**Raining** at `GF_ID < 60 G`, **Longitudinal Hot Tearing** at `GF_OD > 100 G`, **Cold Shut** at `t_pour ≥ T_s`).
- **Atelier Cu-122 Design System:** Warm Obsidian & Burnished Copper visual identity (`DESIGN.md`), 3 switchable themes (`Obsidian`, `Ivory`, `Blueprint`), A4 print-ready PDF report, and responsive mobile support.
- **100% Offline Single-File Ready:** Built with `vite-plugin-singlefile` into standalone [dist/index.html](./dist/index.html) / [docs/index.html](./docs/index.html).

## Development & Verification
```bash
npm install
npm test      # 7/7 physics verification tests (Vitest)
npm run build # Produces single-file offline dist/index.html
```
