/**
 * Traduction de toute l'appli. Le texte français sert de clé : `tr('Mes amis')`, et avec des
 * variables : `tr('{0} jours d’affilée', n)`. Les traductions vivent dans `catalog/<langue>.ts`
 * (générées par scripts/i18n). Une langue pas encore traduite retombe sur l'anglais, puis le français.
 *
 * La langue est lue au démarrage, avant le reste du code, depuis un petit fichier sur le téléphone :
 * les textes définis une fois pour toutes (listes, catégories…) sont ainsi déjà dans la bonne langue.
 * Changer de langue redémarre l'appli (voir `applyLang`).
 */
import { ar } from './catalog/ar';
import { en } from './catalog/en';
import { es } from './catalog/es';
import { isLang, pickLang, type Lang } from './index';

const CATALOGS: Partial<Record<Lang, Record<string, string>>> = { en, es, ar };

const FILE_NAME = 'liberate-lang.txt';

/* eslint-disable @typescript-eslint/no-require-imports */
function nativeFile(): { textSync(): string; write(s: string): Promise<void> | void; create(): void; exists: boolean } | null {
  try {
    const { File, Paths } = require('expo-file-system') as typeof import('expo-file-system');
    return new File(Paths.document, FILE_NAME) as never;
  } catch {
    return null;
  }
}

function deviceLangSafe(): Lang {
  try {
    const { getLocales } = require('expo-localization') as typeof import('expo-localization');
    return pickLang(getLocales().map((l) => l.languageTag ?? l.languageCode));
  } catch {
    return 'fr';
  }
}

function boot(): { lang: Lang; chosen: boolean } {
  try {
    const f = nativeFile();
    if (f?.exists) {
      const v = f.textSync().trim();
      if (isLang(v)) return { lang: v, chosen: true };
    }
  } catch {
    // pas de fichier : langue de l'appareil
  }
  return { lang: deviceLangSafe(), chosen: false };
}
/* eslint-enable @typescript-eslint/no-require-imports */

const start = boot();
let current: Lang = start.lang;

/** Langue utilisée par tous les textes de l'appli. */
export const currentLang = () => current;

/** Pour les tests. */
export function setCurrentLang(l: Lang) {
  current = l;
}

/** Texte dans la langue choisie. `{0}`, `{1}`… sont remplacés par les valeurs données. */
export function tr(fr: string, ...args: (string | number | null | undefined)[]): string {
  const s = current === 'fr' ? fr : (CATALOGS[current]?.[fr] ?? CATALOGS.en?.[fr] ?? fr);
  return args.length ? s.replace(/\{(\d+)\}/g, (m, i: string) => (Number(i) < args.length ? String(args[Number(i)] ?? '') : m)) : s;
}

/**
 * Enregistre la langue choisie et redémarre l'appli si elle change, pour que tout l'écran
 * (y compris les textes chargés au démarrage) passe dans la nouvelle langue.
 */
export async function applyLang(l: Lang) {
  try {
    const f = nativeFile();
    if (f && !f.exists) f.create();
    await f?.write(l);
  } catch {
    // tant pis : la langue de l'appareil sera reprise au prochain lancement
  }
  if (l === current) return;
  current = l;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { reloadAppAsync } = require('expo') as typeof import('expo');
    await reloadAppAsync('language');
  } catch {
    // sur le web ou en test : rien à redémarrer
  }
}

const LOCALES: Record<Lang, string> = {
  fr: 'fr-FR', en: 'en-GB', es: 'es-ES', ar: 'ar', it: 'it-IT', de: 'de-DE', pt: 'pt-PT', zh: 'zh-CN', ru: 'ru-RU', nl: 'nl-NL',
};
/** Code de langue pour les dates, heures et nombres (`toLocaleDateString(locale())`). */
export const locale = () => LOCALES[current];
