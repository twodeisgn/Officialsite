#!/usr/bin/env node
/**
 * T2 Design Standard — Standalone Zero-Dependency Static Craft Auditor
 *
 * Checks UI source files against T2 static craft, motion, and UX rules:
 *   R3 (universal pill abuse), S1 (off-scale spacing), T4 (tabular-nums),
 *   C1 (agent-slop gradients), C4 (heavy mud shadows), P3 (placeholder copy),
 *   P4 (>2 Google Font families), M1 (sluggish/gratuitous bounce motion),
 *   M2 (transition: all & layout-thrashing transitions),
 *   M3 (missing prefers-reduced-motion media query),
 *   X1 (bare outline:none & clickable non-semantic div/span without keyboard attrs).
 *
 * Honors `t2-ignore-file` (within first 5 lines) and `t2-ignore-next-line [RULE_IDS]`.
 *
 * Usage:
 *   node scripts/audit.mjs [paths...] [--format text|json] [--json] [--strict]
 */

import { realpathSync } from 'node:fs';
import { readdir, readFile, stat } from 'node:fs/promises';
import { extname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const DEFAULT_IGNORE_DIRS = new Set([
  'node_modules',
  '.git',
  'dist',
  'build',
  '.next',
  '.nuxt',
  '.svelte-kit',
  '.wrangler',
  '.t2-snap',
  'coverage',
  '.turbo',
  '.cache',
]);

export const UI_EXTENSIONS = new Set([
  '.css',
  '.scss',
  '.sass',
  '.less',
  '.html',
  '.htm',
  '.jsx',
  '.tsx',
  '.vue',
  '.svelte',
  '.astro',
]);

const STYLE_EXTS = new Set(['.css', '.scss', '.sass', '.less']);
const MARKUP_EXTS = new Set(['.html', '.htm', '.jsx', '.tsx', '.vue', '.svelte', '.astro']);

const HELP_TEXT = `T2 Design Standard — Standalone Static Craft Auditor

Usage:
  node scripts/audit.mjs [paths...] [options]

Defaults:
  paths             src

Options:
  --format <fmt>    Output format: text | json (default: text)
  --json            Shorthand for --format json
  --strict          Treat warnings as failures (exit code 1)
  -h, --help        Show this help message
`;

function parseArgs(argv) {
  const positionals = [];
  const flags = {};

  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (token === '--') {
      positionals.push(...argv.slice(i + 1));
      break;
    }
    if (token.startsWith('--')) {
      const eq = token.indexOf('=');
      if (eq !== -1) {
        flags[token.slice(2, eq)] = token.slice(eq + 1);
      } else {
        const key = token.slice(2);
        const next = argv[i + 1];
        if (next !== undefined && !next.startsWith('-')) {
          flags[key] = next;
          i += 1;
        } else {
          flags[key] = true;
        }
      }
    } else if (token.startsWith('-') && token.length === 2) {
      flags[token.slice(1)] = true;
    } else {
      positionals.push(token);
    }
  }

  return { positionals, flags };
}

function padRight(str, width) {
  const s = String(str);
  return s.length >= width ? s : s + ' '.repeat(width - s.length);
}

// Optical micro-compensation values allowed by R1/L2 (0, 1, 2, 6, 10) plus all 4px multiples
function isAllowedSpacingPx(px) {
  if (px <= 2) return true;
  if (px === 6 || px === 10) return true;
  return px % 4 === 0;
}

function parseIgnoreRules(line) {
  const match = line.match(/t2-ignore-next-line(?:\s+([A-Z0-9,\s]+))?/i);
  if (!match) return null;
  if (!match[1] || !match[1].trim()) return new Set(['*']);
  return new Set(
    match[1]
      .split(/[,\s]+/)
      .map((s) => s.trim().toUpperCase())
      .filter(Boolean)
  );
}

function isSuppressed(ignored, ruleId) {
  if (!ignored) return false;
  return ignored.has('*') || ignored.has(ruleId);
}

const ALLOWED_PILL_CONTEXT_RE =
  /(avatar|dot|indicator|status-dot|eyebrow-dot|toggle|switch|thumb|knob|spinner|loader|radio|ring|circle-only|progress)/i;
const FORBIDDEN_PILL_CONTEXT_RE =
  /(button|\.btn|input|select|textarea|\.card|\.panel|\.tag|\.chip|\.filter|\.tab|\.badge|\.pill)/i;

const SLOP_GRADIENT_RE =
  /(linear-gradient|radial-gradient)\([^)]*(#(?:7c3aed|8b5cf6|6366f1|a855f7|9333ea|6d28d9|ec4899|d946ef|4f46e5)|purple|violet|indigo|fuchsia|rgba\(\s*(?:124|139|99|168|147|236)\s*,)/i;
const TW_SLOP_GRADIENT_RE =
  /\bfrom-(?:purple|violet|indigo|fuchsia)-\d{2,3}\b[\s\S]{0,80}\b(?:to|via)-(?:blue|cyan|pink|fuchsia|indigo|purple)-\d{2,3}\b/i;

const PLACEHOLDER_COPY_RE =
  /\b(lorem\s+ipsum|dolor\s+sit\s+amet|via\.placeholder\.com|placeholder\.com|TODO:\s*replace\s+copy)\b/i;

const NUMERIC_SELECTOR_RE =
  /\.(?:kpi|metric|stats?(?![a-z])|price|amount|counter|figure|balance|revenue|latency|total)(?:[-_][a-z0-9_-]*)?\b/i;

const SPACING_PROP_RE =
  /\b(?:padding|margin|gap|row-gap|column-gap)(?:-(?:top|right|bottom|left|inline|block))?\s*:\s*([^;{}]+)/i;

const LAYOUT_TRANSITION_RE =
  /\btransition(?:-property)?\s*:[^;{}]*\b(?:width|height|top|left|right|bottom|margin|padding)\b/i;

const ALLOWED_INFINITE_ANIM_RE = /(spinner|loader|loading|skeleton|shimmer|progress|pulse-dot)/i;

const NON_SEMANTIC_CLICK_RE = /<(?:div|span)\b[^>]*\b(?:onClick|onclick|@click)\s*=/;

export async function collectUiFiles(inputPaths, cwd = process.cwd()) {
  const results = [];
  const seen = new Set();

  async function walk(targetPath) {
    const abs = resolve(cwd, targetPath);
    if (seen.has(abs)) return;
    seen.add(abs);

    const info = await stat(abs);
    if (info.isFile()) {
      if (UI_EXTENSIONS.has(extname(abs).toLowerCase())) {
        results.push(abs);
      }
      return;
    }

    if (info.isDirectory()) {
      const entries = await readdir(abs, { withFileTypes: true });
      entries.sort((a, b) => a.name.localeCompare(b.name));
      for (const entry of entries) {
        if (entry.isDirectory()) {
          if (DEFAULT_IGNORE_DIRS.has(entry.name)) continue;
          await walk(join(abs, entry.name));
        } else if (entry.isFile()) {
          const full = join(abs, entry.name);
          if (UI_EXTENSIONS.has(extname(full).toLowerCase())) {
            results.push(full);
          }
        }
      }
    }
  }

  for (const p of inputPaths) {
    await walk(p);
  }

  return results.map((abs) => ({
    abs,
    rel: relative(cwd, abs) || abs,
  }));
}

export function auditFileContent(filePath, content) {
  const findings = [];
  const ext = extname(filePath).toLowerCase();
  const isStyle = STYLE_EXTS.has(ext);
  const isMarkup = MARKUP_EXTS.has(ext);

  const lines = content.split(/\r?\n/);

  // File-level opt-out (e.g. intentional before-state specimen stylesheets)
  if (lines.slice(0, 5).some((l) => /t2-ignore-file/i.test(l))) {
    return findings;
  }

  let currentSelector = '';
  let blockStartLine = 0;
  let blockLines = [];
  let inBlock = false;
  let inBlockComment = false;
  let motionDeclCount = 0;
  let hasKeyframes = false;
  let firstMotionLine = 0;

  const push = (rule, severity, line, message, ignored) => {
    if (isSuppressed(ignored, rule)) return;
    findings.push({ file: filePath, line, rule, severity, message });
  };

  for (let i = 0; i < lines.length; i += 1) {
    const lineNum = i + 1;
    const raw = lines[i];
    const trimmed = raw.trim();
    const prevIgnored = i > 0 ? parseIgnoreRules(lines[i - 1]) : null;

    if (inBlockComment) {
      if (trimmed.includes('*/')) inBlockComment = false;
      continue;
    }
    if (trimmed.startsWith('/*')) {
      if (!trimmed.includes('*/')) inBlockComment = true;
      continue;
    }
    if (trimmed.startsWith('//')) continue;

    // Strip trailing inline CSS comments before inspection
    const line = raw.replace(/\/\*.*?\*\//g, '');

    // Track CSS selector blocks for context-aware checks
    if (isStyle) {
      if (/@keyframes\b/i.test(line)) {
        hasKeyframes = true;
        if (firstMotionLine === 0) firstMotionLine = lineNum;
      }
      if (/\b(?:transition|animation)\s*:/i.test(line) && !/prefers-reduced-motion/i.test(currentSelector)) {
        motionDeclCount += 1;
        if (firstMotionLine === 0) firstMotionLine = lineNum;
      }

      if (!inBlock && line.includes('{') && !line.includes('}')) {
        currentSelector = line.slice(0, line.indexOf('{')).trim();
        blockStartLine = lineNum;
        blockLines = [];
        inBlock = true;
      } else if (inBlock) {
        if (line.includes('}')) {
          // Check T4 on numeric CSS blocks (skip non-value labels/titles/strips/containers)
          const blockBody = blockLines.join('\n');
          if (
            NUMERIC_SELECTOR_RE.test(currentSelector) &&
            !/(label|title|desc|head|row|grid|strip|wrap|box|container|\bdt)\b/i.test(
              currentSelector
            ) &&
            /font-size\s*:/i.test(blockBody) &&
            !/font-variant-numeric\s*:\s*tabular-nums/i.test(blockBody)
          ) {
            const blockIgnore =
              blockStartLine > 1 ? parseIgnoreRules(lines[blockStartLine - 2]) : null;
            push(
              'T4',
              'warn',
              blockStartLine,
              `Numeric selector "${currentSelector}" sets font-size without font-variant-numeric: tabular-nums.`,
              blockIgnore
            );
          }
          inBlock = false;
          currentSelector = '';
          blockLines = [];
        } else {
          blockLines.push(line);
        }
      }
    }

    // R3: Universal pill abuse (border-radius: 9999px / rounded-full)
    if (isStyle && /border-radius\s*:\s*(?:9999px|999px)\b/i.test(line)) {
      const ctx = `${currentSelector} ${line}`;
      if (!ALLOWED_PILL_CONTEXT_RE.test(ctx)) {
        push(
          'R3',
          'error',
          lineNum,
          `Avoid universal 9999px pill radius on "${currentSelector || 'element'}"; reserve full pills for avatars, tiny status dots, or segmented toggles.`,
          prevIgnored
        );
      }
    }

    if (isMarkup && /\brounded-full\b/.test(line)) {
      if (FORBIDDEN_PILL_CONTEXT_RE.test(line) && !ALLOWED_PILL_CONTEXT_RE.test(line)) {
        push(
          'R3',
          'error',
          lineNum,
          'Avoid universal `rounded-full` on buttons, tags, inputs, or cards; use scaled radii (R1/R3).',
          prevIgnored
        );
      }
    }

    // S1: Off-scale pixel spacing in CSS
    if (isStyle) {
      const spacingMatch = line.match(SPACING_PROP_RE);
      if (spacingMatch) {
        const valuePart = spacingMatch[1];
        const pxMatches = [...valuePart.matchAll(/(?<![\d.-])(\d+)px\b/g)];
        const offScale = pxMatches
          .map((m) => Number.parseInt(m[1], 10))
          .filter((px) => !isAllowedSpacingPx(px));
        if (offScale.length > 0) {
          push(
            'S1',
            'warn',
            lineNum,
            `Off-scale spacing value (${offScale.map((n) => `${n}px`).join(', ')}); prefer the 4px spacing scale (4, 8, 12, 16, 24, 32, 48).`,
            prevIgnored
          );
        }
      }
    }

    // T4: Explicit proportional-nums or unaligned numeric typography hint
    if (isStyle && /font-variant-numeric\s*:\s*proportional-nums/i.test(line)) {
      push(
        'T4',
        'error',
        lineNum,
        'Avoid `proportional-nums` on UI metrics/tables; use `font-variant-numeric: tabular-nums`.',
        prevIgnored
      );
    }

    // C1: Default agent-slop purple-blue gradients or neon outer glow
    if (SLOP_GRADIENT_RE.test(line) || (isMarkup && TW_SLOP_GRADIENT_RE.test(line))) {
      push(
        'C1',
        'error',
        lineNum,
        'Avoid default purple-blue/pink agent-slop gradients unless explicitly required by the brand.',
        prevIgnored
      );
    }

    // C4: Heavy mud shadows or neon colored glow box-shadow (allow crisp 0-blur inset optical rim highlights)
    if (isStyle && /box-shadow\s*:/i.test(line)) {
      const heavyAlpha = line.match(/rgba\([^)]*,\s*(0?\.\d+|1(?:\.0+)?)\s*\)/i);
      const blurMatch = line.match(/box-shadow\s*:\s*(?:inset\s+)?[^;]*?\b(\d+)px\s+(\d+)px\s+(\d+)px/i);
      const alpha = heavyAlpha ? Number.parseFloat(heavyAlpha[1]) : 0;
      const blur = blurMatch ? Number.parseInt(blurMatch[3], 10) : 0;
      const isCrispInsetRim = /\binset\b/i.test(line) && blur <= 1;
      if (!isCrispInsetRim && (alpha >= 0.35 || (blur >= 40 && alpha >= 0.25))) {
        push(
          'C4',
          'warn',
          lineNum,
          `Heavy shadow detected (blur ${blur}px, alpha ${alpha}); keep elevation soft and low-opacity or prefer 1px hairlines.`,
          prevIgnored
        );
      }
    }

    // P3: Placeholder copy / Lorem ipsum
    if (isMarkup && PLACEHOLDER_COPY_RE.test(line)) {
      push(
        'P3',
        'error',
        lineNum,
        'Placeholder copy or Lorem Ipsum detected; use authentic product copy only.',
        prevIgnored
      );
    }

    // P4: More than 2 font families imported from Google Fonts
    if (/fonts\.googleapis\.com\/css2\?/i.test(line)) {
      const families = line.match(/family=/gi) ?? [];
      if (families.length > 2) {
        push(
          'P4',
          'error',
          lineNum,
          `Detected ${families.length} webfont families in Google Fonts URL; keep typography to <= 2 font families.`,
          prevIgnored
        );
      }
    }

    // M1: Gratuitous bounce or distracting idle infinite animation
    if (isMarkup && /\banimate-bounce\b/.test(line)) {
      push(
        'M1',
        'warn',
        lineNum,
        'Avoid gratuitous `animate-bounce` on UI elements; use crisp 120–240ms ease-out micro-motion (M1).',
        prevIgnored
      );
    }

    if (
      isStyle &&
      /\banimation(?:-iteration-count)?\s*:[^;{}]*\binfinite\b/i.test(line) &&
      !ALLOWED_INFINITE_ANIM_RE.test(`${currentSelector} ${line}`)
    ) {
      push(
        'M1',
        'warn',
        lineNum,
        `Avoid continuous infinite animation on "${currentSelector || 'element'}"; reserve infinite loops for loaders, skeletons, or active progress indicators (M1).`,
        prevIgnored
      );
    }

    // M2: transition: all / transition-all and layout-thrashing transition properties
    if ((isStyle && /\btransition\s*:\s*all\b/i.test(line)) || (isMarkup && /\btransition-all\b/.test(line))) {
      push(
        'M2',
        'error',
        lineNum,
        'Avoid `transition: all` / `transition-all`; explicitly transition only GPU-composited or targeted visual properties (M2).',
        prevIgnored
      );
    } else if (isStyle && LAYOUT_TRANSITION_RE.test(line)) {
      push(
        'M2',
        'warn',
        lineNum,
        'Avoid transitioning layout properties (width/height/top/left/margin/padding); prefer `transform` and `opacity` (M2).',
        prevIgnored
      );
    }

    // X1: Bare outline: none / outline: 0 without focus-visible replacement
    if (isStyle && /\boutline\s*:\s*(?:none|0)\b/i.test(line) && !/focus-visible/i.test(currentSelector)) {
      push(
        'X1',
        'warn',
        lineNum,
        'Removing focus outline with `outline: none/0` harms keyboard accessibility; style `:focus-visible` cleanly instead (X1).',
        prevIgnored
      );
    }

    // X1: Clickable non-semantic div/span without keyboard role or tabIndex
    if (
      isMarkup &&
      NON_SEMANTIC_CLICK_RE.test(line) &&
      !/\brole\s*=/.test(line) &&
      !/\btab[Ii]ndex\s*=/.test(line)
    ) {
      push(
        'X1',
        'warn',
        lineNum,
        'Avoid clickable non-semantic `<div>`/`<span>` without keyboard accessibility; use `<button>` or add `role` and `tabIndex` (X1).',
        prevIgnored
      );
    }
  }

  // M3: Stylesheets with animations or multiple transitions must honor prefers-reduced-motion
  if (
    isStyle &&
    (hasKeyframes || motionDeclCount >= 3) &&
    !/prefers-reduced-motion\s*:\s*reduce/i.test(content)
  ) {
    push(
      'M3',
      'warn',
      firstMotionLine || 1,
      'Stylesheet defines animations/transitions without `@media (prefers-reduced-motion: reduce)` fallback (M3).',
      null
    );
  }

  return findings;
}

export async function runAudit(positionals, flags, io = console) {
  if (flags.h || flags.help) {
    io.log(HELP_TEXT.trimEnd());
    return 0;
  }

  const cwd = process.cwd();
  const targets = positionals.length > 0 ? positionals : ['src'];
  const format = flags.format === 'json' || flags.json ? 'json' : 'text';
  const strict = Boolean(flags.strict);

  let files;
  try {
    files = await collectUiFiles(targets, cwd);
  } catch (err) {
    io.error(`Audit path error: ${err instanceof Error ? err.message : String(err)}`);
    return 2;
  }

  const allFindings = [];
  for (const file of files) {
    const content = await readFile(file.abs, 'utf8');
    const fileFindings = auditFileContent(file.rel, content);
    allFindings.push(...fileFindings);
  }

  const errors = allFindings.filter((f) => f.severity === 'error');
  const warnings = allFindings.filter((f) => f.severity === 'warn');

  const ruleCounts = {};
  for (const f of allFindings) {
    ruleCounts[f.rule] = (ruleCounts[f.rule] ?? 0) + 1;
  }

  if (format === 'json') {
    io.log(
      JSON.stringify(
        {
          filesScanned: files.length,
          errors: errors.length,
          warnings: warnings.length,
          byRule: ruleCounts,
          findings: allFindings,
        },
        null,
        2
      )
    );
  } else {
    if (allFindings.length === 0) {
      io.log(`T2 Audit PASS — ${files.length} UI file(s) scanned, 0 errors, 0 warnings.`);
    } else {
      for (const f of allFindings) {
        const sev = f.severity === 'error' ? 'ERROR' : 'WARN ';
        io.log(`${sev}  ${padRight(f.rule, 4)}  ${f.file}:${f.line}  ${f.message}`);
      }
      io.log('');
      io.log(
        `T2 Audit summary: ${files.length} file(s) scanned, ${errors.length} error(s), ${warnings.length} warning(s).`
      );
    }
  }

  if (errors.length > 0) return 1;
  if (strict && warnings.length > 0) return 1;
  return 0;
}

function isDirectRun() {
  if (!process.argv[1]) return false;
  try {
    return realpathSync(resolve(process.argv[1])) === realpathSync(fileURLToPath(import.meta.url));
  } catch {
    return resolve(process.argv[1]) === fileURLToPath(import.meta.url);
  }
}

if (isDirectRun()) {
  const { positionals, flags } = parseArgs(process.argv.slice(2));
  runAudit(positionals, flags)
    .then((code) => {
      process.exitCode = code;
    })
    .catch((err) => {
      console.error(err instanceof Error ? err.message : String(err));
      process.exitCode = 1;
    });
}
