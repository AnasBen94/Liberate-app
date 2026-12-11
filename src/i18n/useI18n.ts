import { getLocales } from 'expo-localization';
import { useCallback } from 'react';

import { useApp } from '@/store/app';

import { isRtl, pickLang, translate, type Lang, type TKey } from './index';

/** Langue de l'appareil, si elle fait partie des langues proposées (sinon l'anglais). */
export function deviceLang(): Lang {
  try {
    return pickLang(getLocales().map((l) => l.languageTag ?? l.languageCode));
  } catch {
    return 'en';
  }
}

/** Langue choisie (ou celle de l'appareil), sens de lecture et fonction de traduction. */
export function useI18n() {
  const chosen = useApp((s) => s.lang);
  const lang: Lang = chosen ?? deviceLang();
  const t = useCallback((key: TKey, vars?: Record<string, string | number>) => translate(lang, key, vars), [lang]);
  return { lang, rtl: isRtl(lang), t };
}
