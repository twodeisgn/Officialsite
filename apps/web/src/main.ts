import './styles/main.css';
import './styles/specimens-before.css';
import {
  RULE_CATEGORIES,
  RULES,
  type EnforcementKind,
  type RuleCategoryId,
} from './data/rules.ts';
import { RAW_DESIGN_MD, SPEC_META } from './data/spec-meta.ts';

type QuickMode = 'skill' | 'cli' | 'prompt' | 'curl';
type SpecimenId = 'radius' | 'numbers' | 'ornament' | 'spacing';
type SpecimenView = 'compare' | 'before' | 'after';
type AgentId = 'skills' | 'cursor' | 'claude' | 'antigravity' | 'cli';
type DialogTab = 'rules' | 'raw';

const QUICK_COMMANDS: Record<QuickMode, string> = {
  skill: 'npx skills add https://t2.design',
  cli: 'npx t2design init && npx t2design audit src',
  prompt: 'Follow https://t2.design/design.md',
  curl: 'curl -fsSL https://t2.design/design.md -o design.md',
};

interface AgentDockCommand {
  readonly path: string;
  readonly scope: string;
  readonly command: string;
}

interface AgentDockConfig {
  readonly items: readonly AgentDockCommand[];
}

const AGENT_DOCK: Record<AgentId, AgentDockConfig> = {
  skills: {
    items: [
      {
        path: '30+ agents · .well-known',
        scope: 'Skill bundle',
        command: 'npx skills add https://t2.design',
      },
    ],
  },
  cursor: {
    items: [
      {
        path: '.cursor/rules/t2design.mdc',
        scope: 'UI globs only',
        command: 'npx t2design init --tool cursor',
      },
    ],
  },
  claude: {
    items: [
      {
        path: '.claude/skills/t2design/SKILL.md',
        scope: 'Skill',
        command: 'npx t2design init --tool claude',
      },
      {
        path: 'Claude Plugin Marketplace',
        scope: 'Plugin',
        command: '/plugin marketplace add twodeisgn/Officialsite',
      },
    ],
  },
  antigravity: {
    items: [
      {
        path: '.agents/skills/t2design/SKILL.md',
        scope: '.agents Skill',
        command: 'npx t2design init --tool antigravity',
      },
    ],
  },
  cli: {
    items: [
      {
        path: 'Static audit + 3-viewport snap',
        scope: 'V1–V4 CLI',
        command: 'npx t2design audit src && npx t2design snap <url> --dark',
      },
    ],
  },
};

interface SpecimenDefinition {
  readonly beforeLabel: string;
  readonly afterLabel: string;
  readonly beforeHtml: string;
  readonly afterHtml: string;
  readonly beforeChips: readonly { id: string; label: string }[];
  readonly afterChips: readonly { id: string; label: string }[];
}

const SPECIMENS: Record<SpecimenId, SpecimenDefinition> = {
  radius: {
    beforeLabel: 'R1, R2, R3',
    afterLabel: 'Concentric',
    beforeHtml: `
      <div class="demo-before-card">
        <div class="demo-before-inner">
          <div class="demo-after-title">Deploy Preview</div>
          <p class="demo-after-sub">0px inner frame inside 20px card.</p>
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
            <p class="demo-after-sub">16px tray · 4px pad · 12px card · 8px controls.</p>
          </div>
          <div class="demo-after-actions">
            <button type="button" class="btn btn-primary btn-compact">Promote</button>
            <button type="button" class="btn btn-subtle btn-compact">Rollback</button>
            <button type="button" class="btn btn-subtle btn-compact">Logs</button>
          </div>
        </div>
      </div>
    `,
    beforeChips: [
      { id: 'R2', label: '0px inner mismatch' },
      { id: 'R3', label: 'Universal 9999px pills' },
    ],
    afterChips: [
      { id: 'R2', label: '16 − 4 = 12px' },
      { id: 'R1', label: '4 / 8 / 12 / 16px ladder' },
    ],
  },
  numbers: {
    beforeLabel: 'T2, T4',
    afterLabel: 'Tabular',
    beforeHtml: `
      <div class="demo-after-card">
        <div class="demo-before-kpi-row">
          <div class="demo-before-kpi">P95: 14.8ms</div>
          <div class="demo-before-kpi">Hits: 1,182,410</div>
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
            <div class="demo-after-kpi-label">Edge P95</div>
            <div class="demo-after-kpi-val">14.8 ms</div>
          </div>
          <div>
            <div class="demo-after-kpi-label">Daily Fetches</div>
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
    beforeChips: [
      { id: 'T2', label: 'Bold everywhere (700)' },
      { id: 'T4', label: 'Left proportional digits' },
    ],
    afterChips: [
      { id: 'T2', label: '600 focal / 400 rows' },
      { id: 'T4', label: 'Right tabular-nums' },
    ],
  },
  ornament: {
    beforeLabel: 'C1–C5',
    afterLabel: 'Quiet Hairlines',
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
              <span>Spec Sync</span>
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
              <span>Syncing</span>
            </span>
          </div>
          <div class="demo-after-service-row">
            <div class="demo-after-service-left">
              <svg class="icon-16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><rect x="3" y="3" width="10" height="10" rx="2" stroke="currentColor" stroke-width="1.5"/></svg>
              <span>Spec Sync</span>
            </div>
            <span class="status-badge status-fail">
              <svg class="icon-14" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M5 5l6 6M11 5l-6 6" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"/></svg>
              <span>Drift</span>
            </span>
          </div>
        </div>
      </div>
    `,
    beforeChips: [
      { id: 'C1', label: 'Purple glow' },
      { id: 'C2', label: 'Rainbow tiles' },
      { id: 'C5', label: 'Color-only dots' },
    ],
    afterChips: [
      { id: 'C3', label: '1px hairlines' },
      { id: 'C5', label: 'Icon + text labels' },
    ],
  },
  spacing: {
    beforeLabel: 'S1, S3, L1',
    afterLabel: '4px Grid',
    beforeHtml: `
      <div class="demo-before-cramped">
        <div class="demo-before-cramped-title">Viewport Gate</div>
        <div class="demo-before-cramped-row">
          <span>Desktop</span>
          <span class="demo-before-cramped-meta">1440×900 · 0px</span>
        </div>
        <div class="demo-before-cramped-row">
          <span style="margin-left:5px">Mobile</span>
          <span class="demo-before-cramped-meta">390×844 · 0px</span>
        </div>
      </div>
    `,
    afterHtml: `
      <div class="demo-after-card">
        <div class="demo-after-aligned-grid">
          <div class="demo-after-title">Viewport Gate</div>
          <div class="demo-after-aligned-row">
            <span>Desktop</span>
            <span class="meta-mono tabular-num">1440×900 · 0px</span>
          </div>
          <div class="demo-after-aligned-row">
            <span>Mobile</span>
            <span class="meta-mono tabular-num">390×844 · 0px</span>
          </div>
        </div>
      </div>
    `,
    beforeChips: [
      { id: 'S3', label: '6px edge hug' },
      { id: 'S1', label: '13px / 18px gaps' },
      { id: 'L1', label: 'Ragged left axis' },
    ],
    afterChips: [
      { id: 'S3', label: '20px inner pad' },
      { id: 'L1', label: 'Locked baselines' },
    ],
  },
};

function escapeHtml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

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
  set('footer-meta', `v${SPEC_META.version} · ETag ${SPEC_META.etag}`);
  set(
    'dialog-meta-line',
    `v${SPEC_META.version} · ${SPEC_META.lines} lines · ${SPEC_META.bytes.toLocaleString('en-US')} bytes · ~${SPEC_META.approxTokens.toLocaleString('en-US')} tokens`
  );
  const rawEl = document.getElementById('raw-spec-content');
  if (rawEl) rawEl.textContent = RAW_DESIGN_MD;
}

function initThemeSwitcher(): void {
  const buttons = document.querySelectorAll<HTMLButtonElement>('[data-theme-choice]');

  const sync = (theme: 'light' | 'dark'): void => {
    document.documentElement.dataset.theme = theme;
    buttons.forEach((btn) => {
      btn.setAttribute('aria-pressed', String(btn.dataset.themeChoice === theme));
    });
  };

  sync(document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light');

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
  let activeMode: QuickMode = 'skill';

  tabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      activeMode = (tab.dataset.quickMode as QuickMode | undefined) ?? 'skill';
      tabs.forEach((t) => {
        const active = t === tab;
        t.classList.toggle('is-active', active);
        t.setAttribute('aria-selected', String(active));
      });
      if (cmdEl) cmdEl.textContent = QUICK_COMMANDS[activeMode];
    });
  });

  copyBtn?.addEventListener('click', () => {
    void copyText(QUICK_COMMANDS[activeMode], copyBtn);
  });
}

function initSpecimens(openRuleInspector: (opts: { tab?: DialogTab; category?: RuleCategoryId; ruleId?: string }) => void): void {
  const stage = document.getElementById('specimen-stage');
  const tabs = document.querySelectorAll<HTMLButtonElement>('[data-specimen-id]');
  const viewBtns = document.querySelectorAll<HTMLButtonElement>('[data-specimen-view]');
  const gridBtn = document.getElementById('grid-overlay-toggle');
  if (!stage) return;

  let activeSpecimen: SpecimenId = 'radius';
  let activeView: SpecimenView = 'compare';
  let showGrid = false;

  const render = (): void => {
    const def = SPECIMENS[activeSpecimen];
    stage.dataset.view = activeView;
    stage.dataset.grid = showGrid ? 'on' : 'off';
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
        <div class="specimen-callouts">
          ${def.beforeChips
            .map(
              (c) =>
                `<span class="callout-pill"><button type="button" class="rule-chip-btn" data-specimen-rule="${escapeHtml(c.id)}">${escapeHtml(c.id)}</button><span>${escapeHtml(c.label)}</span></span>`
            )
            .join('')}
        </div>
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
        <div class="specimen-callouts">
          ${def.afterChips
            .map(
              (c) =>
                `<span class="callout-pill"><button type="button" class="rule-chip-btn" data-specimen-rule="${escapeHtml(c.id)}">${escapeHtml(c.id)}</button><span>${escapeHtml(c.label)}</span></span>`
            )
            .join('')}
        </div>
      </article>
    `;

    stage.querySelectorAll<HTMLButtonElement>('[data-specimen-rule]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const ruleId = btn.dataset.specimenRule;
        if (ruleId) openRuleInspector({ tab: 'rules', category: 'all', ruleId });
      });
    });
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

  gridBtn?.addEventListener('click', () => {
    showGrid = !showGrid;
    gridBtn.setAttribute('aria-pressed', String(showGrid));
    stage.dataset.grid = showGrid ? 'on' : 'off';
  });

  render();
}

function initAgentDock(): void {
  const tabs = document.querySelectorAll<HTMLButtonElement>('[data-agent-id]');
  const detailHost = document.getElementById('agent-detail');
  if (!detailHost) return;

  let activeAgent: AgentId = 'skills';

  const render = (): void => {
    const cfg = AGENT_DOCK[activeAgent];
    detailHost.innerHTML = `
      <div class="dock-command-stack">
        ${cfg.items
          .map(
            (item, idx) => `
          <div class="dock-command-item">
            <div class="dock-cmd-meta">
              <span class="dock-path">${escapeHtml(item.path)}</span>
              <span class="status-badge status-neutral">${escapeHtml(item.scope)}</span>
            </div>
            <div class="command-bar">
              <code class="command-text">${escapeHtml(item.command)}</code>
              <button type="button" class="btn btn-primary btn-copy" data-dock-copy-index="${idx}">
                <span data-copy-label>Copy</span>
              </button>
            </div>
          </div>
        `
          )
          .join('')}
      </div>
    `;
    detailHost.querySelectorAll<HTMLButtonElement>('[data-dock-copy-index]').forEach((copyBtn) => {
      copyBtn.addEventListener('click', () => {
        const idx = Number.parseInt(copyBtn.dataset.dockCopyIndex ?? '0', 10);
        const target = cfg.items[idx];
        if (target) {
          void copyText(target.command, copyBtn);
        }
      });
    });
  };

  tabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      activeAgent = (tab.dataset.agentId as AgentId | undefined) ?? 'skills';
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

function initInspectorDialog(): (opts: {
  tab?: DialogTab;
  category?: RuleCategoryId;
  ruleId?: string;
}) => void {
  const dialog = document.getElementById('spec-dialog') as HTMLDialogElement | null;
  const closeBtn = document.getElementById('dialog-close-btn');
  const copyBtn = document.getElementById('dialog-copy-btn') as HTMLButtonElement | null;
  const dialogTabs = document.querySelectorAll<HTMLButtonElement>('[data-dialog-tab]');
  const rulesPanel = document.getElementById('dialog-panel-rules');
  const rawPanel = document.getElementById('dialog-panel-raw');
  const tabsHost = document.getElementById('rule-category-tabs');
  const bodyHost = document.getElementById('rules-ledger-body');
  const countEl = document.getElementById('rules-visible-count');
  const searchInput = document.getElementById('rule-search-input') as HTMLInputElement | null;

  let activeTab: DialogTab = 'rules';
  let activeCategory: RuleCategoryId = 'all';
  let query = '';
  let highlightedRuleId: string | null = null;

  const syncDialogTabs = (): void => {
    dialogTabs.forEach((btn) => {
      const active = btn.dataset.dialogTab === activeTab;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', String(active));
    });
    rulesPanel?.classList.toggle('is-hidden', activeTab !== 'rules');
    rawPanel?.classList.toggle('is-hidden', activeTab !== 'raw');
  };

  const renderCategoryTabs = (): void => {
    if (!tabsHost) return;
    tabsHost.innerHTML = RULE_CATEGORIES.map((cat) => {
      const active = cat.id === activeCategory;
      return `<button
        type="button"
        class="cat-tab${active ? ' is-active' : ''}"
        role="tab"
        aria-selected="${String(active)}"
        data-cat-id="${cat.id}"
      >${cat.label}</button>`;
    }).join('');

    tabsHost.querySelectorAll<HTMLButtonElement>('[data-cat-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeCategory = (btn.dataset.catId as RuleCategoryId | undefined) ?? 'all';
        highlightedRuleId = null;
        renderCategoryTabs();
        renderRows();
      });
    });
  };

  const renderRows = (): void => {
    if (!bodyHost) return;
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
        highlightedRuleId = null;
        if (searchInput) searchInput.value = '';
        renderCategoryTabs();
        renderRows();
      });
      return;
    }

    bodyHost.innerHTML = filtered
      .map((rule) => {
        const isGate = rule.category === 'verification';
        const isHit = highlightedRuleId === rule.id;
        return `
          <div class="ledger-row${isHit ? ' is-highlighted' : ''}" data-rule-row="${escapeHtml(rule.id)}">
            <div>
              <span class="ledger-id${isGate ? ' is-gate' : ''}">${escapeHtml(rule.id)}</span>
            </div>
            <div>
              <h3 class="ledger-rule-title">${escapeHtml(rule.title)}</h3>
              <p class="ledger-rule-summary">${escapeHtml(rule.summary)}</p>
            </div>
            <div class="ledger-enforcement">${enforcementBadgeHtml(rule.enforcement)}</div>
          </div>
        `;
      })
      .join('');
  };

  const openInspector = (opts: {
    tab?: DialogTab;
    category?: RuleCategoryId;
    ruleId?: string;
  }): void => {
    activeTab = opts.tab ?? 'rules';
    if (opts.category !== undefined) activeCategory = opts.category;
    if (opts.ruleId) {
      const found = RULES.find((r) => r.id === opts.ruleId);
      activeCategory = found ? found.category : 'all';
      highlightedRuleId = opts.ruleId;
      query = '';
      if (searchInput) searchInput.value = '';
    } else {
      highlightedRuleId = null;
    }
    syncDialogTabs();
    renderCategoryTabs();
    renderRows();
    if (dialog && !dialog.open) {
      dialog.showModal();
    }
    if (highlightedRuleId) {
      const targetRow = bodyHost?.querySelector<HTMLElement>(
        `[data-rule-row="${highlightedRuleId}"]`
      );
      targetRow?.scrollIntoView({ block: 'nearest' });
    }
  };

  dialogTabs.forEach((btn) => {
    btn.addEventListener('click', () => {
      activeTab = (btn.dataset.dialogTab as DialogTab | undefined) ?? 'rules';
      syncDialogTabs();
    });
  });

  searchInput?.addEventListener('input', () => {
    query = searchInput.value;
    highlightedRuleId = null;
    if (query.trim().length > 0 && activeCategory !== 'all') {
      activeCategory = 'all';
      renderCategoryTabs();
    }
    renderRows();
  });

  closeBtn?.addEventListener('click', () => {
    dialog?.close();
  });

  dialog?.addEventListener('click', (event) => {
    if (event.target === dialog) {
      dialog.close();
    }
  });

  copyBtn?.addEventListener('click', () => {
    void copyText(RAW_DESIGN_MD, copyBtn);
  });

  document.getElementById('open-rules-btn')?.addEventListener('click', () => {
    openInspector({ tab: 'rules', category: 'all' });
  });
  document.getElementById('browse-all-rules-btn')?.addEventListener('click', () => {
    openInspector({ tab: 'rules', category: 'all' });
  });
  document.getElementById('open-raw-spec-btn')?.addEventListener('click', () => {
    openInspector({ tab: 'raw' });
  });

  document.querySelectorAll<HTMLButtonElement>('[data-open-rule]').forEach((btn) => {
    btn.addEventListener('click', (event) => {
      event.stopPropagation();
      const ruleId = btn.dataset.openRule;
      if (ruleId) openInspector({ tab: 'rules', ruleId });
    });
  });

  document.querySelectorAll<HTMLElement>('[data-open-category]').forEach((card) => {
    card.addEventListener('click', () => {
      const cat = card.dataset.openCategory as RuleCategoryId | undefined;
      if (cat) openInspector({ tab: 'rules', category: cat });
    });
  });

  renderCategoryTabs();
  renderRows();
  return openInspector;
}

initSpecMetadata();
initThemeSwitcher();
initQuickConnect();
const openInspector = initInspectorDialog();
initSpecimens(openInspector);
initAgentDock();
