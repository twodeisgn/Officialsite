export type RuleCategoryId =
  | 'all'
  | 'radius'
  | 'spacing'
  | 'layout'
  | 'typography'
  | 'color'
  | 'identity'
  | 'motion'
  | 'ux'
  | 'verification';

export type EnforcementKind = 'static-cli' | 'browser-gate' | 'visual-review';

export interface RuleEntry {
  readonly id: string;
  readonly category: Exclude<RuleCategoryId, 'all'>;
  readonly title: string;
  readonly summary: string;
  readonly enforcement: EnforcementKind;
}

export interface CategoryMeta {
  readonly id: RuleCategoryId;
  readonly label: string;
  readonly range: string;
}

export const RULE_CATEGORIES: readonly CategoryMeta[] = [
  { id: 'all', label: 'All', range: '37' },
  { id: 'radius', label: 'Radius', range: 'R1–R4' },
  { id: 'spacing', label: 'Spacing', range: 'S1–S4' },
  { id: 'layout', label: 'Layout', range: 'L1–L4' },
  { id: 'typography', label: 'Typography', range: 'T1–T4' },
  { id: 'color', label: 'Color', range: 'C1–C5' },
  { id: 'identity', label: 'Identity', range: 'P1–P5' },
  { id: 'motion', label: 'Motion', range: 'M1–M3' },
  { id: 'ux', label: 'UX', range: 'X1–X4' },
  { id: 'verification', label: 'Verification', range: 'V1–V4' },
] as const;

export const RULES: readonly RuleEntry[] = [
  // 1. Radius & Shape (R1-R4)
  {
    id: 'R1',
    category: 'radius',
    title: 'Scale radius by component size',
    summary:
      'Use a clear radius ladder instead of one flat value across all UI elements (micro tag 4–6px, input/button 8–10px, card/panel 12–16px, modal/sheet 16–24px).',
    enforcement: 'visual-review',
  },
  {
    id: 'R2',
    category: 'radius',
    title: 'Concentric nested radii',
    summary:
      'Compute inner radii from outer radius and padding: R_inner = max(0, R_outer - padding). Never place a sharp or mismatched inner box inside a rounded container.',
    enforcement: 'visual-review',
  },
  {
    id: 'R3',
    category: 'radius',
    title: 'No universal pill shape',
    summary:
      'Do not make every button, filter, or tag border-radius: 9999px. Reserve full pills for avatars, compact live status indicators, or deliberate segmented toggles.',
    enforcement: 'static-cli',
  },
  {
    id: 'R4',
    category: 'radius',
    title: 'Same-class consistency',
    summary:
      'Identical component classes (all primary/secondary buttons, all inputs, all sibling cards) must share the exact same radius token across the app.',
    enforcement: 'visual-review',
  },

  // 2. Spacing & Whitespace (S1-S4)
  {
    id: 'S1',
    category: 'spacing',
    title: 'Strict spacing scale',
    summary:
      'Prefer 4, 8, 12, 16, 24, 32, 48 px (0.25rem increments). Avoid arbitrary off-scale gaps (such as 13px, 18px, 22px) unless optically required for icon/border compensation.',
    enforcement: 'static-cli',
  },
  {
    id: 'S2',
    category: 'spacing',
    title: 'Proximity law',
    summary:
      'Intra-group spacing must be visibly tighter than inter-group spacing (gap_intra < gap_inter: 4–8px label-to-value, 12–16px sibling items, 24–32px distinct sections).',
    enforcement: 'visual-review',
  },
  {
    id: 'S3',
    category: 'spacing',
    title: 'Breathing room inside containers',
    summary:
      'Text and interactive controls must never hug card or panel edges. Maintain comfortable inner padding (>= 16px compact cards, >= 20–24px standard cards).',
    enforcement: 'visual-review',
  },
  {
    id: 'S4',
    category: 'spacing',
    title: 'Purposeful whitespace',
    summary:
      'Eliminate hollow vertical voids and half-empty boxes created only to look minimal. Every open space must serve hierarchy, grouping, or scannability.',
    enforcement: 'visual-review',
  },

  // 3. Alignment & Layout (L1-L4)
  {
    id: 'L1',
    category: 'layout',
    title: 'Strict optical & grid alignment',
    summary:
      'Align headings, body text, icons, metadata, and buttons cleanly to shared axes and baselines. No ragged left edges or floating misaligned actions.',
    enforcement: 'visual-review',
  },
  {
    id: 'L2',
    category: 'layout',
    title: 'Uniform iconography',
    summary:
      'Use a single icon set with consistent stroke weight (1.5px or 1.75px), standardized size tiers (16px inline, 20px navigation/actions), and uniform icon-to-text spacing (6–8px).',
    enforcement: 'visual-review',
  },
  {
    id: 'L3',
    category: 'layout',
    title: 'Indented menu hierarchy',
    summary:
      'Express nested navigation or sub-menus through consistent left indentation (+12–16px per level, optional subtle vertical guide lines) rather than oversize headings or noisy dividers.',
    enforcement: 'visual-review',
  },
  {
    id: 'L4',
    category: 'layout',
    title: 'Break uniform card walls',
    summary:
      'Do not force every section into equal-sized grid cards. Vary visual weight and layout primitives (lists, tables, split views, focal hero panels + secondary trays).',
    enforcement: 'visual-review',
  },

  // 4. Typography & Hierarchy (T1-T4)
  {
    id: 'T1',
    category: 'typography',
    title: 'One clear focal point per region',
    summary:
      'Establish an unmistakable reading order (Primary → Secondary → Tertiary) with tuned measure (60–75ch body) and comfortable line-height (1.45–1.65 body, 1.05–1.25 display).',
    enforcement: 'visual-review',
  },
  {
    id: 'T2',
    category: 'typography',
    title: 'Restrained font weights',
    summary:
      'Avoid bolding everything simultaneously. Reserve 600/700 for focal headings, key figures, and active items; keep body copy, table cells, and secondary labels at 400/500.',
    enforcement: 'visual-review',
  },
  {
    id: 'T3',
    category: 'typography',
    title: 'Legible secondary text',
    summary:
      'De-emphasize helper/meta text through size and subtle contrast, while keeping WCAG AA legibility (>= 4.5:1 normal text, >= 3:1 large text) in both light and dark modes.',
    enforcement: 'browser-gate',
  },
  {
    id: 'T4',
    category: 'typography',
    title: 'Emphasize & align core numbers',
    summary:
      'Give primary metrics unmistakable typographic hierarchy, always apply font-variant-numeric: tabular-nums, preserve unit spacing, and right-align numeric columns.',
    enforcement: 'static-cli',
  },

  // 5. Color & Ornament (C1-C5)
  {
    id: 'C1',
    category: 'color',
    title: 'No default agent-slop gradients or glow',
    summary:
      'Never default to loud purple-blue gradients or neon glows. Restraint is not flat grey wireframes — build refined polish with tonal depth, crisp single-hue focal accents, and subtle optical top-edge highlights.',
    enforcement: 'static-cli',
  },
  {
    id: 'C2',
    category: 'color',
    title: 'No rainbow badge wallpaper',
    summary:
      'Do not wrap every icon in a colored circle or bright square tile. Render icons bare by default; use restrained, low-saturation icon surfaces only where semantic grouping aids scanning.',
    enforcement: 'visual-review',
  },
  {
    id: 'C3',
    category: 'color',
    title: 'Avoid nested cages & double borders',
    summary:
      'Minimize card-inside-card nesting and redundant borders. Separate layers via whitespace, 1px hairlines, or subtle surface-tone shifts (tinted outer tray + elevated inner surface).',
    enforcement: 'visual-review',
  },
  {
    id: 'C4',
    category: 'color',
    title: 'Soft, layered optical elevation',
    summary:
      'Combine crisp 1px hairlines with delicate optical top-edge rim highlights and diffused low-opacity depth — avoiding both heavy mud shadows and lifeless flat boxes.',
    enforcement: 'static-cli',
  },
  {
    id: 'C5',
    category: 'color',
    title: 'Never convey state by color alone',
    summary:
      'Always pair status color with a clear text label, distinct icon, shape, or pattern so states remain unambiguous for color-blind users and quick scanning.',
    enforcement: 'visual-review',
  },

  // 6. Product Identity & Authenticity (P1-P4)
  {
    id: 'P1',
    category: 'identity',
    title: 'Reject generic homepage templates',
    summary:
      'Avoid cookie-cutter agent landing pages (centered gradient headline + 2 pill CTAs + 3 identical feature cards + placeholder logo strip). Build around real workflow and proof.',
    enforcement: 'visual-review',
  },
  {
    id: 'P2',
    category: 'identity',
    title: 'Domain-driven visual tone',
    summary:
      'Choose density, palette restraint, and surface character from the product domain (high-signal density for dev/ops, calm clarity for finance, editorial rhythm for publishing).',
    enforcement: 'visual-review',
  },
  {
    id: 'P3',
    category: 'identity',
    title: 'Authentic content only',
    summary:
      'Use real product copy, realistic states, and honest functionality. Never invent fake metrics, unbuilt features, phantom charts, or Lorem Ipsum.',
    enforcement: 'static-cli',
  },
  {
    id: 'P4',
    category: 'identity',
    title: 'End-to-end consistency',
    summary:
      'Keep brand voice, typography (<= 2 font families), spacing, radius tokens, and interactive behaviors consistent across every page, modal, empty state, and error state.',
    enforcement: 'static-cli',
  },
  {
    id: 'P5',
    category: 'identity',
    title: 'Ruthless copy restraint',
    summary:
      'Cut redundant subtitles, decorative helper lines, self-evident explanations, and filler FAQ blocks. Let headings, controls, and visual hierarchy speak without unnecessary prose.',
    enforcement: 'visual-review',
  },

  // 7. Micro-Interactions & Motion (M1-M3)
  {
    id: 'M1',
    category: 'motion',
    title: 'Purposeful, restrained micro-motion',
    summary:
      'Use crisp, natural transitions (120–240ms ease-out for responses, ease-in for exits) for hover, press, tab/state switches, and disclosures. Never add gratuitous bounce or idle bobbing loops.',
    enforcement: 'static-cli',
  },
  {
    id: 'M2',
    category: 'motion',
    title: 'GPU-composited properties only',
    summary:
      'Animate compositor-friendly properties (transform, opacity, plus lightweight color/border shifts). Never use transition: all or animate layout properties (width, height, margin, padding).',
    enforcement: 'static-cli',
  },
  {
    id: 'M3',
    category: 'motion',
    title: 'Respect reduced motion',
    summary:
      'Every stylesheet using animations or transitions must include @media (prefers-reduced-motion: reduce) to neutralize non-essential motion while keeping state changes instant and clear.',
    enforcement: 'static-cli',
  },

  // 8. Interaction & UX Craft (X1-X4)
  {
    id: 'X1',
    category: 'ux',
    title: 'Complete interactive states',
    summary:
      'Provide distinct visual states across default, hover, active/pressed, :focus-visible, and disabled on every control — never strip focus rings or use non-semantic clickable divs.',
    enforcement: 'static-cli',
  },
  {
    id: 'X2',
    category: 'ux',
    title: 'Resilient async & edge states',
    summary:
      'Design explicit loading (skeletons or inline spinners without layout jump), empty (clear explanation + primary action), and error recovery states instead of blank boxes or duplicate submits.',
    enforcement: 'visual-review',
  },
  {
    id: 'X3',
    category: 'ux',
    title: 'Ergonomic touch & pointer targets',
    summary:
      'Keep interactive targets comfortable to hit (>= 44×44px effective target on touch or generous hit padding with >= 8px separation), and never hide essential actions behind hover-only opacity.',
    enforcement: 'visual-review',
  },
  {
    id: 'X4',
    category: 'ux',
    title: 'Clear feedback & safe forms',
    summary:
      'Acknowledge actions immediately (copied/saved badges, inline status updates), validate fields with clear inline copy beside the input, and protect destructive actions with confirmation or undo.',
    enforcement: 'visual-review',
  },

  // 9. Mandatory Browser Visual Verification (V1-V4)
  {
    id: 'V1',
    category: 'verification',
    title: 'Multi-viewport real browser capture',
    summary:
      'Capture actual rendered screenshots across Desktop (1440×900), Tablet (834×1194), and Mobile (390×844 with 0px horizontal overflow) in Light and Dark mode.',
    enforcement: 'browser-gate',
  },
  {
    id: 'V2',
    category: 'verification',
    title: '10-point visual & UX inspection rubric',
    summary:
      'Inspect every captured screenshot across radius, spacing, alignment, typography, ornament restraint, density, contrast/non-color states, viewport fit, UX/motion states, and authenticity.',
    enforcement: 'browser-gate',
  },
  {
    id: 'V3',
    category: 'verification',
    title: 'Interactive sanity check',
    summary:
      'Verify core interactions separately from screenshots: navigation, tabs, hover/press/focus states, loading/empty transitions, forms/IME, modals/Escape, reduced-motion, 0 console errors, 0 failed requests.',
    enforcement: 'browser-gate',
  },
  {
    id: 'V4',
    category: 'verification',
    title: 'Fix → Re-capture → Re-verify loop',
    summary:
      'When any visual or UX defect is spotted, fix the root cause, capture fresh screenshots of the affected viewports, and re-verify before declaring completion.',
    enforcement: 'browser-gate',
  },
] as const;
