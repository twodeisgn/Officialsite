---
name: t2-design
description: Apply the T2 Design Standard (universal UI craft rules R1-P4 and mandatory 3-viewport browser verification V1-V4) when creating, editing, restyling, or reviewing web UI, dashboards, marketing sites, components, or stylesheets. Do NOT activate for backend-only, database, CLI-only, or pure logic tasks.
---

# T2 Design Standard Skill

Use this skill whenever you create, modify, polish, or review frontend UI (HTML, CSS, SCSS, React, Vue, Svelte, Astro, web apps, dashboards, marketing pages, or browser extensions). Skip it for non-UI tasks so it never adds noise to backend work.

## 1. Source of Truth

Load the canonical specification before making visual decisions:
- Local pinned copy (preferred when present): `.t2-design/design.md` or `spec/design.md`
- Canonical remote URL: `https://t2.design/design.md` (pinned v1: `https://t2.design/v1/design.md`)

Preserve the target project's own brand tokens (palette, typeface, product domain, or `DESIGN.md`) while enforcing every geometry (`R1`–`R4`), spacing (`S1`–`S4`), layout (`L1`–`L4`), typography (`T1`–`T4`), color/ornament (`C1`–`C5`), authenticity (`P1`–`P4`), and browser verification (`V1`–`V4`) rule in the T2 Design Standard.

## 2. Required Workflow

1. **Design & Build Against `R1`–`P4`**:
   - Use a clear radius ladder (`R1`), concentric nested radii `R_inner = max(0, R_outer - padding)` (`R2`), and never apply `9999px` pills universally (`R3`).
   - Stick to the `4px` spacing scale (`4, 8, 12, 16, 24, 32, 48`) (`S1`), keep intra-group tighter than inter-group (`S2`), and maintain `>= 16px` / `20–24px` container padding (`S3`).
   - Vary layout primitives instead of uniform card walls (`L4`), keep `<= 2` font families (`P4`), restrain font weights (`T2`), enforce `tabular-nums` on numbers (`T4`), and pair status colors with labels or icons (`C5`).
   - Reject default purple-blue gradients, neon glows, rainbow icon tiles, double-bordered nested cages, and placeholder copy (`C1`–`C4`, `P1`–`P3`).

2. **Run Static Audit (when CLI is available)**:
   ```bash
   npx t2-design audit src
   ```
   Fix reported rule violations (`R3`, `S1`, `T4`, `C1`, `C4`, `P3`, `P4`) before visual inspection.

3. **Enforce Mandatory Browser Visual Verification (`V1`–`V4`)**:
   - **Hard Gate**: Typechecks, builds, and unit tests NEVER prove visual quality.
   - Start or open the running app in a real browser and capture screenshots across all three viewport classes (both Light and Dark mode if supported):
     - Desktop: `1440×900` (or `1280×800`)
     - Tablet: `834×1194` (or `768×1024`)
     - Mobile: `390×844` (`0px` horizontal overflow: `scrollWidth <= innerWidth`)
   - You may use `npx t2-design snap <url> --dark` or your built-in browser tool to capture screenshots and DOM telemetry.
   - Inspect every rendered screenshot against the 9-point `V2` rubric.
   - Separately exercise interactive controls (`V3`: navigation, tabs, forms/IME, modals/Escape, `0` console errors, `0` failed requests).
   - If any defect is spotted, fix the root cause, re-capture fresh screenshots, and re-verify (`V4`).

## 3. Delivery Summary Contract

Before finishing a UI task, explicitly report:
1. **Viewports verified** (`Desktop`, `Tablet`, `Mobile`, plus Light/Dark) and the visual evidence inspected.
2. **Rule violations caught and fixed** during screenshot review, citing exact rule IDs (e.g., `R2`, `S3`, `T4`, `C5`).
3. **Unverified constraints** (if any viewport or mode could not be captured — never claim verification that did not happen).
