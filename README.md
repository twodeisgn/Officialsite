# T2 Design Standard (`t2.design`)

Universal UI craft specification (`R1`–`P4`) and mandatory multi-viewport browser verification contract (`V1`–`V4`) for coding agents.

Pair `t2.design/design.md` with any project's own brand tokens (`DESIGN.md`, palette, typeface) to enforce geometry, spacing, restraint, accessibility, and real screenshot proof without overriding brand identity.

## Repository Structure

```text
.
├── spec/
│   └── design.md          # Single Source of Truth (v1.0.0, English)
├── skill/
│   └── SKILL.md           # UI-scoped Agent Skill wrapper
├── scripts/
│   └── sync-spec.mjs      # Syncs spec/ & skill/ into apps/web and packages/cli
├── apps/web/              # Cloudflare Workers + Vite site for https://t2.design
│   ├── worker/index.ts    # Edge content negotiation (/), /design.md, /v1/design.md, /skill.md, /llms.txt
│   └── src/               # Interactive craft specimens, searchable 29-rule ledger, integration guide
└── packages/cli/          # `t2-design` CLI (init, update, audit, snap)
```

## Machine-First HTTP Endpoints (`apps/web`)

| Route | Content-Type | Behavior |
| --- | --- | --- |
| `/design.md` | `text/markdown; charset=utf-8` | Latest specification with `ETag`, `304`, `X-T2-Design-Version`, `X-T2-Design-SHA256` |
| `/v1/design.md` | `text/markdown; charset=utf-8` | Pinned immutable v1 specification (`Cache-Control: public, max-age=31536000, immutable`) |
| `/skill.md` | `text/markdown; charset=utf-8` | UI-scoped Agent Skill (`SKILL.md`) |
| `/llms.txt` | `text/plain; charset=utf-8` | Machine discovery index |
| `/` | Content-negotiated | HTML interactive site for browsers; concise Markdown quickstart for `Accept: text/markdown` or `curl` |

## Development

```bash
npm install
npm run sync          # Sync spec/design.md & skill/SKILL.md to web and CLI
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

## CLI Usage (`packages/cli`)

```bash
# Install UI-scoped adapters (Cursor, Claude Code, Antigravity/.agents, Windsurf) + local spec snapshot
npx t2-design init

# Sync local spec & adapters with https://t2.design/design.md
npx t2-design update

# Run static craft audit mapped to T2 rule IDs (R3, S1, T4, C1, C4, P3, P4)
npx t2-design audit src

# Capture Desktop (1440x900), Tablet (834x1194), Mobile (390x844) + DOM telemetry JSON
npx t2-design snap http://localhost:5173 --dark
```
