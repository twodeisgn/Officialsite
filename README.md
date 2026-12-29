# T2 Design Standard (`t2.design`)

Universal UI craft, micro-motion, and UX specification (`R1`–`X4`) plus mandatory multi-viewport browser verification contract (`V1`–`V4`) for coding agents.

Pair `t2.design/design.md` with any project's own brand tokens (`DESIGN.md`, palette, typeface) to eliminate agent-slop styling and enforce geometry, spacing, tuned typography, restrained micro-motion, complete UX states, accessibility, and real screenshot proof without overriding brand identity.

## Quick Install

### Universal Agent Skill (30+ Coding Agents)

Discoverable natively via `https://t2.design/.well-known/skills/index.json` (self-contained with `SKILL.md`, `references/design.md`, and standalone `scripts/audit.mjs`):

```bash
npx skills add https://t2.design
```

### Claude Code Plugin Marketplace

Install directly inside Claude Code using the repository's `.claude-plugin/` marketplace manifest:

```text
/plugin marketplace add twodeisgn/Officialsite
/plugin install t2design@t2design
```

### Antigravity Plugin

Install the native Antigravity plugin bundle (`.agents/plugins/t2design/` — also mirrored in [`plugins/antigravity/`](./plugins/antigravity/)):

```bash
npx t2design init --tool antigravity --plugin
```

### T2 CLI (`t2design`)

```bash
# Install UI-scoped skills/rules (Cursor, Claude Code, Antigravity/.agents, Windsurf) + local spec snapshot
npx t2design init

# Sync local spec, skills & plugins with https://t2.design
npx t2design update

# Run static craft audit mapped to T2 rule IDs (R3, S1, T4, C1, C4, P3, P4, M1-M3, X1)
npx t2design audit src

# Capture Desktop (1440x900), Tablet (834x1194), Mobile (390x844) + DOM telemetry JSON
npx t2design snap http://localhost:5173 --dark
```

## Repository Structure

```text
.
├── spec/
│   └── design.md               # Single Source of Truth (v1.1.0, English)
├── skills/
│   └── t2design/              # Self-contained Agent Skill (SKILL.md, references/design.md, scripts/audit.mjs)
├── .claude-plugin/             # Claude Code Plugin & Marketplace manifests (plugin.json, marketplace.json)
├── plugins/
│   └── antigravity/            # Native Antigravity Plugin bundle (plugin.json, assets/logo.svg, skills/t2design/)
├── scripts/
│   └── sync-spec.mjs           # Syncs spec/ & skills/ into apps/web, packages/cli, and plugins/antigravity
├── apps/web/                   # Cloudflare Workers + Vite site for https://t2.design
│   ├── worker/index.ts         # Edge content negotiation (/), /.well-known/skills/*, /design.md, /v1/design.md, /skill.md, /llms.txt
│   └── src/                    # Interactive craft & UX lab, 5-language UI (EN/DE/JA/AR/ZH), 36-rule ledger, quickstart guide
└── packages/cli/               # `t2design` npm CLI (init, update, audit, snap)
```

## Machine-First HTTP Endpoints (`apps/web`)

| Route | Content-Type | Behavior |
| --- | --- | --- |
| `/.well-known/skills/index.json` | `application/json; charset=utf-8` | Standard Agent Skills discovery index for `npx skills add https://t2.design` |
| `/.well-known/agent-skills/index.json` | `application/json; charset=utf-8` | Agent Skills Discovery RFC index with SHA-256 digest |
| `/.well-known/skills/t2design/SKILL.md` | `text/markdown; charset=utf-8` | Self-contained Skill entry point |
| `/.well-known/skills/t2design/references/design.md` | `text/markdown; charset=utf-8` | Bundled specification reference |
| `/.well-known/skills/t2design/scripts/audit.mjs` | `text/javascript; charset=utf-8` | Standalone zero-dependency static auditor |
| `/design.md` | `text/markdown; charset=utf-8` | Latest specification with `ETag`, `304`, `X-T2-Design-Version`, `X-T2-Design-SHA256` |
| `/v1/design.md` | `text/markdown; charset=utf-8` | Pinned immutable v1 specification (`Cache-Control: public, max-age=31536000, immutable`) |
| `/skill.md` | `text/markdown; charset=utf-8` | UI-scoped Agent Skill (`SKILL.md`) |
| `/llms.txt` | `text/plain; charset=utf-8` | Machine discovery index |
| `/` | Content-negotiated | HTML interactive site for browsers; concise Markdown quickstart for `Accept: text/markdown` or `curl` |

## Development

```bash
npm install
npm run sync          # Sync spec/design.md & skills/t2design/ to web, CLI, and Antigravity plugin
npm run build         # Sync + Vite production build
npm run typecheck     # TypeScript strict check (app + Worker)
npm run test          # Sync check + CLI tests + Worker tests
npm run audit:self    # Run T2 static craft audit on apps/web itself
```

### Local Cloudflare Worker Preview & Deploy

```bash
npm run dev:worker       # Serve built site + Worker routes locally via Wrangler
npm run deploy:dry-run   # Validate Cloudflare Worker bundle without publishing
npm run deploy           # Deploy to Cloudflare Workers
```
