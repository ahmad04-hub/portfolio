import en from './en.json';
import de from './de.json';
import tr from './tr.json';

export const languages = { en: 'EN', de: 'DE', tr: 'TR' } as const;
export type Lang = keyof typeof languages;
export const defaultLang: Lang = 'en';

export type Dict = typeof en;

// Every key must exist in all three files (npm run check:i18n).
const dicts: Record<Lang, Dict> = { en, de, tr };

export function useTranslations(lang: Lang): Dict {
  return dicts[lang] ?? dicts[defaultLang];
}

/** Path to the home page of a language: /, /de/, /tr/ */
export function homePath(lang: Lang): string {
  return lang === defaultLang ? '/' : `/${lang}/`;
}

export const htmlLang: Record<Lang, string> = { en: 'en', de: 'de', tr: 'tr' };

/** Open Graph locale per language. */
export const ogLocale: Record<Lang, string> = { en: 'en_US', de: 'de_DE', tr: 'tr_TR' };
