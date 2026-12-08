# Feature Specification: 004 — UI Declutter, Secret Dot Control & 3D Realism Upgrade

## 1. Scope & Phased Execution Gate
- **Out of Scope:** Do NOT add Ultrasonic NDT Scanner or Sand vs. HCC Savings (explicitly excluded by user). Do NOT add audio. Keep Atelier Cu-122 color palette, physics engine (`physics.ts`, `alloys.ts`), and `9/9` unit tests intact.
- **Phase A (UI/UX, Navigation, Secret Dot & Controls — Execute Immediately):**
  1. **Side Navigation Drawer (`☰`):** Move the 5 engineering spaces (`01..05`) from the horizontal strip into a clean slide-out sidebar opened via a `☰` button in the header.
  2. **Discreet Secret Dot (`.`) after `PDF`:** Triple-clicking `.` activates Secret Arabic Defense Mode and opens a compact control menu (`ON/OFF` + `Single Click` vs `Double Click`, defaulting to **`Double Click`** so normal dashboard clicks never conflict). Subsequent clicks on `.` toggle the mini menu for quick `ON/OFF` or mode switch.
  3. **Decluttered Unified `Controls` Panel + `Freeze` Button:** Consolidate view toggles (`Split-Screen`, `FLIR`, `Cutaway`, `Camera Presets`, `Zoom +/-`, and defect quick-triggers) into a clean `Controls` panel, and add a dedicated **`Freeze`** button beside `Play` to halt all machine motion/particles while preserving free 3D orbit & zoom.
- **Phase B (3D Models, Studio Lighting, Mold Transparency, Cameras, Slow-Mo Defects & Realistic Hydrostatic Test — PAUSE FOR USER APPROVAL BEFORE EDITING 3D FILES):**
  1. Fix white overexposure with calibrated overhead Foundry `SpotLight`, dark studio environment (`envMapIntensity: 0.6`, `exposure: 1.05`), and procedural brushed-metal PBR textures.
  2. Stage 3 Pour transparent spinning mold (`opacity: 0.24`) + front-side camera revealing internal pour + smooth solid restoration & cinematic transitions.
  3. Free Zoom In/Out at all times + Auto Demo Tour locked until its own button is clicked again.
  4. Realistic Split-Screen defect zoom-in + progressive Slow Motion (`1.0× -> 0.15× -> Freeze`) + 3D droplet streaks & glowing cracks.
  5. Realistic Hydrostatic Test (`Run Test` sequence: clamp close -> water fill -> gradual pressure ramp -> Gauge 3D zoom -> progressive droplet-to-jet leak on 40 G tube with gauge drop).
