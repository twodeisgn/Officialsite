import { AR } from './locales/ar.ts';
import { DE } from './locales/de.ts';
import { EN } from './locales/en.ts';
import { JA } from './locales/ja.ts';
import { ZH } from './locales/zh.ts';
import {
  getLocaleOption,
  isLocale,
  LOCALE_OPTIONS,
  type Locale,
  type LocaleOption,
  type TranslationDict,
} from './types.ts';

export { getLocaleOption, isLocale, LOCALE_OPTIONS, type Locale, type LocaleOption, type TranslationDict };

const DICTIONARIES: Record<Locale, TranslationDict> = {
  en: EN,
  de: DE,
  ja: JA,
  ar: AR,
  zh: ZH,
};

export const LANG_STORAGE_KEY = 't2-lang';

export function getDictionary(locale: Locale): TranslationDict {
  return DICTIONARIES[locale];
}

export function resolveInitialLocale(): Locale {
  try {
    const params = new URLSearchParams(window.location.search);
    const fromQuery = params.get('lang')?.toLowerCase();
    if (isLocale(fromQuery)) {
      return fromQuery;
    }
    const saved = localStorage.getItem(LANG_STORAGE_KEY)?.toLowerCase();
    if (isLocale(saved)) {
      return saved;
    }
  } catch {
    // Ignore storage/URL access errors
  }
  return 'en';
}

export function applyDocumentLocale(locale: Locale): LocaleOption {
  const opt = getLocaleOption(locale);
  document.documentElement.lang = opt.code;
  document.documentElement.dir = opt.dir;
  const dict = getDictionary(locale);
  document.title = dict.meta.title;
  const desc = document.querySelector<HTMLMetaElement>('meta[name="description"]');
  if (desc) desc.content = dict.meta.description;
  return opt;
}
