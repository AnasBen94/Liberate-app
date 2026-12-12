import { ar } from './locales/ar';
import { de } from './locales/de';
import { en } from './locales/en';
import { es } from './locales/es';
import { fr, type Dict } from './locales/fr';
import { it } from './locales/it';
import { nl } from './locales/nl';
import { pt } from './locales/pt';
import { ru } from './locales/ru';
import { zh } from './locales/zh';

/**
 * Langues du premier lancement. Le reste de l'appli est encore en français : chaque écran
 * peut passer à `t()` au fur et à mesure, les clés vivent dans `locales/fr.ts`.
 */
export const LANGS = ['fr', 'en', 'es', 'ar', 'it', 'de', 'pt', 'zh', 'ru', 'nl'] as const;
export type Lang = (typeof LANGS)[number];
export type TKey = keyof Dict;

export const DICTS: Record<Lang, Dict> = { fr, en, es, ar, it, de, pt, zh, ru, nl };

export const isLang = (v: unknown): v is Lang => typeof v === 'string' && (LANGS as readonly string[]).includes(v);
/** L'arabe se lit de droite à gauche. */
export const isRtl = (l: Lang) => l === 'ar';

/** Code de langue de l'appareil (« fr-FR », « zh-Hans-CN »…) ramené à une langue proposée, sinon l'anglais. */
export function pickLang(codes: (string | null | undefined)[]): Lang {
  for (const c of codes) {
    const base = c?.toLowerCase().split(/[-_]/)[0];
    if (isLang(base)) return base;
  }
  return 'en';
}

/** Texte traduit, avec ses variables : `translate('en', 'stepOf', { n: 2, total: 5 })`. */
export function translate(lang: Lang, key: TKey, vars?: Record<string, string | number>): string {
  const s = DICTS[lang]?.[key] ?? fr[key];
  return vars ? s.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m)) : s;
}

export type { Dict };
