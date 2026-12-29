# t2design

Zero-dependency CLI for the [T2 Design Standard](https://t2.design) — universal UI craft, micro-motion & UX rules (`R1`–`X4`) and mandatory multi-viewport browser verification (`V1`–`V4`) for coding agents.

Pair `t2.design` with any repository's own brand tokens (`DESIGN.md`, palette, typography) to remove agent-slop styling and enforce radius concentricity, strict spacing, tuned typography, restrained micro-motion, resilient UX states, accessibility, and real screenshot verification without overriding brand identity.

## Quick Skill Install (30+ Coding Agents)

Install the self-contained `t2design` Agent Skill directly via `.well-known` discovery:

```bash
npx skills add https://t2.design
```

Works with Claude Code, Cursor, Antigravity, Codex, Windsurf, and other Agent Skills–compatible tools.

## CLI Usage

Requires Node.js `>= 20`. No runtime dependencies required.

### `t2design init`

Install a local specification snapshot (`.t2design/design.md`) plus UI-scoped agent skills, plugins, or rules:

```bash
# Auto-detect installed agent directories (.cursor, .claude, .agents, .windsurf; defaults to .agents)
npx t2design init

# Install all supported targets
npx t2design init --tool all

# Install for a specific tool (cursor | claude | antigravity | agents | windsurf)
npx t2design init --tool claude

# Install a full Antigravity plugin bundle at .agents/plugins/t2design/
npx t2design init --tool antigravity --plugin
```

What `init` installs:
- **Local spec snapshot**: `.t2design/design.md`
- **Self-contained Skill bundles** (`claude` → `.claude/skills/t2design/`, `antigravity` / `agents` → `.agents/skills/t2design/`):
  - `SKILL.md`
  - `references/design.md`
  - `scripts/audit.mjs` (offline zero-dependency auditor)
- **Antigravity Plugin** (`--tool antigravity --plugin` → `.agents/plugins/t2design/`):
  - `plugin.json`, `assets/logo.svg`, and `skills/t2design/{SKILL.md,references/design.md,scripts/audit.mjs}`
- **UI-scoped IDE rules**: `.cursor/rules/t2design.mdc` (`alwaysApply: false`, UI file globs) and `.windsurf/rules/t2design.md`

### `t2design update`

Sync `.t2design/design.md` and every installed skill bundle, plugin, and IDE rule with `https://t2.design`:

```bash
# Fetch latest canonical spec & skill from https://t2.design
npx t2design update

# Sync offline from the CLI's bundled specification
npx t2design update --offline
```

### `t2design audit`

Run a fast static UI craft, motion & UX audit mapped to T2 rule IDs (`R3`, `S1`, `T4`, `C1`, `C4`, `P3`, `P4`, `M1`, `M2`, `M3`, `X1`):

```bash
npx t2design audit src
npx t2design audit src index.html --strict
npx t2design audit src --format json
```

Supports inline suppressions (`/* t2-ignore-next-line S1 */` or `/* t2-ignore-file */`) when a deliberate exception is required.

### `t2design snap`

Capture real browser screenshots and DOM telemetry across all three `V1`–`V4` viewport classes — Desktop (`1440×900`), Tablet (`834×1194`), and Mobile (`390×844`) — in Light and Dark modes:

```bash
npx t2design snap http://localhost:5173 --dark
npx t2design snap http://localhost:5173 --dark --fail-on-overflow --fail-on-console
```

Options: `--out <dir>` (default `.t2-snap`), `--dark`, `--full-page`, `--wait <ms>`, `--fail-on-overflow`, `--fail-on-console`, `--fail-on-contrast`, `--json`.

> Note: `snap` uses `playwright` or `playwright-core` from your workspace (`npm i -D playwright && npx playwright install chromium`).

## Links

- Website & Visual Guide: [https://t2.design](https://t2.design)
- Canonical Spec: [https://t2.design/design.md](https://t2.design/design.md)
- Well-Known Skill Discovery: [https://t2.design/.well-known/skills/index.json](https://t2.design/.well-known/skills/index.json)
- Source Repository: [https://github.com/twodeisgn/Officialsite](https://github.com/twodeisgn/Officialsite)

## License

MIT
