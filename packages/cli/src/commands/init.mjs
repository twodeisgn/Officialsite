import { join, relative, resolve } from 'node:path';
import {
  ANTIGRAVITY_PLUGIN_JSON,
  AUDIT_SCRIPT_MJS,
  DESIGN_MD,
  LOGO_SVG,
  SKILL_MD,
  SPEC_SHA256,
  SPEC_VERSION,
} from '../embedded.mjs';
import { pathExists, writeFileEnsured } from '../lib/fs-utils.mjs';

export const DEFAULT_SPEC_URL = 'https://t2.design/design.md';
export const DEFAULT_SKILL_URL = 'https://t2.design/skill.md';
export const DEFAULT_AUDIT_SCRIPT_URL =
  'https://t2.design/.well-known/skills/t2design/scripts/audit.mjs';

export const SUPPORTED_TOOLS = ['cursor', 'claude', 'antigravity', 'agents', 'windsurf'];

function isFlagTrue(value) {
  if (value === true) return true;
  if (typeof value === 'string') {
    const normalized = value.trim().toLowerCase();
    return normalized !== '' && normalized !== 'false' && normalized !== '0';
  }
  return false;
}

export function buildCursorMdc() {
  return `---
description: Apply the T2 Design Standard (R1-X4 UI craft, micro-motion, and UX rules plus V1-V4 multi-viewport browser verification) on frontend UI work.
globs: ["**/*.{tsx,jsx,vue,svelte,css,scss,html,astro}"]
alwaysApply: false
---

# T2 Design Standard (UI-Scoped)

Before finishing any UI change, read \`.t2design/design.md\` (canonical URL: https://t2.design/design.md) and enforce:
1. Craft, motion & UX rules \`R1\`–\`X4\` (radius ladder & concentricity, strict 4px spacing scale, uniform icons, tuned typography & \`tabular-nums\`, no agent-slop gradients/glows, non-color-only status labels, crisp GPU micro-motion with \`prefers-reduced-motion\`, complete interactive/loading/empty/error states, and real concise copy with zero decorative filler \`P5\`).
2. Keep the target project's own brand tokens (palette, typography, \`DESIGN.md\`) intact while applying T2 rules.
3. Run static audit when available: \`npx t2design audit src\`.
4. **Hard Gate (\`V1\`–\`V4\`)**: Capture and visually inspect real browser screenshots across Desktop (\`1440x900\`), Tablet (\`834x1194\`), and Mobile (\`390x844\`, \`0px\` horizontal overflow) in Light/Dark modes, check interactive flows (\`0\` console errors), and include the Delivery Summary Contract in your final response.
`;
}

export function buildWindsurfRule() {
  return `---
trigger: glob
globs: "**/*.{tsx,jsx,vue,svelte,css,scss,html,astro}"
description: Apply T2 Design Standard (R1-X4 craft, motion & UX rules + V1-V4 browser verification) to UI files only.
---

# T2 Design Standard (UI-Scoped)

Read \`.t2design/design.md\` (canonical: https://t2.design/design.md) before authoring or reviewing frontend UI.
- Preserve this repository's brand palette and typography while enforcing T2 rules \`R1\`–\`X4\` (geometry, spacing, typography, micro-motion, and UX states).
- Run \`npx t2design audit src\` and \`npx t2design snap <url> --dark\` (or real browser captures at 1440x900, 834x1194, 390x844).
- Report verified viewports, fixed rule IDs, and any unverified constraints per the Delivery Summary Contract.
`;
}

function buildSkillBundleFiles(skillDir, { skillContent, specContent, auditScriptContent }) {
  return [
    { path: join(skillDir, 'SKILL.md'), content: skillContent },
    { path: join(skillDir, 'references/design.md'), content: specContent },
    { path: join(skillDir, 'scripts/audit.mjs'), content: auditScriptContent },
  ];
}

export function antigravityPluginDescriptor(
  rootDir,
  {
    skillContent = SKILL_MD,
    specContent = DESIGN_MD,
    auditScriptContent = AUDIT_SCRIPT_MJS,
    pluginJsonContent = ANTIGRAVITY_PLUGIN_JSON,
    logoSvgContent = LOGO_SVG,
  } = {}
) {
  const pluginDir = join(rootDir, '.agents/plugins/t2design');
  const skillDir = join(pluginDir, 'skills/t2design');
  return {
    markerPaths: [join(pluginDir, 'plugin.json'), join(skillDir, 'SKILL.md')],
    files: [
      { path: join(pluginDir, 'plugin.json'), content: pluginJsonContent },
      { path: join(pluginDir, 'assets/logo.svg'), content: logoSvgContent },
      ...buildSkillBundleFiles(skillDir, { skillContent, specContent, auditScriptContent }),
    ],
  };
}

export function adapterDescriptors(
  rootDir,
  skillOrContent = SKILL_MD,
  specContent = DESIGN_MD,
  auditScriptContent = AUDIT_SCRIPT_MJS
) {
  const bundle =
    typeof skillOrContent === 'object' && skillOrContent !== null
      ? {
          skillContent: skillOrContent.skillContent ?? SKILL_MD,
          specContent: skillOrContent.specContent ?? DESIGN_MD,
          auditScriptContent: skillOrContent.auditScriptContent ?? AUDIT_SCRIPT_MJS,
        }
      : {
          skillContent: skillOrContent,
          specContent,
          auditScriptContent,
        };

  const claudeSkillDir = join(rootDir, '.claude/skills/t2design');
  const agentsSkillDir = join(rootDir, '.agents/skills/t2design');

  return {
    cursor: {
      markerPaths: [join(rootDir, '.cursor/rules/t2design.mdc')],
      files: [{ path: join(rootDir, '.cursor/rules/t2design.mdc'), content: buildCursorMdc() }],
    },
    claude: {
      markerPaths: [join(claudeSkillDir, 'SKILL.md')],
      files: buildSkillBundleFiles(claudeSkillDir, bundle),
    },
    antigravity: {
      markerPaths: [join(agentsSkillDir, 'SKILL.md')],
      files: buildSkillBundleFiles(agentsSkillDir, bundle),
    },
    agents: {
      markerPaths: [join(agentsSkillDir, 'SKILL.md')],
      files: buildSkillBundleFiles(agentsSkillDir, bundle),
    },
    windsurf: {
      markerPaths: [join(rootDir, '.windsurf/rules/t2design.md')],
      files: [{ path: join(rootDir, '.windsurf/rules/t2design.md'), content: buildWindsurfRule() }],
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
  const pluginMode = isFlagTrue(flags.plugin);

  let selectedTools;
  if (toolArg === 'auto') {
    selectedTools = await detectTools(rootDir);
    if (pluginMode && !selectedTools.includes('antigravity') && !selectedTools.includes('agents')) {
      selectedTools.push('antigravity');
    }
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
    if (pluginMode && !requested.includes('antigravity') && !requested.includes('agents')) {
      io.error(
        '--plugin is only supported with Antigravity (--tool antigravity, agents, all, or auto).'
      );
      return 2;
    }
    selectedTools = requested;
  }

  const descriptors = adapterDescriptors(rootDir, {
    skillContent: SKILL_MD,
    specContent: DESIGN_MD,
    auditScriptContent: AUDIT_SCRIPT_MJS,
  });
  const pluginDesc = antigravityPluginDescriptor(rootDir);
  const specPath = join(rootDir, '.t2design/design.md');

  const written = [];
  written.push(await writeFileEnsured(specPath, DESIGN_MD));

  const seenPaths = new Set([specPath]);
  for (const tool of selectedTools) {
    const desc =
      pluginMode && (tool === 'antigravity' || tool === 'agents')
        ? pluginDesc
        : descriptors[tool];
    if (!desc) continue;
    for (const file of desc.files) {
      if (seenPaths.has(file.path)) continue;
      seenPaths.add(file.path);
      written.push(await writeFileEnsured(file.path, file.content));
    }
  }

  if (flags.json) {
    io.log(
      JSON.stringify(
        {
          version: SPEC_VERSION,
          sha256: SPEC_SHA256,
          tools: selectedTools,
          plugin: pluginMode,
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
  io.log('  1. Run static craft audit:  npx t2design audit src');
  io.log('  2. Capture 3 viewports:     npx t2design snap http://localhost:5173 --dark');
  return 0;
}
