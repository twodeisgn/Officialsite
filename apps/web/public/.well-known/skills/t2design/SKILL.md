---
name: t2design
description: Apply the T2 Design Standard (33 universal UI craft, micro-motion, copy-restraint, and UX rules R1-X4 plus 4 mandatory 3-viewport browser verification gates V1-V4) when creating, editing, restyling, or reviewing web UI, dashboards, marketing sites, components, or stylesheets. Do NOT activate for backend-only, database/SQL, CLI-only, or pure logic tasks.
---

# T2 Design Standard Skill

Use this skill whenever you create, modify, polish, or review frontend UI (HTML, CSS, SCSS, React, Vue, Svelte, Astro, web apps, dashboards, marketing pages, or browser extensions). Skip it for backend-only, database/SQL, CLI-only, or pure logic tasks so it never adds noise to non-UI work.

## 1. Source of Truth

Load the canonical specification before making visual or UX decisions:
1. **Bundled reference (preferred, works offline)**: [references/design.md](./references/design.md)
2. **Project pinned snapshot (if present)**: `.t2design/design.md` or `spec/design.md`
3. **Canonical remote fallback**: `https://t2.design/design.md` (pinned immutable v1: `https://t2.design/v1/design.md`)

Preserve the target project's own brand tokens (palette, typeface, product domain, or `DESIGN.md`) while enforcing every geometry (`R1`–`R4`), spacing (`S1`–`S4`), layout (`L1`–`L4`), typography (`T1`–`T4`), color/ornament (`C1`–`C5`), authenticity & copy restraint (`P1`–`P5`), micro-motion (`M1`–`M3`), UX/interaction (`X1`–`X4`), and browser verification (`V1`–`V4`) rule in the T2 Design Standard.

## 2. Required Workflow

1. **Design & Build Against `R1`–`X4`** (full rulebook in [references/design.md](./references/design.md)):
   - Use a clear radius ladder (`R1`), concentric nested radii `R_inner = max(0, R_outer - padding)` (`R2`), and never apply `9999px` pills universally (`R3`).
   - Stick to the `4px` spacing scale (`4, 8, 12, 16, 24, 32, 48`) (`S1`), keep intra-group tighter than inter-group (`S2`), and maintain `>= 16px` / `20–24px` container padding (`S3`).
   - Vary layout primitives instead of uniform card walls (`L4`), tune reading measure & line-height (`T1`), keep `<= 2` font families (`P4`), restrain font weights (`T2`), enforce `tabular-nums` on numbers (`T4`), and pair status colors with labels or icons (`C5`).
   - Reject default purple-blue gradients, neon glows, rainbow icon tiles, double-bordered nested cages, placeholder copy, and redundant decorative filler text/helper lines/FAQs (`C1`–`C4`, `P1`–`P5`).
   - Craft crisp, restrained micro-interactions (`120–240ms` ease-out, `M1`), animate GPU-composited properties only without `transition: all` (`M2`), and always include `@media (prefers-reduced-motion: reduce)` (`M3`).
   - Implement complete interactive states (`hover`/`active`/`:focus-visible`/`disabled`, `X1`), resilient loading/empty/error recovery states (`X2`), ergonomic touch targets without hover-only critical controls (`X3`), and immediate feedback + clear inline form validation (`X4`).

2. **Run Static Craft Audit (bundled, zero-dependency, works offline)**:
   Run the bundled [scripts/audit.mjs](./scripts/audit.mjs) script from this skill directory against your UI source paths (or `npx t2design audit src` when the CLI is available):
   ```bash
   node <skill-dir>/scripts/audit.mjs src
   # Optional flags: --format json, --strict
   # Or via CLI:
   npx t2design audit src
   ```
   Fix reported rule violations (`R3`, `S1`, `T4`, `C1`, `C4`, `P3`, `P4`, `M1`, `M2`, `M3`, `X1`) before visual inspection. Use `/* t2-ignore-next-line <RULE_ID> */` or `/* t2-ignore-file */` only for deliberate, documented exceptions (such as intentional before-state specimens).

3. **Enforce Mandatory 3-Viewport Browser Visual Verification (`V1`–`V4`)**:
   - **Hard Gate**: Code review, typechecks, builds, and unit tests NEVER prove visual quality.
   - Start or open the running app in a real browser and capture screenshots across all three viewport classes (both Light and Dark mode when supported):
     - **Desktop**: `1440×900` (or `1280×800`)
     - **Tablet**: `834×1194` (or `768×1024`)
     - **Mobile**: `390×844` (`0px` horizontal overflow: `scrollWidth <= innerWidth`)
   - Use `npx t2design snap <url> --dark` or your built-in browser tool to capture screenshots and DOM telemetry.
   - Inspect every rendered screenshot against the 10-point `V2` rubric in [references/design.md](./references/design.md).
   - Exercise interactive controls separately (`V3`: navigation, tabs, hover/press/focus states, loading/empty transitions, forms/IME, modals/Escape, `0` console errors, `0` failed requests).
   - If any visual or UX defect is spotted, fix the root cause, capture fresh screenshots, and re-verify (`V4`).

## 3. Delivery Summary Contract

Before finishing a UI task, explicitly report:
1. **Viewports verified** (`Desktop`, `Tablet`, `Mobile`, plus Light/Dark) and the visual evidence inspected.
2. **Rule violations caught and fixed** during static audit, interaction check, and screenshot review, citing exact rule IDs (e.g., `R2`, `S3`, `T4`, `M2`, `X2`).
3. **Unverified constraints** (if any viewport or mode could not be captured — never claim verification that did not happen).
