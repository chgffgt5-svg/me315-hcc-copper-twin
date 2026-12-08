# DESIGN.md — Atelier Cu-122 · ME315 Horizontal Centrifugal Casting Digital Twin

> **Design North Star:** *Swiss Precision Foundry Instrument* — combining Dieter Rams' disciplined restraint, Apple Pro Studio material surfaces, and authentic UNS C12200 copper metallurgy. Calm, authoritative, zero visual clutter, and effortless on both desktop projectors and mobile screens.

---

## 1. Visual Identity & Color System

### Philosophy (Anti-Slop & Strict Semantic Discipline)
- **Zero generic blue-slate SaaS grids.** Instead of cold `#151c26` boxes with bright cyan/orange/green borders fighting for attention, the interface rests on **Warm Obsidian Charcoal** surfaces differentiated purely by subtle tonal luminance and whisper-thin translucent hairlines (`rgba(255, 255, 255, 0.075)`).
- **One Signature Material Accent:** Burnished **UNS C12200 Copper** (`#d97742` / `#e88d5a`) — reserved exclusively for active navigation, primary CTA, slider thumb/track, and live highlight cues.
- **Monochrome Restraint for Everything Else:** Neutral alabaster & zinc grays carry 90% of labels, tables, and numerical figures so the eye flows directly to the **Hero 3D Copper Line** and key engineering telemetry.
- **Disciplined Status Semantics:** Cards NEVER wear decorative colored borders. Status color appears ONLY via subtle dot badges or when a real physical casting alarm triggers:
  - **Nominal / Pass:** Muted emerald `#34d399` (subtle indicator dot & pill)
  - **Margin Caution:** Warm amber `#f59e0b` (warning state only)
  - **Active Physical Defect Alarm:** Unmistakable crimson `#f43f5e` (triggered ONLY on Raining `< 60 G`, Hot Tearing `> 100 G`, or Cold Shut `t_pour >= T_s`)

### Theme Palettes
| Token | Atelier Obsidian (`dark`, Default) | Gallery Ivory (`light`) | Prussian Blueprint (`blue`) |
|---|---|---|---|
| `--bg` (Canvas) | `#09090b` | `#f5f4f0` | `#061426` |
| `--surface-1` (Primary Panel) | `#111114` | `#ffffff` | `#0a1e38` |
| `--surface-2` (Subtle Recessed) | `#17171b` | `#efede8` | `#0f2848` |
| `--glass` (Floating 3D HUD) | `rgba(14, 14, 18, 0.72)` | `rgba(16, 16, 20, 0.78)` | `rgba(6, 20, 38, 0.78)` |
| `--border` (Hairline) | `rgba(255, 255, 255, 0.08)` | `rgba(20, 20, 22, 0.09)` | `rgba(148, 197, 255, 0.14)` |
| `--border-strong` (Hover) | `rgba(255, 255, 255, 0.17)` | `rgba(20, 20, 22, 0.20)` | `rgba(148, 197, 255, 0.30)` |
| `--ink` (Primary Text) | `#f4f4f6` | `#141416` | `#eef6ff` |
| `--ink-secondary` | `#a1a1aa` | `#52525b` | `#9fc2e6` |
| `--ink-muted` | `#71717a` | `#71717a` | `#6c96c2` |
| `--copper` (Brand Accent) | `#d97742` | `#b85420` | `#f59e56` |
| `--copper-hover` | `#e88d5a` | `#9e4417` | `#ffb677` |
| `--good` / `--warn` / `--bad` | `#34d399` / `#f59e0b` / `#f43f5e` | `#15803d` / `#b45309` / `#be123c` | `#4ade80` / `#fbbf24` / `#fb7185` |

---

## 2. Typography & Numerical Precision
- **Sans UI Stack:** `"Inter", -apple-system, BlinkMacSystemFont, "SF Pro Display", "Segoe UI", system-ui, sans-serif` (100% offline system fallback).
- **Arabic Defense Mode Stack:** `"Tajawal", "Cairo", "SF Arabic", "Segoe UI", Tahoma, sans-serif` (RTL).
- **Engineering Numerals & Equations:** `"JetBrains Mono", "SF Mono", ui-monospace, Menlo, Consolas, monospace` with `font-variant-numeric: tabular-nums` enforced on EVERY metric, timer, slider readout, and table column so digits never jitter during live RPM sweeps.
- **Type Scale & Hierarchy:**
  - App Title (`h1`): `1.0rem`, weight `600`, tracking `-0.02em`
  - Space Headline (`h2`): `1.45rem`, weight `650`, tracking `-0.025em`
  - Section Eyebrow: `0.69rem`, uppercase, tracking `0.09em`, `--ink-muted`
  - Hero KPI Figure: `1.55rem`, weight `650`, `tabular-nums`, tracking `-0.03em`
  - Secondary Body / Table: `0.86rem`, line-height `1.55`

---

## 3. Spatial Architecture & Anti-Clutter Rules (`@unslop`)
1. **Hero-First 3D Canvas (Space 01):**
   - Full-width seamless obsidian stage (`max-width: 1480px`, desktop height `min(62vh, 560px)`, mobile `300px`, rounded `16px` frame with hairline rim).
   - **Floating Frosted Glass HUD Controls (`backdrop-filter: blur(16px)`):**
     - *Top-left:* Minimal live telemetry pill (`S3 · RETRACTING POUR · 1116 RPM · 75.0 G`).
     - *Top-right:* Compact view controls (`FLIR`, `Cutaway`, camera selector) + crimson alarm pill ONLY when a physical defect is active.
     - *Bottom dock:* Sleek translucent transport bar (`Play/Pause`, `Restart`, speed, and streamlined 6-stage stepper) floating cleanly over the lower edge of the stage — ZERO stacked button bars below the viewport!
2. **Architectural Strip Metrics (No Box-in-Box Nesting):**
   - Replace grids of nested rounded boxes with **Architectural Telemetry Strips**: a single clean surface divided internally by hairline vertical/horizontal rules (`1px solid var(--border)`), giving generous padding (`1.15rem 1.35rem`) and crisp whitespace.
   - Maximum nesting depth: **1 level** (canvas -> panel surface -> clean typographic content). Never put bordered cards inside bordered cards inside bordered cards.
3. **Breathing Room & Rhythm:**
   - Outer page horizontal padding: `clamp(1rem, 2.5vw, 2rem)`.
   - Vertical rhythm between major bands: `1.35rem`.
   - Border radius discipline: `16px` hero viewport, `12px` primary surfaces, `8px` controls/inputs, `999px` status pills & segmented controls.

---

## 4. Responsive & Touch Guidelines (`@web-design-guidelines`)
- **Desktop (`>= 1080px`):** Full-width Hero 3D Canvas above a balanced 2-column Control/Charts deck + 4-column Architectural Economics Strip.
- **Tablet & Mobile (`<= 900px` / `390px` phone):**
  - Compact single-row brand header with tidy icon actions (no awkward wrapping overflow).
  - Horizontal swipeable pill navigation (`overflow-x: auto; -webkit-overflow-scrolling: touch`) with zero horizontal page scroll.
  - Floating HUD collapses gracefully to uncluttered top badge + responsive playback dock below the 3D canvas on very small screens (`<= 640px`) so the 3D machine stays completely unobstructed on phones!
  - All interactive controls meet `>= 40px` comfortable tap height; tables scroll smoothly inside `.table-scroll`.
- **Accessibility:** WCAG AA+ contrast across all 3 themes, crisp `:focus-visible` copper ring, full keyboard navigation (`Shift + D` secret defense toggle, `Esc` dismiss), and clean A4 print media stylesheet.
