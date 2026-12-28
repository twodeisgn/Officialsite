#!/usr/bin/env node
/**
 * Synchronizes the Single Source of Truth (spec/design.md & skill/SKILL.md) into:
 *   1. apps/web/public/design.md
 *   2. apps/web/public/v1/design.md
 *   3. apps/web/public/skill.md
 *   4. apps/web/public/llms.txt
 *   5. apps/web/worker/generated.ts   (Worker runtime content + SHA-256 ETags + real stats)
 *   6. apps/web/src/data/spec-meta.ts (Real byte/line/token/rule stats for the web UI)
 *   7. packages/cli/src/embedded.mjs  (Offline fallback spec & skill for CLI)
 *
 * Run with --check in CI/tests to verify zero drift across artifacts.
 */

import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');
const CHECK_ONLY = process.argv.includes('--check');

function sha256(content) {
  return createHash('sha256').update(content, 'utf8').digest('hex');
}

function makeEtag(content) {
  return `"${sha256(content).slice(0, 16)}"`;
}

function parseFrontmatter(markdown) {
  const match = markdown.match(/^---\n([\s\S]*?)\n---\n/);
  if (!match) return {};
  const meta = {};
  for (const line of match[1].split('\n')) {
    const idx = line.indexOf(':');
    if (idx === -1) continue;
    const key = line.slice(0, idx).trim();
    const val = line.slice(idx + 1).trim();
    meta[key] = val;
  }
  return meta;
}

function extractRuleIds(markdown) {
  const ids = [];
  const regex = /^- \*\*`([A-Z]\d+)`/gm;
  let m;
  while ((m = regex.exec(markdown)) !== null) {
    ids.push(m[1]);
  }
  return ids;
}

function estimateTokens(text) {
  // Practical BPE approximation (~4 chars/token for structured English markdown)
  return Math.round(Buffer.byteLength(text, 'utf8') / 4);
}

function buildLlmsTxt({ version, sha, ruleCount, craftRuleCount, gateCount, bytes, approxTokens }) {
  return `# T2 Design Standard

> Universal UI craft & browser verification contract for coding agents (${craftRuleCount} craft rules R1–P4 + ${gateCount} mandatory browser verification gates V1–V4). Project-agnostic: layer onto any project's own brand tokens.

- Version: ${version}
- SHA-256: ${sha}
- Size: ${bytes} bytes (~${approxTokens} tokens)
- Rule Count: ${ruleCount} (${craftRuleCount} craft rules + ${gateCount} verification gates)

## Canonical Endpoints

- [design.md](https://t2.design/design.md): Latest canonical specification (text/markdown; charset=utf-8, ETag)
- [v1/design.md](https://t2.design/v1/design.md): Pinned immutable v1 specification (text/markdown; charset=utf-8)
- [skill.md](https://t2.design/skill.md): UI-scoped Agent Skill wrapper (SKILL.md format)
- [t2.design](https://t2.design/): Human visual guide & interactive specimens (returns Markdown when requested with Accept: text/markdown)

## Agent Quickstart

1. Prompt reference: Follow https://t2.design/design.md
2. Download pinned copy: curl -fsSL https://t2.design/design.md -o design.md
3. Initialize UI-scoped adapters: npx t2-design init
4. Static craft audit: npx t2-design audit src
5. Multi-viewport visual capture & DOM telemetry: npx t2-design snap http://localhost:5173 --dark
`;
}

function buildAgentHomeMarkdown({ version, ruleCount, craftRuleCount, gateCount, bytes, approxTokens }) {
  return `# T2 Design Standard (v${version})

Universal UI craft & multi-viewport browser verification contract for coding agents.
${craftRuleCount} craft rules (\`R1\`–\`P4\`) + ${gateCount} mandatory visual verification gates (\`V1\`–\`V4\`) · ${ruleCount} rules total · ${bytes} bytes (~${approxTokens} tokens).

## Fetch the Canonical Specification

\`\`\`bash
curl -fsSL https://t2.design/design.md -o design.md
\`\`\`

- Latest spec: https://t2.design/design.md
- Pinned v1 spec: https://t2.design/v1/design.md
- Agent Skill (UI-scoped): https://t2.design/skill.md
- Machine index: https://t2.design/llms.txt

## Install & Verify with CLI

\`\`\`bash
# Install UI-scoped rules/skills for Cursor, Claude Code, Antigravity, Windsurf, or .agents
npx t2-design init

# Run static craft audit against your UI source (R3, S1, T4, C1, C4, P3, P4)
npx t2-design audit src

# Capture Desktop (1440x900), Tablet (834x1194), Mobile (390x844) + DOM telemetry
npx t2-design snap http://localhost:5173 --dark
\`\`\`

> Pair \`t2.design/design.md\` with each project's own brand tokens (\`DESIGN.md\`, palette, typography). Never claim a UI task complete until real rendered screenshots across Desktop, Tablet, and Mobile have been inspected (\`V1\`–\`V4\`).
`;
}

async function writeOrCheck(relPath, content) {
  const absPath = resolve(ROOT, relPath);
  let existing = null;
  try {
    existing = await readFile(absPath, 'utf8');
  } catch {
    existing = null;
  }

  if (CHECK_ONLY) {
    if (existing !== content) {
      return { relPath, changed: true };
    }
    return { relPath, changed: false };
  }

  if (existing !== content) {
    await mkdir(dirname(absPath), { recursive: true });
    await writeFile(absPath, content, 'utf8');
    return { relPath, changed: true };
  }
  return { relPath, changed: false };
}

async function main() {
  const specPath = resolve(ROOT, 'spec/design.md');
  const skillPath = resolve(ROOT, 'skill/SKILL.md');

  const designMd = await readFile(specPath, 'utf8');
  const skillMd = await readFile(skillPath, 'utf8');

  const frontmatter = parseFrontmatter(designMd);
  const version = frontmatter.version || '1.0.0';
  const major = version.split('.')[0] || '1';
  const ruleIds = extractRuleIds(designMd);
  const gateIds = ruleIds.filter((id) => id.startsWith('V'));
  const craftIds = ruleIds.filter((id) => !id.startsWith('V'));

  if (craftIds.length !== 25 || gateIds.length !== 4) {
    throw new Error(
      `Expected 25 craft rules and 4 verification gates in spec/design.md, found ${craftIds.length} craft rules and ${gateIds.length} gates.`
    );
  }

  const bytes = Buffer.byteLength(designMd, 'utf8');
  const lines = designMd.trimEnd().split('\n').length;
  const approxTokens = estimateTokens(designMd);
  const specSha = sha256(designMd);
  const specEtag = makeEtag(designMd);

  const meta = {
    version,
    majorVersion: `v${major}`,
    sha256: specSha,
    etag: specEtag,
    bytes,
    lines,
    approxTokens,
    ruleCount: ruleIds.length,
    craftRuleCount: craftIds.length,
    gateCount: gateIds.length,
    ruleIds,
  };

  const llmsTxt = buildLlmsTxt({
    version,
    sha: specSha,
    ruleCount: ruleIds.length,
    craftRuleCount: craftIds.length,
    gateCount: gateIds.length,
    bytes,
    approxTokens,
  });

  const agentHomeMd = buildAgentHomeMarkdown({
    version,
    ruleCount: ruleIds.length,
    craftRuleCount: craftIds.length,
    gateCount: gateIds.length,
    bytes,
    approxTokens,
  });

  const workerGeneratedTs = `// AUTO-GENERATED by scripts/sync-spec.mjs — DO NOT EDIT DIRECTLY.
// Source of truth: spec/design.md and skill/SKILL.md

export const SPEC_VERSION = ${JSON.stringify(version)} as const;
export const SPEC_SHA256 = ${JSON.stringify(specSha)} as const;

export interface StaticArtifact {
  readonly content: string;
  readonly contentType: string;
  readonly etag: string;
  readonly cacheControl: string;
}

export const ARTIFACTS = {
  designMd: {
    content: ${JSON.stringify(designMd)},
    contentType: 'text/markdown; charset=utf-8',
    etag: ${JSON.stringify(specEtag)},
    cacheControl: 'public, max-age=300, s-maxage=3600, stale-while-revalidate=86400',
  },
  v1DesignMd: {
    content: ${JSON.stringify(designMd)},
    contentType: 'text/markdown; charset=utf-8',
    etag: ${JSON.stringify(specEtag)},
    cacheControl: 'public, max-age=31536000, immutable',
  },
  skillMd: {
    content: ${JSON.stringify(skillMd)},
    contentType: 'text/markdown; charset=utf-8',
    etag: ${JSON.stringify(makeEtag(skillMd))},
    cacheControl: 'public, max-age=300, s-maxage=3600, stale-while-revalidate=86400',
  },
  llmsTxt: {
    content: ${JSON.stringify(llmsTxt)},
    contentType: 'text/plain; charset=utf-8',
    etag: ${JSON.stringify(makeEtag(llmsTxt))},
    cacheControl: 'public, max-age=300, s-maxage=3600, stale-while-revalidate=86400',
  },
  agentHomeMd: {
    content: ${JSON.stringify(agentHomeMd)},
    contentType: 'text/markdown; charset=utf-8',
    etag: ${JSON.stringify(makeEtag(agentHomeMd))},
    cacheControl: 'public, max-age=300, s-maxage=3600, stale-while-revalidate=86400',
  },
} as const satisfies Record<string, StaticArtifact>;
`;

  const webMetaTs = `// AUTO-GENERATED by scripts/sync-spec.mjs — DO NOT EDIT DIRECTLY.
// Source of truth: spec/design.md

export const SPEC_META = ${JSON.stringify(meta, null, 2)} as const;

export const RAW_DESIGN_MD = ${JSON.stringify(designMd)};
`;

  const cliEmbeddedMjs = `// AUTO-GENERATED by scripts/sync-spec.mjs — DO NOT EDIT DIRECTLY.
// Source of truth: spec/design.md and skill/SKILL.md

export const SPEC_VERSION = ${JSON.stringify(version)};
export const SPEC_SHA256 = ${JSON.stringify(specSha)};
export const SPEC_RULE_IDS = ${JSON.stringify(ruleIds)};
export const DESIGN_MD = ${JSON.stringify(designMd)};
export const SKILL_MD = ${JSON.stringify(skillMd)};
`;

  const outputs = [
    ['apps/web/public/design.md', designMd],
    [`apps/web/public/v${major}/design.md`, designMd],
    ['apps/web/public/skill.md', skillMd],
    ['apps/web/public/llms.txt', llmsTxt],
    ['apps/web/worker/generated.ts', workerGeneratedTs],
    ['apps/web/src/data/spec-meta.ts', webMetaTs],
    ['packages/cli/src/embedded.mjs', cliEmbeddedMjs],
  ];

  const results = [];
  for (const [relPath, content] of outputs) {
    results.push(await writeOrCheck(relPath, content));
  }

  const drifted = results.filter((r) => r.changed);

  if (CHECK_ONLY) {
    if (drifted.length > 0) {
      console.error('Spec artifacts are out of sync. Run `npm run sync`:');
      for (const item of drifted) {
        console.error(`  - ${item.relPath}`);
      }
      process.exit(1);
    }
    console.log(
      `Spec sync OK (v${version}, ${ruleIds.length} rules, ${bytes} bytes, ~${approxTokens} tokens, ETag ${specEtag}).`
    );
    return;
  }

  console.log(
    `Synced T2 Design Standard v${version} (${ruleIds.length} rules, ${bytes} bytes, ~${approxTokens} tokens, ETag ${specEtag}).`
  );
  for (const item of results) {
    console.log(`  ${item.changed ? 'updated' : 'unchanged'}  ${item.relPath}`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
