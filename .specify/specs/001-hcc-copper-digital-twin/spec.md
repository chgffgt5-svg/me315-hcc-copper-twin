# Feature Specification: 001 — ME315 HCC Copper Tube Factory SCADA & 3D Digital Twin

## 1. Objective
Design and implement from scratch an interactive 3D Horizontal Centrifugal Casting (HCC) Factory Digital Twin for producing **UNS C12200 (DHP Copper)** solar water heater collector header / mother pipes (finished OD matching **ASTM B88 Nominal 4"** = `104.78 mm`), surpassing the professor's Sand Casting HTML reference in visual realism, 3D WebGL physics simulation, handbook-verified calculations, and oral defense readiness.

## 2. Verified Engineering Baseline (Zero Arbitrary Inputs)
- **Alloy:** `UNS C12200` (Phosphorus-Deoxidized High-Residual-Phosphorus Copper, `Cu >= 99.90%`, `P = 0.015–0.040%`) per **ASTM B75 / B88** & **CDA**.
- **Material Constants (CDA / ASM Vol. 2 / Groover Table 10.1):**
  - Solid density $\rho_s = 8.94\text{ g/cm}^3$; Liquid density at pour $\rho_l = 8.02\text{ g/cm}^3$ ($\rho_s/\rho_l = 1.115$, matching Groover 4.5% solidification + 7.5% solid volumetric contraction).
  - Melting point $T_m = 1083\text{ °C}$; Thermal conductivity $k = 339\text{ W/(m·K)}$; Linear solid contraction $\alpha_{\text{lin}} = 2.1\%$.
  - Latent heat $L_f = 205\text{ kJ/kg}$; Solid specific heat $c_s = 385\text{ J/(kg·K)}$; Liquid specific heat $c_l = 495\text{ J/(kg·K)}$.
- **Geometry Baseline (ASTM B88 4" Nominal + ASM Vol. 15 Allowances):**
  - Finished tube: $D_{o,\text{fin}} = 104.78\text{ mm}$ (`4.125 in`), $t_{\text{fin}} = 5.0\text{ mm}$, $D_{i,\text{fin}} = 94.78\text{ mm}$, $L = 1000\text{ mm}$.
  - Radial machining allowances (ASM Vol. 15): $a_{\text{OD}} = 1.5\text{ mm}$, $a_{\text{ID}} = 3.0\text{ mm}$ (dross & segregation removal).
  - As-cast dimensions: $D_o = 107.78\text{ mm}$, $D_i = 88.78\text{ mm}$, $t_{\text{cast}} = 9.5\text{ mm}$, $L/D_o = 9.28 \le 12$.
  - Cold H13 steel mold bore: $D_{\text{mold}} = D_o (1 + 0.021) = 110.04\text{ mm}$ with `0.5 mm` zircon refractory wash preheated to `220 °C` (ASM Vol. 15: `200–250 °C`).
- **Process Parameters (Groover Ch. 10 & 11 / ASM Vol. 15):**
  - Pouring temperature: $T_{\text{pour}} = 1170\text{ °C}$ (Superheat $\Delta T = 87\text{ °C}$, within ASM `60–100 °C`).
  - Target Outer G-Factor: $GF_{\text{OD}} = 75\text{ G}$ (Groover `60–80 G`) $\Rightarrow$ $N = 1116\text{ RPM}$, $GF_{\text{ID}} = 61.8\text{ G} \ge 60\text{ G}$.
  - Directional solidification (Chvorinov + coated-die interfacial resistance $h_i = 1500\text{ W/(m}^2\text{·K)}$): $M = V/A_{\text{outer}} = 0.866\text{ cm}$, $T_s = 17.6\text{ s}$ ($C_{m,\text{eff}} = 23.5\text{ s/cm}^2$).
  - Bernoulli pouring spout (`d_spout = 22 mm`, `h_head = 150 mm`, `C_d = 0.80`): $v = 1.72\text{ m/s}$, $Q = 522\text{ cm}^3/\text{s}$, $t_{\text{pour}} = 6.3\text{ s} < T_s$.
  - Melting energy (Groover Eq. 10.1, induction furnace efficiency $\eta = 65\%$): $0.280\text{ kWh/kg}$ (`7.56 kWh/tube`).

## 3. Functional Requirements (5 Spaces + Global Features)
1. **Space 01 — Live HCC Factory Line (3D WebGL SCADA Digital Twin):**
   - Full 3D HCC machine: tilting ladle & pouring basin, motorized retracting De Lavaud pouring launder (`v = L / t_pour`), rotating H13 steel die on 4 drive rollers, water-quench spray ring, hydraulic extractor, and **Stage 6: Internal Boring Bar** entering the solidified tube to shave the inner `3.0 mm` dross layer.
   - 6-Stage animated cycle: `1. Preheat & Coat` -> `2. Spin-Up` -> `3. Retracting Pour & Spread` -> `4. Directional Solidification & Quench` -> `5. Spin-Down & Extract` -> `6. ID Boring & OD Skim`.
   - Interactive controls: Play/Pause, Restart, Stage scrubber, Speed (`0.5x/1x/2x`), Camera presets (`Isometric`, `Longitudinal Cutaway`, `Bore Front View`, `Follow Launder`), **FLIR Thermal Camera Mode** (Ironbow colormap showing OD->ID freeze front), and **Live RPM / G-Factor Override Slider** + **Pouring Spout / Temp quick triggers**.
   - Live 3D physical defect rendering:
     - `GF_ID < 60 G`: Molten copper droplets detaching from the upper wall (**Raining Defect**) + SCADA alarm.
     - `GF_OD > 100 G`: Glowing longitudinal crack seams along the solidifying shell (**Longitudinal Hot Tearing / Hoop Stress**) + SCADA alarm.
     - `t_pour >= Ts`: Premature freeze front blocking axial spread (**Cold Shut / Misrun**) + SCADA alarm.
   - Live telemetry strip (RPM, `GF_OD` / `GF_ID`, Melt/Mold Temp, Process Gate Status, Real-time Thermal & RPM chart) + **Factory Economics & Yield Strip** (`Cycle Time`, `Tubes/hr`, `kWh/kg`, `As-Cast Yield %`, `Net Machined Yield %`, `Live OEE %` tied to defect status).
2. **Space 02 — Tube CAD, Metallurgy & Microstructure:**
   - Interactive 3D WebGL tube specimen with `As-Cast` vs `Machined Finished` toggle, `Section Cutaway` showing the 3 HCC metallurgical zones (`Fine Chill OD`, `Columnar Mid-Wall`, `Inner Dross Layer 3.0 mm`), and live animated dimension callouts.
   - **Microstructure & Grain Refinement Preview Card** (Canvas-rendered schematic metallography clearly marked *Schematic per ASM Vol. 9 & 15*): HCC fine equiaxed chill + dense columnar grains vs Static Sand Casting coarse dendrites + shrinkage porosity, linked to hoop pressure integrity.
3. **Space 03 — Live Engineering Solver & Equations:**
   - Editable inputs for Geometry (`Do_fin`, `t_fin`, `L`, `a_OD`, `a_ID`), Process (`RPM` or `GF_OD`, `T_pour`, `T_mold`, `d_spout`, `h_head`), and Furnace (`eta_furnace`), with instant validation and live recalculation across all 3D views and charts.
   - 4 Process Suitability Gates (`No Raining GF_ID >= 60`, `No Hot Tearing GF_OD <= 100`, `Fill Before Freeze t_pour < Ts`, `Aspect Ratio L/D <= 12`).
   - Clean presentation of the **4 Core Equations** only, with live numerical substitution.
4. **Space 04 — Copper & Alloy Directory + Process Comparison:**
   - Searchable/filterable table comparing `UNS C12200` (Selected), `UNS C11000` (ETP — why rejected: hydrogen embrittlement during brazing), `C83600`, `C93200`, `C95400`, `A356.0`, `AISI 304`, `AISI 1020`, with live casting mass/RPM/energy recalculation and one-click "Apply Alloy to Factory".
   - **Academic Comparison Modal/Section:** **HCC vs. Horizontal Continuous Casting + Cold Drawing vs. Sand Casting** for solar water heater copper tubes.
5. **Space 05 — Verdict, Sensitivity ("What-If?") & Printable PDF Report:**
   - Overall Engineering Verdict banner (`PROCESS SUITABLE` / `DEFECT RISK DETECTED`), Time & G-Factor visual comparison bars, Sensitivity table ("What changes fix a failure?"), complete **Assumptions & Authoritative References** register, and **Save to PDF (A4)** print stylesheet.
6. **Global "Why This Number?" Inspector + Secret Arabic Defense Mode (`وضع الشرح والمناقشة`):**
   - **Normal Mode:** Clicking any clickable metric/badge opens a sleek English popover with Standard Range, Core Formula, and Official Reference.
   - **Secret Defense Mode (`Shift + D` or triple-click brand emblem, `Esc` to exit):** Highlights inspectable elements subtly; clicking ANY element opens the right-hand **Arabic Defense Charter (`ميثاق المناقشة`)** containing:
     - Term translation (English -> Arabic, e.g., `Superheat` = التحميص الفائق، `Dross` = الشوائب والخبث، `Chvorinov Modulus` = معامل الشكل الهندسي)
     - What it is & why we added it
     - Exact equation + live substituted values
     - Dependencies & What-If impact if changed in front of the professor
     - Official Reference (ASTM / ASM / Groover / CDA)
     - Plus a **Quick-Fire Professor Q&A** tab with 10 high-probability ME315 defense questions and model answers.

## 4. Acceptance Criteria
- [ ] Zero arbitrary/unreferenced numbers; all baseline physics values verified by automated unit tests (`vitest`).
- [ ] Real WebGL 3D scenes in Space 01 and Space 02 render cleanly without console errors, supporting orbit/zoom, FLIR thermal mode, retracting launder, boring bar machining, and all 3 live defect animations (`Raining`, `Hot Tearing`, `Cold Shut`).
- [ ] All 5 spaces, Alloy Directory, HCC vs Continuous Casting comparison, Factory Economics/OEE, and Microstructure Preview work seamlessly and react live to parameter edits.
- [ ] Normal-mode "Why This Number?" cards and Secret Arabic Defense Mode (`Shift+D` / triple-click logo) with inline term translations and Q&A work across all spaces.
- [ ] Production build succeeds cleanly (`npm run build`) and outputs a standalone offline single-file HTML bundle (`dist/index.html`) verified in a real browser with screenshots.
