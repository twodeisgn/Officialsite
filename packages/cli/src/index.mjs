import { runAudit } from './commands/audit.mjs';
import { runInit } from './commands/init.mjs';
import { runSnap } from './commands/snap.mjs';
import { runUpdate } from './commands/update.mjs';
import { SPEC_VERSION } from './embedded.mjs';
import { parseArgs } from './lib/args.mjs';

const HELP_TEXT = `t2design v${SPEC_VERSION} — T2 Design Standard CLI

Usage:
  t2design init [options]              Install UI-scoped agent skills, plugins, rules & local spec snapshot
  t2design update [options]            Sync local spec, skills & plugins with https://t2.design
  t2design audit [paths...] [options]  Static craft audit mapped to T2 rule IDs (R3, S1, T4, C1, C4, P3, P4, M1-M3, X1)
  t2design snap <url> [options]        Capture Desktop/Tablet/Mobile screenshots & DOM telemetry (V1-V4)

Quick Skill Install (30+ coding agents via .well-known):
  npx skills add https://t2.design

Options:
  init:
    --tool <auto|all|cursor|claude|antigravity|agents|windsurf>
    --plugin                            Install full Antigravity plugin bundle (.agents/plugins/t2design/)
    --dir <path>                        Target project directory (default: cwd)
    --json                              Output machine-readable JSON

  update:
    --url <url>                         Override spec URL (default: https://t2.design/design.md)
    --offline                           Sync from bundled CLI spec without network access
    --dir <path>                        Target project directory (default: cwd)
    --json                              Output machine-readable JSON

  audit:
    --format <text|json>                Output format (default: text)
    --strict                            Treat warnings as failures (exit code 1)

  snap:
    --out <dir>                         Output directory for PNGs & report.json (default: .t2-snap)
    --dark                              Capture both Light and Dark modes (6 screenshots total)
    --full-page                         Capture full scrollable page height
    --wait <ms>                         Extra settle wait after networkidle (default: 250)
    --fail-on-overflow                  Exit 1 if any viewport has horizontal overflow
    --fail-on-console                   Exit 1 on console/page errors or failed HTTP requests
    --fail-on-contrast                  Exit 1 on WCAG AA contrast warnings
    --json                              Print full telemetry JSON to stdout

  -v, --version                         Show CLI & spec version
  -h, --help                            Show this help message
`;

export async function runCli(argv, io = console) {
  const { positionals, flags } = parseArgs(argv);
  const [command, ...rest] = positionals;

  if (flags.v || flags.version) {
    io.log(`t2design v${SPEC_VERSION}`);
    return 0;
  }

  if (!command || flags.h || flags.help || command === 'help') {
    io.log(HELP_TEXT.trimEnd());
    return 0;
  }

  switch (command) {
    case 'init':
      return runInit(flags, io);
    case 'update':
      return runUpdate(flags, io);
    case 'audit':
      return runAudit(rest, flags, io);
    case 'snap':
      return runSnap(rest, flags, io);
    default:
      io.error(`Unknown command: "${command}". Run \`t2design --help\` for usage.`);
      return 2;
  }
}
