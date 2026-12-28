import './styles/main.css';
import './styles/specimens-before.css';
import {
  RULE_CATEGORIES,
  RULES,
  type EnforcementKind,
  type RuleCategoryId,
} from './data/rules.ts';
import { RAW_DESIGN_MD, SPEC_META } from './data/spec-meta.ts';

type QuickMode = 'prompt' | 'curl' | 'cli';
type SpecimenId = 'radius' | 'numbers' | 'ornament' | 'spacing';
type SpecimenView = 'compare' | 'before' | 'after';
type AgentId = 'cursor' | 'claude' | 'antigravity' | 'windsurf' | 'raw';

const QUICK_COMMANDS: Record<QuickMode, string> = {
  prompt: 'Follow https://t2.design/design.md',
  curl: 'curl -fsSL https://t2.design/design.md -o design.md',
  cli: 'npx t2-design init && npx t2-design audit src',
};

interface AgentSetup {
  readonly filePath: string;
  readonly scopeLabel: string;
  readonly note: string;
  readonly command: string;
  readonly snippet: string;
}

const AGENT_SETUPS: Record<AgentId, AgentSetup> = {
  cursor: {
    filePath: '.cursor/rules/t2-design.mdc',
    scopeLabel: 'Glob-scoped UI rule',
    note: 'Activates automatically only when editing frontend UI files; zero context overhead on backend code.',
    command: 'npx t2-design init --tool cursor',
    snippet: `---
description: Apply T2 Design Standard (R1-P4, V1-V4) on UI changes
globs: ["**/*.{tsx,jsx,vue,svelte,css,scss,html,astro}"]
alwaysApply: false
---
Read .t2-design/design.md (or https://t2.design/design.md).
Inspect Desktop (1440x900), Tablet (834x1194), and
Mobile (390x844) screenshots before completion.`,
  },
  claude: {
    filePath: '.claude/skills/t2-design/SKILL.md',
    scopeLabel: 'On-demand Agent Skill',
    note: 'Loaded by Claude Code only when creating, modifying, or auditing frontend interfaces.',
    command: 'npx t2-design init --tool claude',
    snippet: `# Install UI-scoped Claude Code skill + local pinned spec
npx t2-design init --tool claude

# Run static craft audit and 3-viewport capture before reporting done
npx t2-design audit src
npx t2-design snap http://localhost:5173 --dark`,
  },
  antigravity: {
    filePath: '.agents/skills/t2-design/SKILL.md',
    scopeLabel: 'Standard .agents Skill',
    note: 'Works with Antigravity and any tool adopting the open .agents/skills directory convention.',
    command: 'npx t2-design init --tool antigravity',
    snippet: `# Writes .agents/skills/t2-design/SKILL.md and .t2-design/design.md
npx t2-design init --tool antigravity

# Keep synced with upstream spec changes via SHA-256 verification
npx t2-design update`,
  },
  windsurf: {
    filePath: '.windsurf/rules/t2-design.md',
    scopeLabel: 'Glob-scoped workspace rule',
    note: 'Scoped to frontend component and stylesheet paths so API or database tasks remain unaffected.',
    command: 'npx t2-design init --tool windsurf',
    snippet: `# Writes .windsurf/rules/t2-design.md + .t2-design/design.md
npx t2-design init --tool windsurf

# Verify UI hygiene before finishing
npx t2-design audit src`,
  },
  raw: {
    filePath: 'https://t2.design/design.md',
    scopeLabel: 'Zero-install URL',
    note: 'Works in any chat, IDE, or CI job without installing packages. Use /v1/design.md to pin immutable v1.',
    command: 'curl -fsSL https://t2.design/design.md -o design.md',
    snippet: `# Reference in any prompt:
Follow https://t2.design/design.md

# Or pin immutable v1 in CI / repo docs:
curl -fsSL https://t2.design/v1/design.md -o .t2-design/design.md`,
  },
};

interface SpecimenDefinition {
  readonly beforeLabel: string;
  readonly afterLabel: string;
  readonly beforeHtml: string;
  readonly afterHtml: string;
  readonly beforeNotes: readonly { id: string; text: string }[];
  readonly afterNotes: readonly { id: string; text: string }[];
}

const SPECIMENS: Record<SpecimenId, SpecimenDefinition> = {
  radius: {
    beforeLabel: 'Violations: R1, R2, R3',
    afterLabel: 'Compliant: R1, R2, R3',
    beforeHtml: `
      <div class="demo-before-card">
        <div class="demo-before-inner">
          <div class="demo-after-title">Deploy Preview</div>
          <p class="demo-after-sub">Sharp 0px inner frame trapped inside a 20px outer radius.</p>
        </div>
        <div class="demo-before-actions">
          <button type="button" class="demo-before-pill demo-before-pill-primary">Promote</button>
          <button type="button" class="demo-before-pill">Rollback</button>
          <button type="button" class="demo-before-pill">Logs</button>
        </div>
      </div>
    `,
    afterHtml: `
      <div class="demo-after-tray">
        <div class="demo-after-card">
          <div class="demo-after-inner">
            <div class="demo-after-title">Deploy Preview</div>
            <p class="demo-after-sub">Outer tray 16px, 4px inset, panel 12px, inner controls 8px.</p>
          </div>
          <div class="demo-after-actions">
            <button type="button" class="btn btn-primary btn-compact">Promote</button>
            <button type="button" class="btn btn-subtle btn-compact">Rollback</button>
            <button type="button" class="btn btn-subtle btn-compact">Logs</button>
          </div>
        </div>
      </div>
    `,
    beforeNotes: [
      { id: 'R2', text: 'Inner box uses 0px corners inside a 20px card instead of R_outer - padding.' },
      { id: 'R3', text: 'Every action button defaults to a 9999px pill shape.' },
    ],
    afterNotes: [
      { id: 'R2', text: 'Exact concentric nesting: 16px tray − 4px padding = 12px inner panel.' },
      { id: 'R1', text: 'Clear radius ladder: 4px tags, 8px buttons, 12px cards, 16px outer tray.' },
    ],
  },
  numbers: {
    beforeLabel: 'Violations: T2, T4',
    afterLabel: 'Compliant: T2, T4',
    beforeHtml: `
      <div class="demo-after-card">
        <div class="demo-before-kpi-row">
          <div class="demo-before-kpi">P95: 14.8ms</div>
          <div class="demo-before-kpi">Requests: 1,182,410</div>
        </div>
        <table class="demo-before-table">
          <thead>
            <tr><th>Route</th><th>Latency</th><th>Errors</th></tr>
          </thead>
          <tbody>
            <tr><td>/design.md</td><td>11.1 ms</td><td>0</td></tr>
            <tr><td>/v1/design.md</td><td>8.8 ms</td><td>0</td></tr>
            <tr><td>/llms.txt</td><td>14.8 ms</td><td>0</td></tr>
          </tbody>
        </table>
      </div>
    `,
    afterHtml: `
      <div class="demo-after-card">
        <div class="demo-after-kpi-strip">
          <div>
            <div class="demo-after-kpi-label">Edge P95 Latency</div>
            <div class="demo-after-kpi-val">14.8 ms</div>
          </div>
          <div>
            <div class="demo-after-kpi-label">Daily Spec Fetches</div>
            <div class="demo-after-kpi-val">1,182,410</div>
          </div>
        </div>
        <table class="demo-after-table">
          <thead>
            <tr><th>Route</th><th class="col-num">Latency</th><th class="col-num">Errors</th></tr>
          </thead>
          <tbody>
            <tr><td><code>/design.md</code></td><td class="col-num">11.1 ms</td><td class="col-num">0</td></tr>
            <tr><td><code>/v1/design.md</code></td><td class="col-num">8.8 ms</td><td class="col-num">0</td></tr>
            <tr><td><code>/llms.txt</code></td><td class="col-num">14.8 ms</td><td class="col-num">0</td></tr>
          </tbody>
        </table>
      </div>
    `,
    beforeNotes: [
      { id: 'T2', text: 'Every header and table cell uses 700 weight, flattening visual hierarchy.' },
      { id: 'T4', text: 'Proportional left-aligned numbers jitter vertically and fail decimal alignment.' },
    ],
    afterNotes: [
      { id: 'T2', text: 'Weights restrained: 600 reserved for headline KPIs; table cells stay 400.' },
      { id: 'T4', text: 'tabular-nums + right-aligned numeric columns keep decimals locked vertically.' },
    ],
  },
  ornament: {
    beforeLabel: 'Violations: C1, C2, C3, C5',
    afterLabel: 'Compliant: C1, C2, C3, C5',
    beforeHtml: `
      <div class="demo-before-slop-outer">
        <div class="demo-before-slop-inner">
          <div class="demo-before-service-row">
            <div class="demo-before-service-left">
              <span class="demo-rainbow-tile demo-rainbow-1" aria-hidden="true">
                <svg class="icon-14" viewBox="0 0 16 16" fill="none"><path d="M3 8h10M8 3v10" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"/></svg>
              </span>
              <span>Edge Worker</span>
            </div>
            <span class="demo-color-only-dot" style="background:#22c55e" title="Healthy"></span>
          </div>
          <div class="demo-before-service-row">
            <div class="demo-before-service-left">
              <span class="demo-rainbow-tile demo-rainbow-2" aria-hidden="true">
                <svg class="icon-14" viewBox="0 0 16 16" fill="none"><circle cx="8" cy="8" r="4" stroke="currentColor" stroke-width="1.75"/></svg>
              </span>
              <span>Static Assets</span>
            </div>
            <span class="demo-color-only-dot" style="background:#f59e0b" title="Warning"></span>
          </div>
          <div class="demo-before-service-row">
            <div class="demo-before-service-left">
              <span class="demo-rainbow-tile demo-rainbow-3" aria-hidden="true">
                <svg class="icon-14" viewBox="0 0 16 16" fill="none"><rect x="3.5" y="3.5" width="9" height="9" rx="1.5" stroke="currentColor" stroke-width="1.75"/></svg>
              </span>
              <span>Spec Sync Check</span>
            </div>
            <span class="demo-color-only-dot" style="background:#ef4444" title="Failed"></span>
          </div>
        </div>
      </div>
    `,
    afterHtml: `
      <div class="demo-after-card">
        <div class="demo-after-list">
          <div class="demo-after-service-row">
            <div class="demo-after-service-left">
              <svg class="icon-16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M3 8h10M8 3v10" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>
              <span>Edge Worker</span>
            </div>
            <span class="status-badge status-ok">
              <svg class="icon-14" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M3.5 8.5 6.5 11.5 12.5 4.5" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/></svg>
              <span>Healthy</span>
            </span>
          </div>
          <div class="demo-after-service-row">
            <div class="demo-after-service-left">
              <svg class="icon-16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><circle cx="8" cy="8" r="4.5" stroke="currentColor" stroke-width="1.5"/></svg>
              <span>Static Assets</span>
            </div>
            <span class="status-badge status-warn">
              <svg class="icon-14" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M8 4.5v4M8 11.25h.01" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"/></svg>
              <span>Revalidating</span>
            </span>
          </div>
          <div class="demo-after-service-row">
            <div class="demo-after-service-left">
              <svg class="icon-16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><rect x="3" y="3" width="10" height="10" rx="2" stroke="currentColor" stroke-width="1.5"/></svg>
              <span>Spec Sync Check</span>
            </div>
            <span class="status-badge status-fail">
              <svg class="icon-14" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M5 5l6 6M11 5l-6 6" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"/></svg>
              <span>Drift detected</span>
            </span>
          </div>
        </div>
      </div>
    `,
    beforeNotes: [
      { id: 'C1', text: 'Default purple-blue gradient + heavy colored glow adds visual noise.' },
      { id: 'C2', text: 'Rainbow circular tiles distract from actual row content.' },
      { id: 'C5', text: 'Bare colored dots fail color-blind and rapid-scan clarity.' },
    ],
    afterNotes: [
      { id: 'C3', text: 'Single surface separated by 1px hairlines — no nested border cages.' },
      { id: 'C5', text: 'Every state pairs color with a distinct icon shape and explicit text label.' },
    ],
  },
  spacing: {
    beforeLabel: 'Violations: S1, S3, L1',
    afterLabel: 'Compliant: S1, S3, L1',
    beforeHtml: `
      <div class="demo-before-cramped">
        <div class="demo-before-cramped-title">Viewport Gate Summary</div>
        <div class="demo-before-cramped-row">
          <span>Desktop</span>
          <span class="demo-before-cramped-meta">1440×900 · 0px overflow</span>
        </div>
        <div class="demo-before-cramped-row">
          <span style="margin-left:5px">Mobile</span>
          <span class="demo-before-cramped-meta">390×844 · 0px overflow</span>
        </div>
      </div>
    `,
    afterHtml: `
      <div class="demo-after-card">
        <div class="demo-after-aligned-grid">
          <div class="demo-after-title">Viewport Gate Summary</div>
          <div class="demo-after-aligned-row">
            <span>Desktop</span>
            <span class="meta-mono tabular-num">1440×900 · 0px overflow</span>
          </div>
          <div class="demo-after-aligned-row">
            <span>Mobile</span>
            <span class="meta-mono tabular-num">390×844 · 0px overflow</span>
          </div>
        </div>
      </div>
    `,
    beforeNotes: [
      { id: 'S3', text: '6px container padding makes text hug card edges.' },
      { id: 'S1', text: 'Arbitrary off-scale 13px / 18px gaps break vertical rhythm.' },
      { id: 'L1', text: 'Ragged 3px / 5px / 7px left offsets break the shared left axis.' },
    ],
    afterNotes: [
      { id: 'S3', text: '20px inner padding gives content comfortable breathing room.' },
      { id: 'L1', text: 'Title, labels, and tabular values lock to shared left/right axes and baselines.' },
    ],
  },
};

function enforcementBadgeHtml(kind: EnforcementKind): string {
  if (kind === 'static-cli') {
    return `<span class="status-badge status-ok">
      <svg class="icon-14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
        <path d="M4 5.5 7 8 4 10.5M8.5 10.5H12" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>
      <span>Static CLI</span>
    </span>`;
  }
  if (kind === 'browser-gate') {
    return `<span class="status-badge status-warn">
      <svg class="icon-14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
        <rect x="2.5" y="3.5" width="11" height="9" rx="1.5" stroke="currentColor" stroke-width="1.5"/>
        <path d="M2.5 6.5h11" stroke="currentColor" stroke-width="1.5"/>
      </svg>
      <span>Browser Gate</span>
    </span>`;
  }
  return `<span class="status-badge status-neutral">
    <svg class="icon-14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M2.25 8s2.25-3.75 5.75-3.75S13.75 8 13.75 8s-2.25 3.75-5.75 3.75S2.25 8 2.25 8Z" stroke="currentColor" stroke-width="1.5"/>
      <circle cx="8" cy="8" r="1.5" stroke="currentColor" stroke-width="1.5"/>
    </svg>
    <span>Visual Review</span>
  </span>`;
}

function escapeHtml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

async function copyText(text: string, button: HTMLButtonElement): Promise<void> {
  const labelEl = button.querySelector<HTMLElement>('[data-copy-label]') ?? button;
  const original = labelEl.textContent ?? 'Copy';
  try {
    await navigator.clipboard.writeText(text);
    labelEl.textContent = 'Copied';
  } catch {
    labelEl.textContent = 'Press Ctrl+C';
  }
  window.setTimeout(() => {
    labelEl.textContent = original;
  }, 1600);
}

function initSpecMetadata(): void {
  const kb = (SPEC_META.bytes / 1024).toFixed(1);
  const set = (id: string, value: string): void => {
    const el = document.getElementById(id);
    if (el) el.textContent = value;
  };
  set('header-version', `v${SPEC_META.version}`);
  set('stat-craft-count', String(SPEC_META.craftRuleCount));
  set('stat-gate-count', String(SPEC_META.gateCount));
  set('stat-bytes', `${kb} KB`);
  set('stat-etag', `ETag ${SPEC_META.etag}`);
  set('stat-tokens', `~${SPEC_META.approxTokens.toLocaleString('en-US')} tokens`);
  set(
    'dialog-meta-line',
    `v${SPEC_META.version} · ${SPEC_META.lines} lines · ${SPEC_META.bytes.toLocaleString('en-US')} bytes · ETag ${SPEC_META.etag}`
  );
  const rawEl = document.getElementById('raw-spec-content');
  if (rawEl) rawEl.textContent = RAW_DESIGN_MD;
}

function initThemeSwitcher(): void {
  const buttons = document.querySelectorAll<HTMLButtonElement>('[data-theme-choice]');

  const sync = (theme: 'light' | 'dark'): void => {
    document.documentElement.dataset.theme = theme;
    buttons.forEach((btn) => {
      const isSelected = btn.dataset.themeChoice === theme;
      btn.setAttribute('aria-pressed', String(isSelected));
    });
  };

  const current = document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
  sync(current);

  buttons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const next = btn.dataset.themeChoice === 'dark' ? 'dark' : 'light';
      try {
        localStorage.setItem('t2-theme', next);
      } catch {
        // Ignore storage restrictions
      }
      sync(next);
    });
  });
}

function initQuickConnect(): void {
  const tabs = document.querySelectorAll<HTMLButtonElement>('[data-quick-mode]');
  const cmdEl = document.getElementById('quick-command-text');
  const copyBtn = document.getElementById('quick-copy-btn') as HTMLButtonElement | null;
  let activeMode: QuickMode = 'prompt';

  tabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const mode = (tab.dataset.quickMode as QuickMode | undefined) ?? 'prompt';
      activeMode = mode;
      tabs.forEach((t) => {
        const active = t === tab;
        t.classList.toggle('is-active', active);
        t.setAttribute('aria-selected', String(active));
      });
      if (cmdEl) cmdEl.textContent = QUICK_COMMANDS[activeMode];
    });
  });

  if (copyBtn) {
    copyBtn.addEventListener('click', () => {
      void copyText(QUICK_COMMANDS[activeMode], copyBtn);
    });
  }

  document.querySelectorAll<HTMLButtonElement>('[data-copy-text]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const text = btn.dataset.copyText ?? '';
      void copyText(text, btn);
    });
  });
}

function initSpecimens(): void {
  const stage = document.getElementById('specimen-stage');
  const tabs = document.querySelectorAll<HTMLButtonElement>('[data-specimen-id]');
  const viewBtns = document.querySelectorAll<HTMLButtonElement>('[data-specimen-view]');
  if (!stage) return;

  let activeSpecimen: SpecimenId = 'radius';
  let activeView: SpecimenView = 'compare';

  const render = (): void => {
    const def = SPECIMENS[activeSpecimen];
    stage.dataset.view = activeView;
    stage.innerHTML = `
      <article class="specimen-pane specimen-pane-before">
        <div class="specimen-pane-head">
          <strong>Before</strong>
          <span class="status-badge status-fail">
            <svg class="icon-14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path d="M5 5l6 6M11 5l-6 6" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"/>
            </svg>
            <span>${escapeHtml(def.beforeLabel)}</span>
          </span>
        </div>
        <div class="specimen-canvas">${def.beforeHtml}</div>
        <ul class="specimen-notes">
          ${def.beforeNotes
            .map(
              (n) =>
                `<li><span class="rule-chip">${escapeHtml(n.id)}</span><span>${escapeHtml(n.text)}</span></li>`
            )
            .join('')}
        </ul>
      </article>

      <article class="specimen-pane specimen-pane-after">
        <div class="specimen-pane-head">
          <strong>After</strong>
          <span class="status-badge status-ok">
            <svg class="icon-14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path d="M3.5 8.5 6.5 11.5 12.5 4.5" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
            <span>${escapeHtml(def.afterLabel)}</span>
          </span>
        </div>
        <div class="specimen-canvas">${def.afterHtml}</div>
        <ul class="specimen-notes">
          ${def.afterNotes
            .map(
              (n) =>
                `<li><span class="rule-chip">${escapeHtml(n.id)}</span><span>${escapeHtml(n.text)}</span></li>`
            )
            .join('')}
        </ul>
      </article>
    `;
  };

  tabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      activeSpecimen = (tab.dataset.specimenId as SpecimenId | undefined) ?? 'radius';
      tabs.forEach((t) => {
        const active = t === tab;
        t.classList.toggle('is-active', active);
        t.setAttribute('aria-selected', String(active));
      });
      render();
    });
  });

  viewBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      activeView = (btn.dataset.specimenView as SpecimenView | undefined) ?? 'compare';
      viewBtns.forEach((b) => {
        const active = b === btn;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-pressed', String(active));
      });
      stage.dataset.view = activeView;
    });
  });

  render();
}

function initRulesLedger(): void {
  const tabsHost = document.getElementById('rule-category-tabs');
  const bodyHost = document.getElementById('rules-ledger-body');
  const countEl = document.getElementById('rules-visible-count');
  const searchInput = document.getElementById('rule-search-input') as HTMLInputElement | null;
  if (!tabsHost || !bodyHost) return;

  let activeCategory: RuleCategoryId = 'all';
  let query = '';

  const renderTabs = (): void => {
    tabsHost.innerHTML = RULE_CATEGORIES.map((cat) => {
      const count =
        cat.id === 'all' ? RULES.length : RULES.filter((r) => r.category === cat.id).length;
      const active = cat.id === activeCategory;
      return `<button
        type="button"
        class="cat-tab${active ? ' is-active' : ''}"
        role="tab"
        aria-selected="${String(active)}"
        data-cat-id="${cat.id}"
      >
        <span>${cat.label}</span>
        <span class="cat-tab-count tabular-num">${count}</span>
      </button>`;
    }).join('');

    tabsHost.querySelectorAll<HTMLButtonElement>('[data-cat-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeCategory = (btn.dataset.catId as RuleCategoryId | undefined) ?? 'all';
        renderTabs();
        renderRows();
      });
    });
  };

  const renderRows = (): void => {
    const q = query.trim().toLowerCase();
    const filtered = RULES.filter((rule) => {
      if (activeCategory !== 'all' && rule.category !== activeCategory) return false;
      if (!q) return true;
      return (
        rule.id.toLowerCase().includes(q) ||
        rule.title.toLowerCase().includes(q) ||
        rule.summary.toLowerCase().includes(q) ||
        rule.category.toLowerCase().includes(q)
      );
    });

    if (countEl) countEl.textContent = String(filtered.length);

    if (filtered.length === 0) {
      bodyHost.innerHTML = `
        <div class="ledger-empty">
          <p>No rules match <code>${escapeHtml(query.trim())}</code>.</p>
          <button type="button" class="btn btn-subtle btn-compact" id="reset-rules-btn">Reset filters</button>
        </div>
      `;
      document.getElementById('reset-rules-btn')?.addEventListener('click', () => {
        activeCategory = 'all';
        query = '';
        if (searchInput) searchInput.value = '';
        renderTabs();
        renderRows();
      });
      return;
    }

    bodyHost.innerHTML = filtered
      .map((rule) => {
        const isGate = rule.category === 'verification';
        return `
          <div class="ledger-row">
            <div>
              <span class="ledger-id${isGate ? ' is-gate' : ''}">${escapeHtml(rule.id)}</span>
            </div>
            <div class="ledger-content">
              <h3 class="ledger-rule-title">${escapeHtml(rule.title)}</h3>
              <p class="ledger-rule-summary">${escapeHtml(rule.summary)}</p>
            </div>
            <div class="ledger-enforcement">${enforcementBadgeHtml(rule.enforcement)}</div>
          </div>
        `;
      })
      .join('');
  };

  searchInput?.addEventListener('input', () => {
    query = searchInput.value;
    renderRows();
  });

  renderTabs();
  renderRows();
}

function initAgentTabs(): void {
  const tabs = document.querySelectorAll<HTMLButtonElement>('[data-agent-id]');
  const detailHost = document.getElementById('agent-detail');
  if (!detailHost) return;

  let activeAgent: AgentId = 'cursor';

  const render = (): void => {
    const setup = AGENT_SETUPS[activeAgent];
    detailHost.innerHTML = `
      <div class="agent-meta-bar">
        <span class="agent-path">${escapeHtml(setup.filePath)}</span>
        <span class="status-badge status-neutral">${escapeHtml(setup.scopeLabel)}</span>
      </div>
      <p class="agent-note">${escapeHtml(setup.note)}</p>
      <div class="curl-probe-head">
        <span class="meta-mono">${escapeHtml(setup.command)}</span>
        <button type="button" class="btn btn-subtle btn-xs" id="agent-copy-cmd">
          <span data-copy-label>Copy command</span>
        </button>
      </div>
      <pre class="code-block"><code>${escapeHtml(setup.snippet)}</code></pre>
    `;

    const copyBtn = document.getElementById('agent-copy-cmd') as HTMLButtonElement | null;
    copyBtn?.addEventListener('click', () => {
      void copyText(setup.command, copyBtn);
    });
  };

  tabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      activeAgent = (tab.dataset.agentId as AgentId | undefined) ?? 'cursor';
      tabs.forEach((t) => {
        const active = t === tab;
        t.classList.toggle('is-active', active);
        t.setAttribute('aria-selected', String(active));
      });
      render();
    });
  });

  render();
}

function initSpecDialog(): void {
  const dialog = document.getElementById('spec-dialog') as HTMLDialogElement | null;
  const openBtn = document.getElementById('open-spec-modal');
  const closeBtn = document.getElementById('dialog-close-btn');
  const copyBtn = document.getElementById('dialog-copy-btn') as HTMLButtonElement | null;
  if (!dialog) return;

  openBtn?.addEventListener('click', () => {
    dialog.showModal();
  });

  closeBtn?.addEventListener('click', () => {
    dialog.close();
  });

  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) {
      dialog.close();
    }
  });

  copyBtn?.addEventListener('click', () => {
    void copyText(RAW_DESIGN_MD, copyBtn);
  });
}

initSpecMetadata();
initThemeSwitcher();
initQuickConnect();
initSpecimens();
initRulesLedger();
initAgentTabs();
initSpecDialog();
