import { join, relative, resolve } from 'node:path';
import { DESIGN_MD, SKILL_MD, SPEC_SHA256, SPEC_VERSION } from '../embedded.mjs';
import { pathExists, writeFileEnsured } from '../lib/fs-utils.mjs';

export const DEFAULT_SPEC_URL = 'https://t2.design/design.md';
export const DEFAULT_SKILL_URL = 'https://t2.design/skill.md';

export const SUPPORTED_TOOLS = ['cursor', 'claude', 'antigravity', 'agents', 'windsurf'];

export function buildCursorMdc() {
  return `---
description: Apply the T2 Design Standard (R1-P4 craft rules and V1-V4 multi-viewport browser verification) on frontend UI work.
globs: ["**/*.{tsx,jsx,vue,svelte,css,scss,html,astro}"]
alwaysApply: false
---

# T2 Design Standard (UI-Scoped)

Before finishing any UI change, read \`.t2-design/design.md\` (canonical URL: https://t2.design/design.md) and enforce:
1. Craft rules \`R1\`–\`P4\` (radius ladder & concentricity, strict 4px spacing scale, uniform icons, restrained weights, \`tabular-nums\`, no AI-slop gradients/glows, non-color-only status labels, real copy).
2. Keep the target project's own brand tokens (palette, typography, \`DESIGN.md\`) intact while applying T2 craft rules.
3. Run static audit when available: \`npx t2-design audit src\`.
4. **Hard Gate (\`V1\`–\`V4\`)**: Capture and visually inspect real browser screenshots across Desktop (\`1440x900\`), Tablet (\`834x1194\`), and Mobile (\`390x844\`, \`0px\` horizontal overflow) in Light/Dark modes, check interactive flows (\`0\` console errors), and include the Delivery Summary Contract in your final response.
`;
}

export function buildWindsurfRule() {
  return `---
trigger: glob
globs: "**/*.{tsx,jsx,vue,svelte,css,scss,html,astro}"
description: Apply T2 Design Standard (R1-P4 craft rules + V1-V4 browser verification) to UI files only.
---

# T2 Design Standard (UI-Scoped)

Read \`.t2-design/design.md\` (canonical: https://t2.design/design.md) before authoring or reviewing frontend UI.
- Preserve this repository's brand palette and typography while enforcing T2 rules \`R1\`–\`P4\`.
- Run \`npx t2-design audit src\` and \`npx t2-design snap <url> --dark\` (or real browser captures at 1440x900, 834x1194, 390x844).
- Report verified viewports, fixed rule IDs, and any unverified constraints per the Delivery Summary Contract.
`;
}

export function adapterDescriptors(rootDir, skillContent) {
  return {
    cursor: {
      path: join(rootDir, '.cursor/rules/t2-design.mdc'),
      content: buildCursorMdc(),
    },
    claude: {
      path: join(rootDir, '.claude/skills/t2-design/SKILL.md'),
      content: skillContent,
    },
    antigravity: {
      path: join(rootDir, '.agents/skills/t2-design/SKILL.md'),
      content: skillContent,
    },
    agents: {
      path: join(rootDir, '.agents/skills/t2-design/SKILL.md'),
      content: skillContent,
    },
    windsurf: {
      path: join(rootDir, '.windsurf/rules/t2-design.md'),
      content: buildWindsurfRule(),
    },
  };
}

async function detectTools(rootDir) {
  const detected = [];
  if (await pathExists(join(rootDir, '.cursor'))) detected.push('cursor');
  if (await pathExists(join(rootDir, '.claude'))) detected.push('claude');
  if (await pathExists(join(rootDir, '.agents'))) detected.push('agents');
  if (await pathExists(join(rootDir, '.windsurf'))) detected.push('windsurf');
  return detected.length > 0 ? detected : ['agents'];
}

export async function runInit(flags, io = console) {
  const rootDir = resolve(typeof flags.dir === 'string' ? flags.dir : process.cwd());
  const toolArg = typeof flags.tool === 'string' ? flags.tool.toLowerCase() : 'auto';

  let selectedTools;
  if (toolArg === 'auto') {
    selectedTools = await detectTools(rootDir);
  } else if (toolArg === 'all') {
    selectedTools = ['cursor', 'claude', 'agents', 'windsurf'];
  } else {
    const requested = toolArg
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const invalid = requested.filter((t) => !SUPPORTED_TOOLS.includes(t));
    if (invalid.length > 0) {
      io.error(
        `Unknown --tool value(s): ${invalid.join(', ')}. Supported: auto, all, ${SUPPORTED_TOOLS.join(', ')}.`
      );
      return 2;
    }
    selectedTools = requested;
  }

  const descriptors = adapterDescriptors(rootDir, SKILL_MD);
  const specPath = join(rootDir, '.t2-design/design.md');

  const written = [];
  written.push(await writeFileEnsured(specPath, DESIGN_MD));

  const seenPaths = new Set();
  for (const tool of selectedTools) {
    const desc = descriptors[tool];
    if (!desc || seenPaths.has(desc.path)) continue;
    seenPaths.add(desc.path);
    written.push(await writeFileEnsured(desc.path, desc.content));
  }

  if (flags.json) {
    io.log(
      JSON.stringify(
        {
          version: SPEC_VERSION,
          sha256: SPEC_SHA256,
          tools: selectedTools,
          files: written.map((w) => ({ path: relative(rootDir, w.path), status: w.status })),
        },
        null,
        2
      )
    );
    return 0;
  }

  io.log(`T2 Design Standard v${SPEC_VERSION} initialized (UI-scoped).`);
  for (const file of written) {
    io.log(`  [${file.status}] ${relative(rootDir, file.path)}`);
  }
  io.log('');
  io.log('Next steps:');
  io.log('  1. Run static craft audit:  npx t2-design audit src');
  io.log('  2. Capture 3 viewports:     npx t2-design snap http://localhost:5173 --dark');
  return 0;
}
