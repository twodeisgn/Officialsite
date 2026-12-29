import type { RuleCategoryId } from '../data/rules.ts';

export type Locale = 'en' | 'de' | 'ja' | 'ar' | 'zh';

export interface LocaleOption {
  readonly code: Locale;
  readonly short: string;
  readonly nativeName: string;
  readonly dir: 'ltr' | 'rtl';
}

export const LOCALE_OPTIONS: readonly LocaleOption[] = [
  { code: 'en', short: 'EN', nativeName: 'English', dir: 'ltr' },
  { code: 'de', short: 'DE', nativeName: 'Deutsch', dir: 'ltr' },
  { code: 'ja', short: 'JA', nativeName: '日本語', dir: 'ltr' },
  { code: 'ar', short: 'AR', nativeName: 'العربية', dir: 'rtl' },
  { code: 'zh', short: 'ZH', nativeName: '简体中文', dir: 'ltr' },
] as const;

export const SUPPORTED_LOCALES: readonly Locale[] = ['en', 'de', 'ja', 'ar', 'zh'];

export function isLocale(value: string | null | undefined): value is Locale {
  return value === 'en' || value === 'de' || value === 'ja' || value === 'ar' || value === 'zh';
}

export function getLocaleOption(locale: Locale): LocaleOption {
  return LOCALE_OPTIONS.find((item) => item.code === locale) ?? LOCALE_OPTIONS[0]!;
}

export interface ValueCardCopy {
  readonly tag: string;
  readonly painLabel: string;
  readonly pain: string;
  readonly title: string;
  readonly body: string;
  readonly rules: readonly string[];
}

export interface FaqEntry {
  readonly q: string;
  readonly a: string;
}

export interface RuleCopy {
  readonly title: string;
  readonly summary: string;
}

export interface TranslationDict {
  readonly meta: {
    readonly title: string;
    readonly description: string;
  };
  readonly nav: {
    readonly skip: string;
    readonly value: string;
    readonly quickstart: string;
    readonly demo: string;
    readonly rules: string;
    readonly rulesButton: string;
    readonly themeLight: string;
    readonly themeDark: string;
    readonly langAria: string;
  };
  readonly hero: {
    readonly eyebrow: string;
    readonly titleLine1: string;
    readonly titleLine2: string;
    readonly lead: string;
    readonly proofBrand: string;
    readonly proofMotion: string;
    readonly proofVerify: string;
    readonly quickHint: string;
    readonly modePlugin: string;
    readonly modePrompt: string;
    readonly modeDownload: string;
    readonly copy: string;
    readonly copied: string;
    readonly copyFallback: string;
    readonly statRules: string;
    readonly statGates: string;
    readonly statViewports: string;
    readonly statSpec: string;
    readonly inspectSpec: string;
  };
  readonly value: {
    readonly kicker: string;
    readonly title: string;
    readonly lead: string;
    readonly cards: readonly ValueCardCopy[];
    readonly formulaLead: string;
    readonly formulaBrand: string;
    readonly formulaT2: string;
    readonly formulaResult: string;
    readonly formulaNote: string;
  };
  readonly quickstart: {
    readonly kicker: string;
    readonly title: string;
    readonly lead: string;
    readonly step1Title: string;
    readonly step1Sub: string;
    readonly step1ScopeBadge: string;
    readonly installTabPlugin: string;
    readonly installTabChat: string;
    readonly installTabDownload: string;
    readonly installBadgePlugin: string;
    readonly installBadgeChat: string;
    readonly installBadgeDownload: string;
    readonly compatLabel: string;
    readonly step2Title: string;
    readonly step2Sub: string;
    readonly promptUpgradeTab: string;
    readonly promptNewTab: string;
    readonly promptUpgradeText: string;
    readonly promptNewText: string;
    readonly promptCopyBtn: string;
    readonly step3Title: string;
    readonly step3Sub: string;
    readonly stage1: string;
    readonly stage2: string;
    readonly stage3: string;
    readonly reportHeader: string;
    readonly reportDesktop: string;
    readonly reportTablet: string;
    readonly reportMobile: string;
    readonly reportFixed: string;
    readonly installNotes: {
      readonly plugin: string;
      readonly chat: string;
      readonly download: string;
    };
  };
  readonly lab: {
    readonly kicker: string;
    readonly title: string;
    readonly lead: string;
    readonly gridToggle: string;
    readonly viewCompare: string;
    readonly viewBefore: string;
    readonly viewAfter: string;
    readonly beforeHeading: string;
    readonly afterHeading: string;
    readonly tabs: {
      readonly product: string;
      readonly motion: string;
      readonly radius: string;
      readonly numbers: string;
      readonly surface: string;
    };
    readonly productDemo: {
      readonly beforeBadge: string;
      readonly afterBadge: string;
      readonly aiTag: string;
      readonly title: string;
      readonly subtitleBefore: string;
      readonly subtitleAfter: string;
      readonly metricRevenue: string;
      readonly metricLatency: string;
      readonly metricErrorRate: string;
      readonly deployBtn: string;
      readonly deployingBtn: string;
      readonly deployedBtn: string;
      readonly previewBtn: string;
      readonly stateLive: string;
      readonly stateEmpty: string;
      readonly emptyTitle: string;
      readonly emptyBody: string;
      readonly emptyAction: string;
      readonly beforeDeadHint: string;
      readonly afterFeedbackIdle: string;
      readonly afterFeedbackDone: string;
      readonly rowApi: string;
      readonly rowWeb: string;
      readonly rowWorker: string;
      readonly statusHealthy: string;
      readonly statusSyncing: string;
      readonly statusDrift: string;
      readonly beforeChips: readonly { readonly id: string; readonly label: string }[];
      readonly afterChips: readonly { readonly id: string; readonly label: string }[];
    };
    readonly motionDemo: {
      readonly beforeBadge: string;
      readonly afterBadge: string;
      readonly beforeTitle: string;
      readonly beforeSub: string;
      readonly beforeBtn: string;
      readonly beforeInputPlaceholder: string;
      readonly beforeErrorRaw: string;
      readonly afterTitle: string;
      readonly afterSub: string;
      readonly afterSaveBtn: string;
      readonly afterSavingBtn: string;
      readonly afterSavedBtn: string;
      readonly afterInputLabel: string;
      readonly afterInputPlaceholder: string;
      readonly afterInputError: string;
      readonly afterInputValid: string;
      readonly afterHint: string;
      readonly beforeChips: readonly { readonly id: string; readonly label: string }[];
      readonly afterChips: readonly { readonly id: string; readonly label: string }[];
    };
    readonly radiusDemo: {
      readonly beforeBadge: string;
      readonly afterBadge: string;
      readonly cardTitle: string;
      readonly beforeSub: string;
      readonly afterSub: string;
      readonly promote: string;
      readonly rollback: string;
      readonly logs: string;
      readonly beforeChips: readonly { readonly id: string; readonly label: string }[];
      readonly afterChips: readonly { readonly id: string; readonly label: string }[];
    };
    readonly numbersDemo: {
      readonly beforeBadge: string;
      readonly afterBadge: string;
      readonly kpiP95: string;
      readonly kpiHits: string;
      readonly colRoute: string;
      readonly colLatency: string;
      readonly colErrors: string;
      readonly beforeChips: readonly { readonly id: string; readonly label: string }[];
      readonly afterChips: readonly { readonly id: string; readonly label: string }[];
    };
    readonly surfaceDemo: {
      readonly beforeBadge: string;
      readonly afterBadge: string;
      readonly svc1: string;
      readonly svc2: string;
      readonly svc3: string;
      readonly statusOk: string;
      readonly statusWarn: string;
      readonly statusFail: string;
      readonly beforeChips: readonly { readonly id: string; readonly label: string }[];
      readonly afterChips: readonly { readonly id: string; readonly label: string }[];
    };
  };
  readonly grammar: {
    readonly kicker: string;
    readonly title: string;
    readonly exploreAll: string;
    readonly pillars: {
      readonly radius: { readonly title: string; readonly caption: string };
      readonly spacing: { readonly title: string; readonly caption: string };
      readonly typography: { readonly title: string; readonly caption: string };
      readonly color: { readonly title: string; readonly caption: string };
      readonly layout: { readonly title: string; readonly caption: string };
      readonly motion: { readonly title: string; readonly caption: string };
      readonly ux: { readonly title: string; readonly caption: string };
      readonly identity: { readonly title: string; readonly caption: string };
      readonly verification: { readonly title: string; readonly caption: string };
    };
  };
  readonly verify: {
    readonly kicker: string;
    readonly title: string;
    readonly badge: string;
    readonly vpDesktop: string;
    readonly vpTablet: string;
    readonly vpMobile: string;
    readonly vpOverflow: string;
    readonly faqKicker: string;
    readonly faqTitle: string;
    readonly faqs: readonly FaqEntry[];
    readonly endpointsTitle: string;
    readonly endpointsSub: string;
    readonly routeMeta: {
      readonly discovery: string;
      readonly latest: string;
      readonly immutable: string;
      readonly skill: string;
      readonly index: string;
    };
  };
  readonly dialog: {
    readonly title: string;
    readonly tabRules: string;
    readonly tabRaw: string;
    readonly copyMarkdown: string;
    readonly close: string;
    readonly searchPlaceholder: string;
    readonly countTemplate: string;
    readonly noMatchPrefix: string;
    readonly resetFilters: string;
    readonly enforceStatic: string;
    readonly enforceBrowser: string;
    readonly enforceVisual: string;
    readonly categories: Record<RuleCategoryId, string>;
  };
  readonly rulesCopy?: Partial<Record<string, RuleCopy>>;
}
