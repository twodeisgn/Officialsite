import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { promisify } from 'node:util';
import { auditFileContent } from '../src/commands/audit.mjs';
import {
  ANTIGRAVITY_PLUGIN_JSON,
  AUDIT_SCRIPT_MJS,
  DESIGN_MD,
  LOGO_SVG,
  SKILL_MD,
  SPEC_VERSION,
} from '../src/embedded.mjs';
import { runCli } from '../src/index.mjs';
import { pathExists } from '../src/lib/fs-utils.mjs';

const execFileAsync = promisify(execFile);

function createBufferIo() {
  const out = [];
  const err = [];
  return {
    out,
    err,
    log: (...args) => out.push(args.join(' ')),
    error: (...args) => err.push(args.join(' ')),
  };
}

test('CLI --version and --help exit cleanly and document --plugin and skills add', async () => {
  const io1 = createBufferIo();
  assert.equal(await runCli(['--version'], io1), 0);
  assert.equal(io1.out[0], `t2design v${SPEC_VERSION}`);

  const io2 = createBufferIo();
  assert.equal(await runCli(['--help'], io2), 0);
  const help = io2.out.join('\n');
  assert.match(help, /t2design audit/);
  assert.match(help, /t2design snap/);
  assert.match(help, /--plugin/);
  assert.match(help, /npx skills add https:\/\/t2\.design/);
});

test('init --tool all creates self-contained skill bundles and UI-scoped rules, and update --offline refreshes them', async () => {
  const dir = await mkdtemp(join(tmpdir(), 't2-cli-init-'));
  try {
    const ioInit = createBufferIo();
    const code = await runCli(['init', '--tool', 'all', '--dir', dir, '--json'], ioInit);
    assert.equal(code, 0);

    const parsed = JSON.parse(ioInit.out.join('\n'));
    assert.equal(parsed.version, SPEC_VERSION);
    assert.equal(parsed.plugin, false);
    const paths = parsed.files.map((f) => f.path);

    const expectedPaths = [
      '.t2design/design.md',
      '.cursor/rules/t2design.mdc',
      '.claude/skills/t2design/SKILL.md',
      '.claude/skills/t2design/references/design.md',
      '.claude/skills/t2design/scripts/audit.mjs',
      '.agents/skills/t2design/SKILL.md',
      '.agents/skills/t2design/references/design.md',
      '.agents/skills/t2design/scripts/audit.mjs',
      '.windsurf/rules/t2design.md',
    ];
    for (const expected of expectedPaths) {
      assert.ok(paths.includes(expected), `expected init to write ${expected}`);
    }
    assert.equal(paths.length, expectedPaths.length);

    const mdc = await readFile(join(dir, '.cursor/rules/t2design.mdc'), 'utf8');
    assert.match(mdc, /alwaysApply: false/);
    assert.match(mdc, /globs:/);

    assert.equal(await readFile(join(dir, '.claude/skills/t2design/SKILL.md'), 'utf8'), SKILL_MD);
    assert.equal(
      await readFile(join(dir, '.claude/skills/t2design/references/design.md'), 'utf8'),
      DESIGN_MD
    );
    assert.equal(
      await readFile(join(dir, '.claude/skills/t2design/scripts/audit.mjs'), 'utf8'),
      AUDIT_SCRIPT_MJS
    );
    assert.equal(
      await readFile(join(dir, '.agents/skills/t2design/references/design.md'), 'utf8'),
      DESIGN_MD
    );
    assert.equal(
      await readFile(join(dir, '.agents/skills/t2design/scripts/audit.mjs'), 'utf8'),
      AUDIT_SCRIPT_MJS
    );

    // Verify installed standalone skill audit.mjs actually runs cleanly on a sample CSS file
    const sampleCss = join(dir, 'sample.css');
    await writeFile(sampleCss, '.btn { border-radius: 8px; padding: 8px 16px; }\n', 'utf8');
    const { stdout } = await execFileAsync(process.execPath, [
      join(dir, '.agents/skills/t2design/scripts/audit.mjs'),
      sampleCss,
      '--strict',
    ]);
    assert.match(stdout, /PASS/i);

    const ioUpdate = createBufferIo();
    const uCode = await runCli(['update', '--offline', '--dir', dir, '--json'], ioUpdate);
    assert.equal(uCode, 0);
    const uParsed = JSON.parse(ioUpdate.out.join('\n'));
    assert.equal(uParsed.upToDate, true);

    // Simulate stale reference & missing script, then verify update --offline restores both
    await writeFile(join(dir, '.agents/skills/t2design/references/design.md'), 'stale\n', 'utf8');
    await rm(join(dir, '.claude/skills/t2design/scripts/audit.mjs'));

    const ioRepair = createBufferIo();
    const rCode = await runCli(['update', '--offline', '--dir', dir, '--json'], ioRepair);
    assert.equal(rCode, 0);
    const rParsed = JSON.parse(ioRepair.out.join('\n'));
    assert.equal(rParsed.upToDate, false);
    const statusByPath = Object.fromEntries(rParsed.files.map((f) => [f.path, f.status]));
    assert.equal(statusByPath['.agents/skills/t2design/references/design.md'], 'updated');
    assert.equal(statusByPath['.claude/skills/t2design/scripts/audit.mjs'], 'created');
    assert.equal(await pathExists(join(dir, '.agents/plugins/t2design/plugin.json')), false);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test('init --tool antigravity --plugin installs full Antigravity plugin bundle and update --offline maintains it', async () => {
  const dir = await mkdtemp(join(tmpdir(), 't2-cli-plugin-'));
  try {
    const ioInit = createBufferIo();
    const code = await runCli(
      ['init', '--tool', 'antigravity', '--plugin', '--dir', dir, '--json'],
      ioInit
    );
    assert.equal(code, 0);

    const parsed = JSON.parse(ioInit.out.join('\n'));
    assert.equal(parsed.version, SPEC_VERSION);
    assert.equal(parsed.plugin, true);

    const paths = parsed.files.map((f) => f.path);
    const expectedPaths = [
      '.t2design/design.md',
      '.agents/plugins/t2design/plugin.json',
      '.agents/plugins/t2design/assets/logo.svg',
      '.agents/plugins/t2design/skills/t2design/SKILL.md',
      '.agents/plugins/t2design/skills/t2design/references/design.md',
      '.agents/plugins/t2design/skills/t2design/scripts/audit.mjs',
    ];
    for (const expected of expectedPaths) {
      assert.ok(paths.includes(expected), `expected plugin init to write ${expected}`);
    }
    assert.equal(paths.length, expectedPaths.length);
    assert.equal(await pathExists(join(dir, '.agents/skills/t2design/SKILL.md')), false);

    const pluginJsonRaw = await readFile(join(dir, '.agents/plugins/t2design/plugin.json'), 'utf8');
    assert.equal(pluginJsonRaw, ANTIGRAVITY_PLUGIN_JSON);
    const pluginManifest = JSON.parse(pluginJsonRaw);
    assert.equal(pluginManifest.name, 't2design');
    assert.equal(pluginManifest.logo, 'assets/logo.svg');

    const logoSvg = await readFile(join(dir, '.agents/plugins/t2design/assets/logo.svg'), 'utf8');
    assert.equal(logoSvg, LOGO_SVG);
    assert.match(logoSvg, /<svg/i);

    assert.equal(
      await readFile(join(dir, '.agents/plugins/t2design/skills/t2design/SKILL.md'), 'utf8'),
      SKILL_MD
    );
    assert.equal(
      await readFile(
        join(dir, '.agents/plugins/t2design/skills/t2design/references/design.md'),
        'utf8'
      ),
      DESIGN_MD
    );
    assert.equal(
      await readFile(
        join(dir, '.agents/plugins/t2design/skills/t2design/scripts/audit.mjs'),
        'utf8'
      ),
      AUDIT_SCRIPT_MJS
    );

    const ioUpToDate = createBufferIo();
    assert.equal(await runCli(['update', '--offline', '--dir', dir, '--json'], ioUpToDate), 0);
    assert.equal(JSON.parse(ioUpToDate.out.join('\n')).upToDate, true);

    // Mutate plugin manifest and delete plugin audit script, then verify update --offline restores them
    await writeFile(join(dir, '.agents/plugins/t2design/plugin.json'), '{}\n', 'utf8');
    await rm(join(dir, '.agents/plugins/t2design/skills/t2design/scripts/audit.mjs'));

    const ioRefresh = createBufferIo();
    assert.equal(await runCli(['update', '--offline', '--dir', dir, '--json'], ioRefresh), 0);
    const refreshParsed = JSON.parse(ioRefresh.out.join('\n'));
    assert.equal(refreshParsed.upToDate, false);
    const statusByPath = Object.fromEntries(refreshParsed.files.map((f) => [f.path, f.status]));
    assert.equal(statusByPath['.agents/plugins/t2design/plugin.json'], 'updated');
    assert.equal(
      statusByPath['.agents/plugins/t2design/skills/t2design/scripts/audit.mjs'],
      'created'
    );
    assert.equal(await pathExists(join(dir, '.agents/skills/t2design/SKILL.md')), false);

    // Reject --plugin with incompatible explicit tool
    const ioBad = createBufferIo();
    assert.equal(await runCli(['init', '--tool', 'cursor', '--plugin', '--dir', dir], ioBad), 2);
    assert.match(ioBad.err.join('\n'), /--plugin/);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test('auditFileContent flags R3, S1, T4, C1, C4, P3, P4, M1, M2, M3, and X1 accurately', () => {
  const dirtyCss = `
.btn-action {
  border-radius: 9999px;
  padding: 13px 18px;
  background: linear-gradient(135deg, #7c3aed, #3b82f6);
  box-shadow: 0 12px 48px rgba(0, 0, 0, 0.45);
  transition: all 0.2s ease;
  outline: none;
}

.card-hover {
  transition: height 200ms ease;
  animation: floaty 2s ease-in-out infinite;
}

@keyframes floaty {
  0% { transform: translateY(0); }
  100% { transform: translateY(-4px); }
}

.kpi-value {
  font-size: 24px;
  font-weight: 600;
}

.bad-num {
  font-variant-numeric: proportional-nums;
}
`;
  const cssFindings = auditFileContent('styles.css', dirtyCss);
  const rules = new Set(cssFindings.map((f) => f.rule));
  assert.ok(rules.has('R3'), 'expected R3');
  assert.ok(rules.has('S1'), 'expected S1');
  assert.ok(rules.has('C1'), 'expected C1');
  assert.ok(rules.has('C4'), 'expected C4');
  assert.ok(rules.has('T4'), 'expected T4');
  assert.ok(rules.has('M1'), 'expected M1');
  assert.ok(rules.has('M2'), 'expected M2');
  assert.ok(rules.has('M3'), 'expected M3');
  assert.ok(rules.has('X1'), 'expected X1');

  const dirtyHtml = `
<link href="https://fonts.googleapis.com/css2?family=Inter&family=Poppins&family=Fira+Code" rel="stylesheet" />
<button class="rounded-full transition-all animate-bounce from-purple-500 to-blue-500">Lorem ipsum</button>
<div onClick="save()">Save</div>
`;
  const htmlFindings = auditFileContent('page.html', dirtyHtml);
  const htmlRules = new Set(htmlFindings.map((f) => f.rule));
  assert.ok(htmlRules.has('R3'));
  assert.ok(htmlRules.has('C1'));
  assert.ok(htmlRules.has('P3'));
  assert.ok(htmlRules.has('P4'));
  assert.ok(htmlRules.has('M1'));
  assert.ok(htmlRules.has('M2'));
  assert.ok(htmlRules.has('X1'));
});

test('auditFileContent passes clean T2-compliant CSS and honors ignore directives', () => {
  const cleanCss = `
.avatar-dot {
  border-radius: 9999px;
}

.btn {
  border-radius: 8px;
  padding: 8px 16px;
  transition: background-color 140ms ease, transform 140ms ease-out;
}

.metric-value {
  font-size: 20px;
  font-variant-numeric: tabular-nums;
}

.card {
  border-radius: 12px;
  padding: 20px;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.72), 0 1px 2px rgba(17, 19, 23, 0.04);
}

.status-badge {
  font-size: 12px;
  padding: 2px 8px;
}

@media (prefers-reduced-motion: reduce) {
  .btn { transition-duration: 0.01ms; }
}
`;
  assert.deepEqual(auditFileContent('clean.css', cleanCss), []);

  const suppressedCss = `
.special {
  /* t2-ignore-next-line S1 */
  padding: 13px;
}
`;
  assert.deepEqual(auditFileContent('suppressed.css', suppressedCss), []);

  const ignoredFile = `/* t2-ignore-file */\n.btn { border-radius: 9999px; transition: all 1s; }\n`;
  assert.deepEqual(auditFileContent('demo.css', ignoredFile), []);
});

test('CLI audit command scans directory and returns exit code 1 on errors, 0 on clean', async () => {
  const dir = await mkdtemp(join(tmpdir(), 't2-cli-audit-'));
  try {
    await writeFile(join(dir, 'bad.css'), '.btn { border-radius: 9999px; }\n', 'utf8');
    const ioFail = createBufferIo();
    assert.equal(await runCli(['audit', dir, '--format', 'json'], ioFail), 1);
    const json = JSON.parse(ioFail.out.join('\n'));
    assert.equal(json.errors, 1);
    assert.equal(json.byRule.R3, 1);

    await writeFile(join(dir, 'bad.css'), '.btn { border-radius: 8px; padding: 8px 16px; }\n', 'utf8');
    const ioPass = createBufferIo();
    assert.equal(await runCli(['audit', dir], ioPass), 0);
    assert.match(ioPass.out.join('\n'), /T2 Audit PASS/);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
