# T2 Design Standard — Antigravity Plugin

Native Antigravity plugin bundle for the [T2 Design Standard](https://t2.design) (`R1`–`P4` universal UI craft rules + `V1`–`V4` mandatory 3-viewport browser visual verification).

## Bundle Contents

```text
plugins/antigravity/
├── plugin.json                            # Antigravity plugin manifest
├── assets/logo.svg                        # Plugin icon
└── skills/t2-design/
    ├── SKILL.md                           # UI-scoped skill trigger & workflow
    ├── references/design.md               # Offline canonical T2 specification
    └── scripts/audit.mjs                  # Zero-dependency static UI craft auditor
```

## Installation

Install into any workspace with the T2 Design CLI:

```bash
npx t2-design init --tool antigravity --plugin
```

Or install the standalone skill across 30+ coding agents (including Antigravity):

```bash
npx skills add https://t2.design
```

You can also copy this directory into `.agents/plugins/t2-design/` (workspace scope) or `~/.gemini/config/plugins/t2-design/` (global scope).

## Offline Static Audit

```bash
node .agents/plugins/t2-design/skills/t2-design/scripts/audit.mjs src --strict
```
