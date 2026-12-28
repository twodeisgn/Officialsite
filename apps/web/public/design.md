---
name: t2-design-standard
version: 1.0.0
url: https://t2.design/design.md
scope: universal-ui-craft
applies_to: web, dashboards, marketing-sites, web-apps, browser-extensions
---

# T2 Design Standard — Universal UI Craft & Verification Spec

Project-agnostic visual craft and QA contract for coding agents. Pair this standard with the target project's own brand tokens (palette, typeface, product domain). If a project defines explicit brand tokens, follow them while keeping every geometry, spacing, contrast, authenticity, and verification rule below intact.

---

## 1. Radius & Shape (`R1`–`R4`)

- **`R1` Scale radius by component size**: Use a clear radius ladder instead of one flat value across all UI elements (e.g., micro tag/chip `4–6px`, input/button `8–10px`, card/panel `12–16px`, modal/sheet `16–24px`).
- **`R2` Concentric nested radii**: Compute inner radii from outer radius and padding: `R_inner = max(0, R_outer - padding)`. Never put a sharp or mismatched inner box inside a rounded container.
- **`R3` No universal pill shape**: Do not make every button, filter, or tag `border-radius: 9999px`. Reserve full pills for avatars, compact live status indicators, or deliberate segmented toggles.
- **`R4` Same-class consistency**: Identical component classes (all primary/secondary buttons, all inputs, all sibling cards) must share the exact same radius token across the app.

## 2. Spacing & Whitespace (`S1`–`S4`)

- **`S1` Strict spacing scale**: Prefer `4, 8, 12, 16, 24, 32, 48` px (`0.25rem` increments). Avoid arbitrary off-scale gaps (such as `13px`, `18px`, `22px`) unless optically required for icon/border compensation.
- **`S2` Proximity law**: Intra-group spacing must be visibly tighter than inter-group spacing (`gap_intra < gap_inter`, e.g., `4–8px` label-to-value, `12–16px` sibling items, `24–32px` distinct sections).
- **`S3` Breathing room inside containers**: Text and interactive controls must never hug card or panel edges. Maintain comfortable inner padding (`>= 16px` compact cards, `>= 20–24px` standard cards).
- **`S4` Purposeful whitespace**: Eliminate hollow vertical voids and half-empty boxes created only to "look minimal." Every open space must serve hierarchy, grouping, or scannability.

## 3. Alignment & Layout (`L1`–`L4`)

- **`L1` Strict optical & grid alignment**: Align headings, body text, icons, metadata, and buttons cleanly to shared axes and baselines. No ragged left edges or floating misaligned actions.
- **`L2` Uniform iconography**: Use a single icon set with consistent stroke weight (e.g., `1.5px` or `1.75px`), standardized size tiers (`16px` inline, `20px` navigation/actions), and uniform icon-to-text spacing (`6–8px`).
- **`L3` Indented menu hierarchy**: Express nested navigation or sub-menus through consistent left indentation (`+12–16px` per level, with optional subtle vertical guide lines) rather than oversize headings or noisy dividers.
- **`L4` Break uniform card walls**: Do not force every section into equal-sized grid cards. Vary visual weight and layout primitives (lists, tables, split views, focal hero panels + secondary trays) according to content importance.

## 4. Typography & Hierarchy (`T1`–`T4`)

- **`T1` One clear focal point per region**: Every viewport and section must establish an unmistakable reading order (Primary → Secondary → Tertiary). If everything shouts, nothing stands out.
- **`T2` Restrained font weights**: Avoid bolding everything simultaneously. Reserve `600`/`700` for focal headings, key figures, and active items; keep body copy, table cells, and secondary labels at `400`/`500`.
- **`T3` Legible secondary text**: De-emphasize helper/meta text through size and subtle contrast, but keep it clearly readable (WCAG AA: `>= 4.5:1` normal text, `>= 3:1` large text) in both light and dark modes.
- **`T4` Emphasize & align core numbers**: Give primary metrics unmistakable typographic hierarchy, always apply `font-variant-numeric: tabular-nums`, keep unit spacing intact (`white-space: pre` in tokenized counters), and align numeric columns consistently (right-aligned in tables/financial rows).

## 5. Color & Ornament (`C1`–`C5`)

- **`C1` No default AI-slop gradients or glow**: Never default to purple-blue gradients, neon outer glows, pulsing aura backdrops, or gratuitous glassmorphism unless explicitly demanded by the brand.
- **`C2` No rainbow badge wallpaper**: Do not wrap every icon in a colored circle or bright square tile. Render icons bare by default; use restrained, low-saturation icon surfaces only where semantic grouping genuinely aids scanning.
- **`C3` Avoid nested cages & double borders**: Minimize card-inside-card nesting and redundant borders. Separate layers via whitespace, `1px` hairlines, or subtle surface-tone shifts (tinted outer tray + elevated inner surface).
- **`C4` Soft, natural elevation**: Keep shadows light, diffused, and low-opacity (preferring crisp `1px` hairlines over heavy mud shadows, especially in dark mode).
- **`C5` Never convey state by color alone**: Always pair status color with a clear text label, distinct icon, shape, or pattern so states remain unambiguous for color-blind users and quick scanning.

## 6. Product Identity & Authenticity (`P1`–`P4`)

- **`P1` Reject generic homepage templates**: Avoid cookie-cutter AI landing pages (centered gradient headline + 2 pill CTAs + 3 identical feature cards + placeholder logo strip). Structure pages around the real product workflow and concrete proof.
- **`P2` Domain-driven visual tone**: Choose density, palette restraint, and surface character from the product's actual purpose (e.g., high-signal density for developer/ops tools, calm clarity for finance, editorial rhythm for publishing).
- **`P3` Authentic content only**: Use real product copy, realistic states, and honest functionality. Never invent fake metrics, unbuilt features, phantom charts, or Lorem Ipsum.
- **`P4` End-to-end consistency**: Keep brand voice, typography (`<= 2` font families), spacing, radius tokens, and interactive behaviors consistent across every page, modal, empty state, and error state.

---

## 7. Mandatory Browser Visual Verification (`V1`–`V4`)

> **Hard Gate**: Code inspection, typechecks, and unit tests NEVER prove visual quality. Do NOT report a UI task complete until real rendered screenshots have been inspected.

- **`V1` Multi-viewport real browser capture**: Open the running app in a real browser and capture actual rendered screenshots across **all three viewport classes** (in both Light and Dark mode if supported):
  1. **Desktop**: `1440×900` (or `1280×800`)
  2. **Tablet**: `834×1194` (or `768×1024`)
  3. **Mobile**: `390×844` (must have `0px` horizontal overflow: `scrollWidth <= innerWidth`)
- **`V2` 9-point visual inspection rubric**: Inspect every screenshot item-by-item for:
  1. Radius & concentricity (`R1`–`R4`)
  2. Spacing scale, padding & proximity (`S1`–`S4`)
  3. Grid, baseline & icon alignment (`L1`–`L4`)
  4. Visual hierarchy, weight restraint & tabular numbers (`T1`–`T4`)
  5. Ornament restraint — no glow, heavy shadows, or nested cages (`C1`–`C4`)
  6. Information density & rhythm (`S4`, `L4`)
  7. Color contrast & non-color-only state cues (`T3`, `C5`)
  8. Multi-viewport fit — zero clipping, wrapping artifacts, or hover-only dimmed controls on touch/narrow screens
  9. Product identity, real content & cross-view consistency (`P1`–`P4`)
- **`V3` Interactive sanity check**: Verify core interactions separately from screenshots (navigation, tabs, forms/IME, modals/Escape, console `0` errors, failed requests `0`).
- **`V4` Fix → Re-capture → Re-verify loop**: When any visual defect is spotted, fix the root cause, capture fresh screenshots of the affected viewports, and re-verify before declaring completion.

## Delivery Summary Contract

When finishing a UI task governed by this spec, report:
1. Viewports verified (`Desktop`, `Tablet`, `Mobile`) and visual evidence captured.
2. Specific rule violations caught and fixed during screenshot review (citing rule IDs such as `R2`, `S3`, `T4`).
3. Any intentionally unverified viewport or environment constraint (never claim verification that did not happen).
