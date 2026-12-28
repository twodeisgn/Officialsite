import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { auditFileContent } from '../src/commands/audit.mjs';
import { SPEC_VERSION } from '../src/embedded.mjs';
import { runCli } from '../src/index.mjs';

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

test('CLI --version and --help exit cleanly', async () => {
  const io1 = createBufferIo();
  assert.equal(await runCli(['--version'], io1), 0);
  assert.equal(io1.out[0], `t2-design v${SPEC_VERSION}`);

  const io2 = createBufferIo();
  assert.equal(await runCli(['--help'], io2), 0);
  assert.match(io2.out.join('\n'), /t2-design audit/);
  assert.match(io2.out.join('\n'), /t2-design snap/);
});

test('init creates UI-scoped adapters and local spec snapshot, and update --offline reports up-to-date', async () => {
  const dir = await mkdtemp(join(tmpdir(), 't2-cli-init-'));
  try {
    const ioInit = createBufferIo();
    const code = await runCli(['init', '--tool', 'all', '--dir', dir, '--json'], ioInit);
    assert.equal(code, 0);

    const parsed = JSON.parse(ioInit.out.join('\n'));
    assert.equal(parsed.version, SPEC_VERSION);
    const paths = parsed.files.map((f) => f.path);
    assert.ok(paths.includes('.t2-design/design.md'));
    assert.ok(paths.includes('.cursor/rules/t2-design.mdc'));
    assert.ok(paths.includes('.claude/skills/t2-design/SKILL.md'));
    assert.ok(paths.includes('.agents/skills/t2-design/SKILL.md'));
    assert.ok(paths.includes('.windsurf/rules/t2-design.md'));

    const mdc = await readFile(join(dir, '.cursor/rules/t2-design.mdc'), 'utf8');
    assert.match(mdc, /alwaysApply: false/);
    assert.match(mdc, /globs:/);

    const ioUpdate = createBufferIo();
    const uCode = await runCli(['update', '--offline', '--dir', dir, '--json'], ioUpdate);
    assert.equal(uCode, 0);
    const uParsed = JSON.parse(ioUpdate.out.join('\n'));
    assert.equal(uParsed.upToDate, true);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test('auditFileContent flags R3, S1, T4, C1, C4, P3, and P4 accurately', () => {
  const dirtyCss = `
.btn-action {
  border-radius: 9999px;
  padding: 13px 18px;
  background: linear-gradient(135deg, #7c3aed, #3b82f6);
  box-shadow: 0 12px 48px rgba(0, 0, 0, 0.45);
  transition: all 0.2s ease;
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
  assert.ok(rules.has('P4'), 'expected P4');
  assert.ok(rules.has('T4'), 'expected T4');

  const dirtyHtml = `
<link href="https://fonts.googleapis.com/css2?family=Inter&family=Poppins&family=Fira+Code" rel="stylesheet" />
<button class="rounded-full transition-all from-purple-500 to-blue-500">Lorem ipsum</button>
`;
  const htmlFindings = auditFileContent('page.html', dirtyHtml);
  const htmlRules = new Set(htmlFindings.map((f) => f.rule));
  assert.ok(htmlRules.has('R3'));
  assert.ok(htmlRules.has('C1'));
  assert.ok(htmlRules.has('P3'));
  assert.ok(htmlRules.has('P4'));
});

test('auditFileContent passes clean T2-compliant CSS and honors ignore directives', () => {
  const cleanCss = `
.avatar-dot {
  border-radius: 9999px;
}

.btn {
  border-radius: 8px;
  padding: 8px 16px;
  transition: background-color 140ms ease;
}

.metric-value {
  font-size: 20px;
  font-variant-numeric: tabular-nums;
}

.card {
  border-radius: 12px;
  padding: 20px;
  box-shadow: 0 1px 2px rgba(17, 19, 23, 0.04);
}

.status-badge {
  font-size: 12px;
  padding: 2px 8px;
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
