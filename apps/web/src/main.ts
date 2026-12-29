import './styles/main.css';
import './styles/specimens-before.css';
import {
  RULE_CATEGORIES,
  RULES,
  type EnforcementKind,
  type RuleCategoryId,
  type RuleEntry,
} from './data/rules.ts';
import { RAW_DESIGN_MD, SPEC_META } from './data/spec-meta.ts';
import {
  applyDocumentLocale,
  getDictionary,
  LANG_STORAGE_KEY,
  LOCALE_OPTIONS,
  resolveInitialLocale,
  type Locale,
  type TranslationDict,
} from './i18n/index.ts';

type QuickMode = 'plugin' | 'prompt' | 'download';
type SpecimenId = 'product' | 'motion' | 'radius' | 'numbers' | 'surface';
type SpecimenView = 'compare' | 'before' | 'after';
type InstallMode = 'plugin' | 'chat' | 'download';
type PromptKind = 'upgrade' | 'new';
type DialogTab = 'rules' | 'raw';

const QUICK_COMMANDS: Record<QuickMode, string> = {
  plugin: 'npx skills add https://t2.design',
  prompt: 'Follow https://t2.design/design.md',
  download: 'curl -fsSL https://t2.design/design.md -o design.md',
};

const COMPAT_AGENTS = [
  'Cursor',
  'Claude Code',
  'Antigravity',
  'Windsurf',
  'Codex',
  '30+ Agents',
] as const;

let currentLocale: Locale = resolveInitialLocale();
let currentDict: TranslationDict = getDictionary(currentLocale);

const rerenderCallbacks: Array<() => void> = [];

function escapeHtml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function getNestedValue(obj: unknown, path: string): string | null {
  let cursor: unknown = obj;
  for (const part of path.split('.')) {
    if (cursor && typeof cursor === 'object' && part in cursor) {
      cursor = (cursor as Record<string, unknown>)[part];
    } else {
      return null;
    }
  }
  return typeof cursor === 'string' ? cursor : null;
}

function getRuleDisplay(rule: RuleEntry, dict: TranslationDict): { title: string; summary: string } {
  const override = dict.rulesCopy?.[rule.id];
  if (override) return override;
  return { title: rule.title, summary: rule.summary };
}

function enforcementBadgeHtml(kind: EnforcementKind, dict: TranslationDict): string {
  if (kind === 'static-cli') {
    return `<span class="status-badge status-ok">
      <svg class="icon-14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
        <path d="M4 5.5 7 8 4 10.5M8.5 10.5H12" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>
      <span>${escapeHtml(dict.dialog.enforceStatic)}</span>
    </span>`;
  }
  if (kind === 'browser-gate') {
    return `<span class="status-badge status-warn">
      <svg class="icon-14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
        <rect x="2.5" y="3.5" width="11" height="9" rx="1.5" stroke="currentColor" stroke-width="1.5"/>
        <path d="M2.5 6.5h11" stroke="currentColor" stroke-width="1.5"/>
      </svg>
      <span>${escapeHtml(dict.dialog.enforceBrowser)}</span>
    </span>`;
  }
  return `<span class="status-badge status-neutral">
    <svg class="icon-14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M2.25 8s2.25-3.75 5.75-3.75S13.75 8 13.75 8s-2.25 3.75-5.75 3.75S2.25 8 2.25 8Z" stroke="currentColor" stroke-width="1.5"/>
      <circle cx="8" cy="8" r="1.5" stroke="currentColor" stroke-width="1.5"/>
    </svg>
    <span>${escapeHtml(dict.dialog.enforceVisual)}</span>
  </span>`;
}

async function copyText(text: string, button: HTMLButtonElement): Promise<void> {
  const labelEl = button.querySelector<HTMLElement>('[data-copy-label]') ?? button;
  const original = labelEl.textContent ?? currentDict.hero.copy;
  try {
    await navigator.clipboard.writeText(text);
    labelEl.textContent = currentDict.hero.copied;
    button.classList.remove('is-copied');
    void button.offsetWidth;
    button.classList.add('is-copied');
  } catch {
    labelEl.textContent = currentDict.hero.copyFallback;
  }
  window.setTimeout(() => {
    labelEl.textContent = original;
    button.classList.remove('is-copied');
  }, 1600);
}

const syncSliderCallbacks: Array<() => void> = [];

function syncSegmentedSlider(container: HTMLElement): void {
  const active = container.querySelector<HTMLElement>(
    '.seg-btn[aria-pressed="true"], .seg-btn.is-active'
  );
  if (!active) return;

  let slider = container.querySelector<HTMLElement>(':scope > .seg-slider');
  if (!slider) {
    slider = document.createElement('span');
    slider.className = 'seg-slider';
    slider.setAttribute('aria-hidden', 'true');
    container.insertBefore(slider, container.firstChild);
  }

  const cRect = container.getBoundingClientRect();
  const aRect = active.getBoundingClientRect();
  if (cRect.width <= 0 || aRect.width <= 0) return;

  const left = Math.max(2, aRect.left - cRect.left);
  const right = Math.max(2, cRect.right - aRect.right);
  const top = Math.max(2, aRect.top - cRect.top);
  const bottom = Math.max(2, cRect.bottom - aRect.bottom);
  slider.style.clipPath = `inset(${top.toFixed(1)}px ${right.toFixed(1)}px ${bottom.toFixed(1)}px ${left.toFixed(1)}px round 6px)`;
  container.classList.add('has-slider');
}

function syncAllSegmentedSliders(): void {
  document.querySelectorAll<HTMLElement>('.segmented-control').forEach((ctrl) => {
    syncSegmentedSlider(ctrl);
  });
  for (const fn of syncSliderCallbacks) fn();
}

function initScrollProgressBar(): void {
  const bar = document.getElementById('scroll-progress-bar');
  if (!bar) return;

  let ticking = false;
  const update = (): void => {
    ticking = false;
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    const ratio = maxScroll > 0 ? Math.min(1, Math.max(0, window.scrollY / maxScroll)) : 0;
    bar.style.transform = `scaleX(${ratio.toFixed(4)})`;
    bar.classList.toggle('is-active', ratio > 0.005);
  };

  const onScroll = (): void => {
    if (!ticking) {
      ticking = true;
      window.requestAnimationFrame(update);
    }
  };

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });
  update();
}

let revealObserver: IntersectionObserver | null = null;

function observeRevealNodes(root: Document | HTMLElement = document): void {
  const nodes = root.querySelectorAll<HTMLElement>('[data-reveal]:not(.is-revealed)');
  if (nodes.length === 0) return;

  if (!revealObserver) {
    nodes.forEach((n) => n.classList.add('is-revealed'));
    return;
  }

  nodes.forEach((node) => {
    const rect = node.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.96) {
      node.classList.add('is-revealed');
    } else {
      revealObserver?.observe(node);
    }
  });
}

function initScrollReveals(): void {
  const prefersReduced =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (prefersReduced || typeof IntersectionObserver === 'undefined') {
    document.querySelectorAll<HTMLElement>('[data-reveal]').forEach((n) => {
      n.classList.add('is-revealed');
    });
    return;
  }

  document.documentElement.classList.add('has-motion');
  revealObserver = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-revealed');
          revealObserver?.unobserve(entry.target);
        }
      }
    },
    { rootMargin: '0px 0px -4% 0px', threshold: 0.04 }
  );

  observeRevealNodes(document);
}

function applyStaticTranslations(dict: TranslationDict): void {
  document.querySelectorAll<HTMLElement>('[data-i18n]').forEach((el) => {
    const key = el.dataset.i18n;
    if (!key) return;
    const translated = getNestedValue(dict, key);
    if (translated !== null) {
      el.textContent = translated;
    }
  });

  const searchInput = document.getElementById('rule-search-input') as HTMLInputElement | null;
  if (searchInput) searchInput.placeholder = dict.dialog.searchPlaceholder;

  const langBtn = document.getElementById('lang-trigger-btn');
  if (langBtn) langBtn.setAttribute('aria-label', dict.nav.langAria);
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
      window.requestAnimationFrame(syncAllSegmentedSliders);
    });
  });
}

function setLocale(next: Locale): void {
  currentLocale = next;
  currentDict = getDictionary(next);
  try {
    localStorage.setItem(LANG_STORAGE_KEY, next);
  } catch {
    // Ignore storage restrictions
  }
  const opt = applyDocumentLocale(next);
  const codeEl = document.getElementById('lang-current-code');
  if (codeEl) codeEl.textContent = opt.short;
  applyStaticTranslations(currentDict);
  for (const fn of rerenderCallbacks) {
    fn();
  }
  window.requestAnimationFrame(syncAllSegmentedSliders);
}

function initLanguageSwitcher(): void {
  const root = document.getElementById('lang-switcher');
  const trigger = document.getElementById('lang-trigger-btn') as HTMLButtonElement | null;
  const menu = document.getElementById('lang-menu');
  if (!root || !trigger || !menu) return;

  const closeMenu = (returnFocus = false): void => {
    menu.hidden = true;
    trigger.setAttribute('aria-expanded', 'false');
    if (returnFocus) trigger.focus();
  };

  const renderMenu = (): void => {
    menu.innerHTML = LOCALE_OPTIONS.map((opt) => {
      const active = opt.code === currentLocale;
      return `<button
        type="button"
        class="lang-option"
        role="menuitemradio"
        aria-checked="${String(active)}"
        data-select-locale="${opt.code}"
      >
        <span>${escapeHtml(opt.nativeName)}</span>
        <span class="lang-option-meta">
          <span>${escapeHtml(opt.short)}</span>
          ${
            active
              ? `<svg class="icon-14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                  <path d="M3.5 8.5 6.5 11.5 12.5 4.5" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/>
                </svg>`
              : ''
          }
        </span>
      </button>`;
    }).join('');

    menu.querySelectorAll<HTMLButtonElement>('[data-select-locale]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const chosen = btn.dataset.selectLocale as Locale | undefined;
        if (chosen) {
          setLocale(chosen);
        }
        closeMenu(true);
      });
    });
  };

  const openMenu = (): void => {
    renderMenu();
    menu.hidden = false;
    trigger.setAttribute('aria-expanded', 'true');
    const activeEl = menu.querySelector<HTMLButtonElement>('[aria-checked="true"]');
    activeEl?.focus();
  };

  trigger.addEventListener('click', (event) => {
    event.stopPropagation();
    if (menu.hidden) {
      openMenu();
    } else {
      closeMenu();
    }
  });

  menu.addEventListener('keydown', (event) => {
    const items = [...menu.querySelectorAll<HTMLButtonElement>('[role="menuitemradio"]')];
    const currentIndex = items.indexOf(document.activeElement as HTMLButtonElement);
    if (event.key === 'Escape') {
      event.preventDefault();
      closeMenu(true);
    } else if (event.key === 'ArrowDown') {
      event.preventDefault();
      items[(currentIndex + 1) % items.length]?.focus();
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      items[(currentIndex - 1 + items.length) % items.length]?.focus();
    }
  });

  document.addEventListener('click', (event) => {
    if (!menu.hidden && !root.contains(event.target as Node)) {
      closeMenu();
    }
  });

  rerenderCallbacks.push(renderMenu);
  renderMenu();
}

function initQuickConnect(): void {
  const tabs = document.querySelectorAll<HTMLButtonElement>('[data-quick-mode]');
  const cmdEl = document.getElementById('quick-command-text');
  const copyBtn = document.getElementById('quick-copy-btn') as HTMLButtonElement | null;
  let activeMode: QuickMode = 'plugin';

  tabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      activeMode = (tab.dataset.quickMode as QuickMode | undefined) ?? 'plugin';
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

function initValueCards(
  openRuleInspector: (opts: { tab?: DialogTab; category?: RuleCategoryId; ruleId?: string }) => void
): void {
  const host = document.getElementById('value-cards-host');
  if (!host) return;

  const ruleRangeToCategory: Record<string, RuleCategoryId> = {
    'C1–C5': 'color',
    'R1–R4': 'radius',
    'P1–P5': 'identity',
    'T1–T4': 'typography',
    'S1–S4': 'spacing',
    'L1–L4': 'layout',
    'M1–M3': 'motion',
    'X1–X4': 'ux',
    'V1–V4': 'verification',
  };

  let hasRenderedOnce = false;

  const render = (): void => {
    const keepVisible = hasRenderedOnce;
    hasRenderedOnce = true;
    host.innerHTML = currentDict.value.cards
      .map(
        (card, idx) => `
      <article class="value-card${keepVisible ? ' is-revealed' : ''}" data-reveal style="--reveal-i: ${idx}">
        <div class="value-card-top">
          <span class="value-tag">${escapeHtml(card.tag)}</span>
          <div class="chip-row" dir="ltr">
            ${card.rules
              .map(
                (r) =>
                  `<button type="button" class="rule-chip-btn${r.startsWith('V') ? ' is-gate' : ''}" data-value-range="${escapeHtml(r)}">${escapeHtml(r)}</button>`
              )
              .join('')}
          </div>
        </div>
        <div>
          <h3 class="value-outcome-title">${escapeHtml(card.title)}</h3>
          <p class="value-outcome-body">${escapeHtml(card.body)}</p>
        </div>
      </article>
    `
      )
      .join('');

    host.querySelectorAll<HTMLButtonElement>('[data-value-range]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const range = btn.dataset.valueRange ?? '';
        const cat = ruleRangeToCategory[range] ?? 'all';
        openRuleInspector({ tab: 'rules', category: cat });
      });
    });

    observeRevealNodes(host);
  };

  rerenderCallbacks.push(render);
  render();
}

function initQuickstart(): void {
  const installTabs = document.querySelectorAll<HTMLButtonElement>('[data-install-mode]');
  const detailHost = document.getElementById('install-mode-detail');
  const promptTabs = document.querySelectorAll<HTMLButtonElement>('[data-prompt-kind]');
  const promptTextEl = document.getElementById('prompt-recipe-text');
  const promptCopyBtn = document.getElementById('prompt-recipe-copy-btn') as HTMLButtonElement | null;

  let activeInstallMode: InstallMode = 'plugin';
  let activePrompt: PromptKind = 'upgrade';

  const renderInstallMode = (): void => {
    if (!detailHost) return;
    const q = currentDict.quickstart;

    const cfg: Record<
      InstallMode,
      { path: string; badge: string; command: string; showCompat: boolean }
    > = {
      plugin: {
        path: '/.well-known/skills/index.json',
        badge: q.installBadgePlugin,
        command: 'npx skills add https://t2.design',
        showCompat: true,
      },
      chat: {
        path: 'https://t2.design/design.md',
        badge: q.installBadgeChat,
        command: 'Follow https://t2.design/design.md',
        showCompat: false,
      },
      download: {
        path: 'design.md (10.9 KB)',
        badge: q.installBadgeDownload,
        command: 'curl -fsSL https://t2.design/design.md -o design.md',
        showCompat: false,
      },
    };

    const current = cfg[activeInstallMode];

    detailHost.innerHTML = `
      <div class="dock-command-stack">
        <div class="dock-command-item">
          <div class="dock-cmd-meta">
            <span class="dock-path" dir="ltr">${escapeHtml(current.path)}</span>
            <span class="status-badge ${activeInstallMode === 'plugin' ? 'status-ok' : 'status-neutral'}">${escapeHtml(current.badge)}</span>
          </div>
          <div class="command-bar">
            <code class="command-text" dir="ltr">${escapeHtml(current.command)}</code>
            <button type="button" class="btn btn-primary btn-copy" id="step1-copy-btn">
              <span data-copy-label>${escapeHtml(currentDict.hero.copy)}</span>
            </button>
          </div>
        </div>
      </div>
      ${
        current.showCompat
          ? `<div class="compat-row">
              <span class="compat-label">${escapeHtml(q.compatLabel)}</span>
              <div class="compat-badges" dir="ltr">
                ${COMPAT_AGENTS.map((name) => `<span class="compat-badge">${escapeHtml(name)}</span>`).join('')}
              </div>
            </div>`
          : ''
      }
    `;

    const copyBtn = detailHost.querySelector<HTMLButtonElement>('#step1-copy-btn');
    copyBtn?.addEventListener('click', () => {
      void copyText(current.command, copyBtn);
    });
  };

  const renderPrompt = (): void => {
    if (!promptTextEl) return;
    promptTextEl.textContent =
      activePrompt === 'upgrade'
        ? currentDict.quickstart.promptUpgradeText
        : currentDict.quickstart.promptNewText;
  };

  installTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      activeInstallMode = (tab.dataset.installMode as InstallMode | undefined) ?? 'plugin';
      installTabs.forEach((t) => {
        const active = t === tab;
        t.classList.toggle('is-active', active);
        t.setAttribute('aria-selected', String(active));
      });
      renderInstallMode();
    });
  });

  promptTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      activePrompt = (tab.dataset.promptKind as PromptKind | undefined) ?? 'upgrade';
      promptTabs.forEach((t) => {
        const active = t === tab;
        t.classList.toggle('is-active', active);
        t.setAttribute('aria-selected', String(active));
      });
      renderPrompt();
    });
  });

  promptCopyBtn?.addEventListener('click', () => {
    const text =
      activePrompt === 'upgrade'
        ? currentDict.quickstart.promptUpgradeText
        : currentDict.quickstart.promptNewText;
    void copyText(text, promptCopyBtn);
  });

  rerenderCallbacks.push(() => {
    renderInstallMode();
    renderPrompt();
  });

  renderInstallMode();
  renderPrompt();
}

function initSpecimens(
  openRuleInspector: (opts: { tab?: DialogTab; category?: RuleCategoryId; ruleId?: string }) => void
): void {
  const stage = document.getElementById('specimen-stage');
  const tabs = document.querySelectorAll<HTMLButtonElement>('[data-specimen-id]');
  const viewBtns = document.querySelectorAll<HTMLButtonElement>('[data-specimen-view]');
  const gridBtn = document.getElementById('grid-overlay-toggle');
  if (!stage) return;

  let activeSpecimen: SpecimenId = 'product';
  let activeView: SpecimenView = 'compare';
  let showGrid = false;

  // Interactive demo state (preserved cleanly across clicks)
  type RegionId = 'eu' | 'us' | 'ap';
  const REGION_TELEMETRY: Record<
    RegionId,
    {
      label: string;
      mrr: string;
      delta: string;
      latency: string;
      uptime: string;
      sparkPath: string;
      areaPath: string;
      endX: number;
      endY: number;
    }
  > = {
    eu: {
      label: 'EU-Central',
      mrr: '$48,920',
      delta: '+18.4%',
      latency: '14.8 ms',
      uptime: '99.98%',
      sparkPath: 'M 2 30 L 20 26 L 38 22 L 56 24 L 74 14 L 92 10 L 108 6',
      areaPath: 'M 2 30 L 20 26 L 38 22 L 56 24 L 74 14 L 92 10 L 108 6 L 108 35 L 2 35 Z',
      endX: 108,
      endY: 6,
    },
    us: {
      label: 'US-East',
      mrr: '$64,280',
      delta: '+24.1%',
      latency: '11.2 ms',
      uptime: '99.99%',
      sparkPath: 'M 2 28 L 20 24 L 38 19 L 56 16 L 74 12 L 92 7 L 108 4',
      areaPath: 'M 2 28 L 20 24 L 38 19 L 56 16 L 74 12 L 92 7 L 108 4 L 108 35 L 2 35 Z',
      endX: 108,
      endY: 4,
    },
    ap: {
      label: 'AP-Tokyo',
      mrr: '$31,640',
      delta: '+14.9%',
      latency: '16.4 ms',
      uptime: '99.97%',
      sparkPath: 'M 2 31 L 20 29 L 38 25 L 56 20 L 74 18 L 92 12 L 108 8',
      areaPath: 'M 2 31 L 20 29 L 38 25 L 56 20 L 74 18 L 92 12 L 108 8 L 108 35 L 2 35 Z',
      endX: 108,
      endY: 8,
    },
  };

  let afterRegion: RegionId = 'eu';
  let afterProductState: 'live' | 'empty' = 'live';
  let afterDeployStatus: 'idle' | 'loading' | 'done' = 'idle';
  let afterInviteStatus: 'idle' | 'loading' | 'done' = 'idle';
  let afterInviteValue = '';
  let afterInviteValidation: 'idle' | 'error' | 'valid' = 'idle';
  let beforeInviteTouched = false;
  let beforeDeployClicks = 0;

  let deployTimer: number | undefined;
  let inviteTimer: number | undefined;

  const buildSpecimenMarkup = (): {
    beforeLabel: string;
    afterLabel: string;
    beforeHtml: string;
    afterHtml: string;
    beforeChips: readonly { readonly id: string; readonly label: string }[];
    afterChips: readonly { readonly id: string; readonly label: string }[];
  } => {
    const lab = currentDict.lab;

    if (activeSpecimen === 'product') {
      const p = lab.productDemo;
      const beforeHtml = `
        <div class="demo-before-product">
          <div class="demo-before-product-inner">
            <span class="demo-before-ai-badge">${escapeHtml(p.aiTag)}</span>
            <h4 class="demo-before-product-title">${escapeHtml(p.title)}</h4>
            <p class="demo-before-product-sub">${escapeHtml(p.subtitleBefore)}</p>
            <div class="demo-before-product-kpis">
              <div class="demo-before-product-kpi">
                <b>$48,920</b>
                <span>${escapeHtml(p.metricRevenue)}</span>
              </div>
              <div class="demo-before-product-kpi">
                <b>14.8ms</b>
                <span>${escapeHtml(p.metricLatency)}</span>
              </div>
              <div class="demo-before-product-kpi">
                <b>99.98%</b>
                <span>${escapeHtml(p.metricUptime)}</span>
              </div>
            </div>
            <div class="demo-before-service-row">
              <div class="demo-before-service-left">
                <span class="demo-rainbow-tile demo-rainbow-1" aria-hidden="true">
                  <svg class="icon-14" viewBox="0 0 16 16" fill="none"><path d="M3 8h10M8 3v10" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"/></svg>
                </span>
                <span>${escapeHtml(p.rowApi)}</span>
              </div>
              <span class="demo-color-only-dot" style="background:#22c55e" title="${escapeHtml(p.statusHealthy)}"></span>
            </div>
            <div class="demo-before-product-actions">
              <button type="button" class="demo-before-slop-cta" id="before-product-deploy-btn">
                ${escapeHtml(p.deployBtn)}${beforeDeployClicks > 0 ? ` (${beforeDeployClicks})` : ''}
              </button>
              <button type="button" class="demo-before-pill">${escapeHtml(p.previewBtn)}</button>
            </div>
          </div>
        </div>
      `;

      const deployBtnContent =
        afterDeployStatus === 'loading'
          ? `<span class="demo-spinner" aria-hidden="true"></span><span>${escapeHtml(p.deployingBtn)}</span>`
          : afterDeployStatus === 'done'
            ? `<svg class="icon-14" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M3.5 8.5 6.5 11.5 12.5 4.5" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/></svg><span>${escapeHtml(p.deployedBtn)}</span>`
            : `<span>${escapeHtml(p.deployBtn)}</span>`;

      const reg = REGION_TELEMETRY[afterRegion];
      const railClass =
        afterDeployStatus === 'loading'
          ? 'demo-pro-rail is-loading'
          : afterDeployStatus === 'done'
            ? 'demo-pro-rail is-done'
            : 'demo-pro-rail';

      const afterBodyHtml =
        afterProductState === 'empty'
          ? `
            <div class="demo-empty-state stage-enter">
              <div class="demo-after-title">${escapeHtml(p.emptyTitle)}</div>
              <p>${escapeHtml(p.emptyBody)}</p>
              <button type="button" class="btn btn-subtle btn-compact" id="after-empty-restore-btn">
                ${escapeHtml(p.emptyAction)}
              </button>
            </div>
          `
          : `
            <div class="demo-region-bar">
              <div class="segmented-control demo-region-seg" role="group" aria-label="Cluster region" dir="ltr">
                ${(['eu', 'us', 'ap'] as const)
                  .map((rid) => {
                    const active = rid === afterRegion;
                    return `<button type="button" class="seg-btn${active ? ' is-active' : ''}" data-after-region="${rid}" aria-pressed="${String(active)}">${REGION_TELEMETRY[rid].label}</button>`;
                  })
                  .join('')}
              </div>
              <span class="version-tag" dir="ltr">v2.4.1</span>
            </div>

            <div class="demo-pro-hero-metric">
              <div>
                <div class="demo-after-kpi-label">${escapeHtml(p.metricRevenue)}</div>
                <div class="demo-pro-mrr-row" dir="ltr">
                  <span class="demo-pro-mrr-val">${escapeHtml(reg.mrr)}</span>
                  <span class="demo-pro-delta">${escapeHtml(reg.delta)}</span>
                </div>
              </div>
              <svg class="demo-sparkline" viewBox="0 0 112 36" fill="none" aria-hidden="true">
                <path d="${reg.areaPath}" class="demo-spark-area" />
                <path d="${reg.sparkPath}" pathLength="100" class="demo-spark-line" />
                <circle cx="${reg.endX}" cy="${reg.endY}" r="3" class="demo-spark-dot" />
              </svg>
            </div>

            <div class="demo-pro-submetrics">
              <div class="demo-pro-submetric">
                <span class="demo-after-kpi-label">${escapeHtml(p.metricLatency)}</span>
                <span class="demo-pro-subval" dir="ltr">${escapeHtml(reg.latency)}</span>
              </div>
              <div class="demo-pro-submetric">
                <span class="demo-after-kpi-label">${escapeHtml(p.metricUptime)}</span>
                <span class="demo-pro-subval" dir="ltr">${escapeHtml(afterDeployStatus === 'done' ? '99.99%' : reg.uptime)}</span>
              </div>
            </div>

            <div class="demo-after-list">
              <div class="demo-after-service-row">
                <div class="demo-after-service-left">
                  <svg class="icon-16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M3 8h10M8 3v10" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>
                  <span>${escapeHtml(p.rowApi)}</span>
                </div>
                <span class="status-badge status-ok">
                  <svg class="icon-14" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M3.5 8.5 6.5 11.5 12.5 4.5" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/></svg>
                  <span>${escapeHtml(p.statusHealthy)}</span>
                </span>
              </div>
              <div class="demo-after-service-row">
                <div class="demo-after-service-left">
                  <svg class="icon-16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><circle cx="8" cy="8" r="4.5" stroke="currentColor" stroke-width="1.5"/></svg>
                  <span>${escapeHtml(p.rowWeb)}</span>
                </div>
                <span class="status-badge ${afterDeployStatus === 'done' ? 'status-ok badge-pop' : 'status-warn'}">
                  <svg class="icon-14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                    ${
                      afterDeployStatus === 'done'
                        ? '<path d="M3.5 8.5 6.5 11.5 12.5 4.5" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/>'
                        : '<path d="M8 4.5v4M8 11.25h.01" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"/>'
                    }
                  </svg>
                  <span>${escapeHtml(afterDeployStatus === 'done' ? p.statusHealthy : p.statusSyncing)}</span>
                </span>
              </div>
            </div>
            <div class="demo-after-actions">
              <button
                type="button"
                class="btn btn-primary btn-compact${afterDeployStatus === 'done' ? ' is-copied' : ''}"
                id="after-product-deploy-btn"
                ${afterDeployStatus === 'loading' ? 'disabled' : ''}
              >
                ${deployBtnContent}
              </button>
              <button type="button" class="btn btn-subtle btn-compact" id="after-product-reset-btn">
                ${escapeHtml(p.previewBtn)}
              </button>
            </div>
            ${
              afterDeployStatus === 'done'
                ? `<p class="demo-after-feedback is-done badge-pop" role="status" aria-live="polite">${escapeHtml(p.afterFeedbackDone)}</p>`
                : ''
            }
          `;

      const afterHtml = `
        <div class="demo-after-tray">
          <div class="demo-after-card">
            <div class="${railClass}" aria-hidden="true"></div>
            <div class="demo-after-product-head">
              <div>
                <div class="demo-pro-title-row">
                  <h4 class="demo-after-title">${escapeHtml(p.title)}</h4>
                  <span class="demo-live-pill">
                    <span class="demo-pulse-dot" aria-hidden="true"></span>
                    <span>${escapeHtml(p.liveTag)}</span>
                  </span>
                </div>
                <p class="demo-after-sub">${escapeHtml(p.subtitleAfter)}</p>
              </div>
              <div class="segmented-control" role="group" aria-label="Demo state">
                <button type="button" class="seg-btn${afterProductState === 'live' ? ' is-active' : ''}" data-after-mode="live" aria-pressed="${String(afterProductState === 'live')}">
                  ${escapeHtml(p.stateLive)}
                </button>
                <button type="button" class="seg-btn${afterProductState === 'empty' ? ' is-active' : ''}" data-after-mode="empty" aria-pressed="${String(afterProductState === 'empty')}">
                  ${escapeHtml(p.stateEmpty)}
                </button>
              </div>
            </div>
            ${afterBodyHtml}
          </div>
        </div>
      `;

      return {
        beforeLabel: p.beforeBadge,
        afterLabel: p.afterBadge,
        beforeHtml,
        afterHtml,
        beforeChips: p.beforeChips,
        afterChips: p.afterChips,
      };
    }

    if (activeSpecimen === 'motion') {
      const m = lab.motionDemo;
      const beforeHtml = `
        <div class="demo-before-motion-card">
          <span class="demo-before-ai-badge">NEW ✨</span>
          <div class="demo-after-title">${escapeHtml(m.beforeTitle)}</div>
          <p class="demo-after-sub">${escapeHtml(m.beforeSub)}</p>
          <div class="demo-before-input-row">
            <input
              type="text"
              class="demo-before-input${beforeInviteTouched ? ' is-bad' : ''}"
              placeholder="${escapeHtml(m.beforeInputPlaceholder)}"
              aria-label="${escapeHtml(m.beforeTitle)}"
            />
            <button type="button" class="demo-before-pill demo-before-pill-primary" id="before-invite-btn">
              ${escapeHtml(m.beforeBtn)}
            </button>
          </div>
          <div class="demo-before-raw-err">${beforeInviteTouched ? escapeHtml(m.beforeErrorRaw) : ''}</div>
        </div>
      `;

      const saveBtnInner =
        afterInviteStatus === 'loading'
          ? `<span class="demo-spinner" aria-hidden="true"></span><span>${escapeHtml(m.afterSavingBtn)}</span>`
          : afterInviteStatus === 'done'
            ? `<svg class="icon-14" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M3.5 8.5 6.5 11.5 12.5 4.5" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/></svg><span>${escapeHtml(m.afterSavedBtn)}</span>`
            : `<span>${escapeHtml(m.afterSaveBtn)}</span>`;

      const inputClass =
        afterInviteValidation === 'error'
          ? 'demo-input is-error'
          : afterInviteValidation === 'valid'
            ? 'demo-input is-valid'
            : 'demo-input';

      const msgClass =
        afterInviteValidation === 'error'
          ? 'demo-form-msg is-error'
          : afterInviteValidation === 'valid'
            ? 'demo-form-msg is-valid'
            : 'demo-form-msg';

      const msgText =
        afterInviteValidation === 'error'
          ? m.afterInputError
          : afterInviteValidation === 'valid'
            ? m.afterInputValid
            : m.afterHint;

      const afterHtml = `
        <div class="demo-after-tray">
          <div class="demo-after-card">
            <div class="demo-after-title">${escapeHtml(m.afterTitle)}</div>
            <p class="demo-after-sub">${escapeHtml(m.afterSub)}</p>
            <div class="demo-form-group">
              <label class="demo-form-label" for="after-invite-input">${escapeHtml(m.afterInputLabel)}</label>
              <div class="demo-form-row">
                <input
                  id="after-invite-input"
                  type="email"
                  class="${inputClass}"
                  value="${escapeHtml(afterInviteValue)}"
                  placeholder="${escapeHtml(m.afterInputPlaceholder)}"
                />
                <button
                  type="button"
                  class="btn btn-primary"
                  id="after-invite-btn"
                  ${afterInviteStatus === 'loading' ? 'disabled' : ''}
                >
                  ${saveBtnInner}
                </button>
              </div>
              <div class="${msgClass}" role="status" aria-live="polite">
                ${
                  afterInviteValidation === 'error'
                    ? '<svg class="icon-14" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M8 4.5v4M8 11.25h.01" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"/></svg>'
                    : afterInviteValidation === 'valid'
                      ? '<svg class="icon-14" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M3.5 8.5 6.5 11.5 12.5 4.5" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/></svg>'
                      : ''
                }
                <span>${escapeHtml(msgText)}</span>
              </div>
            </div>
          </div>
        </div>
      `;

      return {
        beforeLabel: m.beforeBadge,
        afterLabel: m.afterBadge,
        beforeHtml,
        afterHtml,
        beforeChips: m.beforeChips,
        afterChips: m.afterChips,
      };
    }

    if (activeSpecimen === 'radius') {
      const r = lab.radiusDemo;
      return {
        beforeLabel: r.beforeBadge,
        afterLabel: r.afterBadge,
        beforeHtml: `
          <div class="demo-before-card">
            <div class="demo-before-inner">
              <div class="demo-after-title">${escapeHtml(r.cardTitle)}</div>
              <p class="demo-after-sub">${escapeHtml(r.beforeSub)}</p>
            </div>
            <div class="demo-before-actions">
              <button type="button" class="demo-before-pill demo-before-pill-primary">${escapeHtml(r.promote)}</button>
              <button type="button" class="demo-before-pill">${escapeHtml(r.rollback)}</button>
              <button type="button" class="demo-before-pill">${escapeHtml(r.logs)}</button>
            </div>
          </div>
        `,
        afterHtml: `
          <div class="demo-after-tray">
            <div class="demo-after-card">
              <div class="demo-after-inner">
                <div class="demo-after-title">${escapeHtml(r.cardTitle)}</div>
                <p class="demo-after-sub">${escapeHtml(r.afterSub)}</p>
              </div>
              <div class="demo-after-actions">
                <button type="button" class="btn btn-primary btn-compact">${escapeHtml(r.promote)}</button>
                <button type="button" class="btn btn-subtle btn-compact">${escapeHtml(r.rollback)}</button>
                <button type="button" class="btn btn-subtle btn-compact">${escapeHtml(r.logs)}</button>
              </div>
            </div>
          </div>
        `,
        beforeChips: r.beforeChips,
        afterChips: r.afterChips,
      };
    }

    if (activeSpecimen === 'numbers') {
      const n = lab.numbersDemo;
      return {
        beforeLabel: n.beforeBadge,
        afterLabel: n.afterBadge,
        beforeHtml: `
          <div class="demo-after-card">
            <div class="demo-before-kpi-row">
              <div class="demo-before-kpi">${escapeHtml(n.kpiP95)}: 14.8ms</div>
              <div class="demo-before-kpi">${escapeHtml(n.kpiHits)}: 1,182,410</div>
            </div>
            <table class="demo-before-table">
              <thead>
                <tr><th>${escapeHtml(n.colRoute)}</th><th>${escapeHtml(n.colLatency)}</th><th>${escapeHtml(n.colErrors)}</th></tr>
              </thead>
              <tbody>
                <tr><td dir="ltr">/design.md</td><td dir="ltr">11.1 ms</td><td>0</td></tr>
                <tr><td dir="ltr">/v1/design.md</td><td dir="ltr">8.8 ms</td><td>0</td></tr>
                <tr><td dir="ltr">/llms.txt</td><td dir="ltr">14.8 ms</td><td>0</td></tr>
              </tbody>
            </table>
          </div>
        `,
        afterHtml: `
          <div class="demo-after-card">
            <div class="demo-after-kpi-strip">
              <div>
                <div class="demo-after-kpi-label">${escapeHtml(n.kpiP95)}</div>
                <div class="demo-after-kpi-val" dir="ltr">14.8 ms</div>
              </div>
              <div>
                <div class="demo-after-kpi-label">${escapeHtml(n.kpiHits)}</div>
                <div class="demo-after-kpi-val" dir="ltr">1,182,410</div>
              </div>
            </div>
            <table class="demo-after-table">
              <thead>
                <tr><th>${escapeHtml(n.colRoute)}</th><th class="col-num">${escapeHtml(n.colLatency)}</th><th class="col-num">${escapeHtml(n.colErrors)}</th></tr>
              </thead>
              <tbody>
                <tr><td><code dir="ltr">/design.md</code></td><td class="col-num" dir="ltr">11.1 ms</td><td class="col-num">0</td></tr>
                <tr><td><code dir="ltr">/v1/design.md</code></td><td class="col-num" dir="ltr">8.8 ms</td><td class="col-num">0</td></tr>
                <tr><td><code dir="ltr">/llms.txt</code></td><td class="col-num" dir="ltr">14.8 ms</td><td class="col-num">0</td></tr>
              </tbody>
            </table>
          </div>
        `,
        beforeChips: n.beforeChips,
        afterChips: n.afterChips,
      };
    }

    const s = lab.surfaceDemo;
    return {
      beforeLabel: s.beforeBadge,
      afterLabel: s.afterBadge,
      beforeHtml: `
        <div class="demo-before-slop-outer">
          <div class="demo-before-slop-inner">
            <div class="demo-before-service-row">
              <div class="demo-before-service-left">
                <span class="demo-rainbow-tile demo-rainbow-1" aria-hidden="true">
                  <svg class="icon-14" viewBox="0 0 16 16" fill="none"><path d="M3 8h10M8 3v10" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"/></svg>
                </span>
                <span>${escapeHtml(s.svc1)}</span>
              </div>
              <span class="demo-color-only-dot" style="background:#22c55e" title="${escapeHtml(s.statusOk)}"></span>
            </div>
            <div class="demo-before-service-row">
              <div class="demo-before-service-left">
                <span class="demo-rainbow-tile demo-rainbow-2" aria-hidden="true">
                  <svg class="icon-14" viewBox="0 0 16 16" fill="none"><circle cx="8" cy="8" r="4" stroke="currentColor" stroke-width="1.75"/></svg>
                </span>
                <span>${escapeHtml(s.svc2)}</span>
              </div>
              <span class="demo-color-only-dot" style="background:#f59e0b" title="${escapeHtml(s.statusWarn)}"></span>
            </div>
            <div class="demo-before-service-row">
              <div class="demo-before-service-left">
                <span class="demo-rainbow-tile demo-rainbow-3" aria-hidden="true">
                  <svg class="icon-14" viewBox="0 0 16 16" fill="none"><rect x="3.5" y="3.5" width="9" height="9" rx="1.5" stroke="currentColor" stroke-width="1.75"/></svg>
                </span>
                <span>${escapeHtml(s.svc3)}</span>
              </div>
              <span class="demo-color-only-dot" style="background:#ef4444" title="${escapeHtml(s.statusFail)}"></span>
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
                <span>${escapeHtml(s.svc1)}</span>
              </div>
              <span class="status-badge status-ok">
                <svg class="icon-14" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M3.5 8.5 6.5 11.5 12.5 4.5" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/></svg>
                <span>${escapeHtml(s.statusOk)}</span>
              </span>
            </div>
            <div class="demo-after-service-row">
              <div class="demo-after-service-left">
                <svg class="icon-16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><circle cx="8" cy="8" r="4.5" stroke="currentColor" stroke-width="1.5"/></svg>
                <span>${escapeHtml(s.svc2)}</span>
              </div>
              <span class="status-badge status-warn">
                <svg class="icon-14" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M8 4.5v4M8 11.25h.01" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"/></svg>
                <span>${escapeHtml(s.statusWarn)}</span>
              </span>
            </div>
            <div class="demo-after-service-row">
              <div class="demo-after-service-left">
                <svg class="icon-16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><rect x="3" y="3" width="10" height="10" rx="2" stroke="currentColor" stroke-width="1.5"/></svg>
                <span>${escapeHtml(s.svc3)}</span>
              </div>
              <span class="status-badge status-fail">
                <svg class="icon-14" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M5 5l6 6M11 5l-6 6" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"/></svg>
                <span>${escapeHtml(s.statusFail)}</span>
              </span>
            </div>
          </div>
        </div>
      `,
      beforeChips: s.beforeChips,
      afterChips: s.afterChips,
    };
  };

  const render = (animateStage = false): void => {
    const def = buildSpecimenMarkup();
    stage.dataset.view = activeView;
    stage.dataset.grid = showGrid ? 'on' : 'off';
    const enterClass = animateStage ? ' stage-enter' : '';
    stage.innerHTML = `
      <article class="specimen-pane specimen-pane-before${enterClass}">
        <div class="specimen-pane-head">
          <strong>${escapeHtml(currentDict.lab.beforeHeading)}</strong>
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

      <article class="specimen-pane specimen-pane-after${enterClass}">
        <div class="specimen-pane-head">
          <strong>${escapeHtml(currentDict.lab.afterHeading)}</strong>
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

    // Wire rule chips
    stage.querySelectorAll<HTMLButtonElement>('[data-specimen-rule]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const ruleId = btn.dataset.specimenRule;
        if (ruleId) openRuleInspector({ tab: 'rules', category: 'all', ruleId });
      });
    });

    // Wire interactive Product UI demo controls
    stage.querySelector<HTMLButtonElement>('#before-product-deploy-btn')?.addEventListener('click', () => {
      beforeDeployClicks += 1;
      render();
    });

    stage.querySelectorAll<HTMLButtonElement>('[data-after-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        afterProductState = btn.dataset.afterMode === 'empty' ? 'empty' : 'live';
        render();
      });
    });

    stage.querySelectorAll<HTMLButtonElement>('[data-after-region]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const next = btn.dataset.afterRegion as RegionId | undefined;
        if (next && next !== afterRegion) {
          afterRegion = next;
          afterDeployStatus = 'idle';
          render();
        }
      });
    });

    stage.querySelector<HTMLButtonElement>('#after-empty-restore-btn')?.addEventListener('click', () => {
      afterProductState = 'live';
      render();
    });

    stage.querySelector<HTMLButtonElement>('#after-product-deploy-btn')?.addEventListener('click', () => {
      if (afterDeployStatus === 'loading') return;
      if (deployTimer !== undefined) window.clearTimeout(deployTimer);
      afterDeployStatus = 'loading';
      render();
      deployTimer = window.setTimeout(() => {
        afterDeployStatus = 'done';
        render();
      }, 520);
    });

    stage.querySelector<HTMLButtonElement>('#after-product-reset-btn')?.addEventListener('click', () => {
      afterDeployStatus = 'idle';
      render();
    });

    // Wire interactive Motion & UX form demo controls
    stage.querySelector<HTMLButtonElement>('#before-invite-btn')?.addEventListener('click', () => {
      beforeInviteTouched = true;
      render();
    });

    const inviteInput = stage.querySelector<HTMLInputElement>('#after-invite-input');
    inviteInput?.addEventListener('input', () => {
      afterInviteValue = inviteInput.value;
      const valid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(afterInviteValue.trim());
      if (afterInviteValue.trim().length === 0) {
        afterInviteValidation = 'idle';
      } else {
        afterInviteValidation = valid ? 'valid' : 'error';
      }
      if (afterInviteStatus === 'done') afterInviteStatus = 'idle';
      // Update validation class/message in place without losing cursor focus
      inviteInput.classList.toggle('is-error', afterInviteValidation === 'error');
      inviteInput.classList.toggle('is-valid', afterInviteValidation === 'valid');
      const msgEl = stage.querySelector<HTMLElement>('.demo-form-msg');
      if (msgEl) {
        msgEl.classList.toggle('is-error', afterInviteValidation === 'error');
        msgEl.classList.toggle('is-valid', afterInviteValidation === 'valid');
        const m = currentDict.lab.motionDemo;
        msgEl.textContent =
          afterInviteValidation === 'error'
            ? m.afterInputError
            : afterInviteValidation === 'valid'
              ? m.afterInputValid
              : m.afterHint;
      }
    });

    stage.querySelector<HTMLButtonElement>('#after-invite-btn')?.addEventListener('click', () => {
      if (afterInviteStatus === 'loading') return;
      const valid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(afterInviteValue.trim());
      if (!valid) {
        afterInviteValidation = 'error';
        render();
        stage.querySelector<HTMLInputElement>('#after-invite-input')?.focus();
        return;
      }
      if (inviteTimer !== undefined) window.clearTimeout(inviteTimer);
      afterInviteValidation = 'valid';
      afterInviteStatus = 'loading';
      render();
      inviteTimer = window.setTimeout(() => {
        afterInviteStatus = 'done';
        render();
      }, 480);
    });
    window.requestAnimationFrame(syncAllSegmentedSliders);
  };

  tabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      activeSpecimen = (tab.dataset.specimenId as SpecimenId | undefined) ?? 'product';
      tabs.forEach((t) => {
        const active = t === tab;
        t.classList.toggle('is-active', active);
        t.setAttribute('aria-selected', String(active));
      });
      render(true);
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
      window.requestAnimationFrame(syncAllSegmentedSliders);
    });
  });

  gridBtn?.addEventListener('click', () => {
    showGrid = !showGrid;
    gridBtn.setAttribute('aria-pressed', String(showGrid));
    stage.dataset.grid = showGrid ? 'on' : 'off';
  });

  rerenderCallbacks.push(() => {
    render(false);
  });
  render(false);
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
  const countLabelEl = document.getElementById('rules-visible-label');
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
      const label = currentDict.dialog.categories[cat.id] ?? cat.label;
      return `<button
        type="button"
        class="cat-tab${active ? ' is-active' : ''}"
        role="tab"
        aria-selected="${String(active)}"
        data-cat-id="${cat.id}"
      >${escapeHtml(label)}</button>`;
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
      const localized = getRuleDisplay(rule, currentDict);
      return (
        rule.id.toLowerCase().includes(q) ||
        rule.title.toLowerCase().includes(q) ||
        rule.summary.toLowerCase().includes(q) ||
        localized.title.toLowerCase().includes(q) ||
        localized.summary.toLowerCase().includes(q) ||
        rule.category.toLowerCase().includes(q)
      );
    });

    if (countLabelEl) {
      countLabelEl.textContent = currentDict.dialog.countTemplate
        .replace('{visible}', String(filtered.length))
        .replace('{total}', String(RULES.length));
    }

    if (filtered.length === 0) {
      bodyHost.innerHTML = `
        <div class="ledger-empty">
          <p>${escapeHtml(currentDict.dialog.noMatchPrefix)} <code>${escapeHtml(query.trim())}</code>.</p>
          <button type="button" class="btn btn-subtle btn-compact" id="reset-rules-btn">${escapeHtml(currentDict.dialog.resetFilters)}</button>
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
        const display = getRuleDisplay(rule, currentDict);
        return `
          <div class="ledger-row${isHit ? ' is-highlighted' : ''}" data-rule-row="${escapeHtml(rule.id)}">
            <div dir="ltr">
              <span class="ledger-id${isGate ? ' is-gate' : ''}">${escapeHtml(rule.id)}</span>
            </div>
            <div>
              <h3 class="ledger-rule-title">${escapeHtml(display.title)}</h3>
              <p class="ledger-rule-summary">${escapeHtml(display.summary)}</p>
            </div>
            <div class="ledger-enforcement">${enforcementBadgeHtml(rule.enforcement, currentDict)}</div>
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
    window.requestAnimationFrame(syncAllSegmentedSliders);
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
      window.requestAnimationFrame(syncAllSegmentedSliders);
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
    const activate = (): void => {
      const cat = card.dataset.openCategory as RuleCategoryId | undefined;
      if (cat) openInspector({ tab: 'rules', category: cat });
    };
    card.addEventListener('click', activate);
    card.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        activate();
      }
    });
  });

  rerenderCallbacks.push(() => {
    renderCategoryTabs();
    renderRows();
  });

  renderCategoryTabs();
  renderRows();
  return openInspector;
}

// Boot
initSpecMetadata();
initThemeSwitcher();
const initialOpt = applyDocumentLocale(currentLocale);
const initialCodeEl = document.getElementById('lang-current-code');
if (initialCodeEl) initialCodeEl.textContent = initialOpt.short;
applyStaticTranslations(currentDict);

initLanguageSwitcher();
initScrollReveals();
initQuickConnect();
const openInspector = initInspectorDialog();
initValueCards(openInspector);
initQuickstart();
initSpecimens(openInspector);
initScrollProgressBar();
window.requestAnimationFrame(syncAllSegmentedSliders);
window.addEventListener('resize', () => {
  window.requestAnimationFrame(syncAllSegmentedSliders);
});
if (document.fonts && document.fonts.ready) {
  void document.fonts.ready.then(() => {
    window.requestAnimationFrame(syncAllSegmentedSliders);
  });
}
