import { readFile } from 'node:fs/promises';
import { join, relative, resolve } from 'node:path';
import { DESIGN_MD, SKILL_MD, SPEC_VERSION } from '../embedded.mjs';
import { pathExists, sha256, writeFileEnsured } from '../lib/fs-utils.mjs';
import { adapterDescriptors, DEFAULT_SKILL_URL, DEFAULT_SPEC_URL } from './init.mjs';

function parseSpecVersion(markdown) {
  const match = markdown.match(/^version:\s*([^\s]+)$/m);
  return match ? match[1] : 'unknown';
}

async function fetchText(url) {
  const res = await fetch(url, {
    headers: { Accept: 'text/markdown, text/plain' },
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} fetching ${url}`);
  }
  return res.text();
}

export async function runUpdate(flags, io = console) {
  const rootDir = resolve(typeof flags.dir === 'string' ? flags.dir : process.cwd());
  const offline = Boolean(flags.offline);
  const specUrl = typeof flags.url === 'string' ? flags.url : DEFAULT_SPEC_URL;
  const skillUrl = typeof flags['skill-url'] === 'string' ? flags['skill-url'] : DEFAULT_SKILL_URL;

  let nextSpec = DESIGN_MD;
  let nextSkill = SKILL_MD;
  let source = `bundled v${SPEC_VERSION}`;

  if (!offline) {
    try {
      nextSpec = await fetchText(specUrl);
      source = specUrl;
      try {
        nextSkill = await fetchText(skillUrl);
      } catch {
        nextSkill = SKILL_MD;
      }
    } catch (err) {
      io.error(
        `Failed to fetch latest spec from ${specUrl}: ${err instanceof Error ? err.message : String(err)}`
      );
      io.error('Tip: Pass --offline to sync from the CLI bundled specification.');
      return 1;
    }
  }

  const specPath = join(rootDir, '.t2-design/design.md');
  let prevHash = null;
  let prevVersion = null;
  if (await pathExists(specPath)) {
    const prev = await readFile(specPath, 'utf8');
    prevHash = sha256(prev);
    prevVersion = parseSpecVersion(prev);
  }

  const nextHash = sha256(nextSpec);
  const nextVersion = parseSpecVersion(nextSpec);

  const updates = [];
  updates.push(await writeFileEnsured(specPath, nextSpec));

  // Refresh any already-installed agent adapters cleanly
  const descriptors = adapterDescriptors(rootDir, nextSkill);
  const seen = new Set();
  for (const desc of Object.values(descriptors)) {
    if (seen.has(desc.path)) continue;
    seen.add(desc.path);
    if (await pathExists(desc.path)) {
      updates.push(await writeFileEnsured(desc.path, desc.content));
    }
  }

  const changed = updates.filter((u) => u.status !== 'unchanged');

  if (flags.json) {
    io.log(
      JSON.stringify(
        {
          source,
          previousVersion: prevVersion,
          version: nextVersion,
          previousSha256: prevHash,
          sha256: nextHash,
          upToDate: changed.length === 0,
          files: updates.map((u) => ({ path: relative(rootDir, u.path), status: u.status })),
        },
        null,
        2
      )
    );
    return 0;
  }

  if (changed.length === 0) {
    io.log(`T2 Design Standard is up to date (v${nextVersion}, sha256 ${nextHash.slice(0, 12)}).`);
    return 0;
  }

  io.log(
    `Updated T2 Design Standard from ${source} (${prevVersion ?? 'none'} -> v${nextVersion}, sha256 ${nextHash.slice(0, 12)}):`
  );
  for (const u of updates) {
    io.log(`  [${u.status}] ${relative(rootDir, u.path)}`);
  }
  return 0;
}
