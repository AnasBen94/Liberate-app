/**
 * Clair ou sombre. Comme pour la langue (voir i18n/tr.ts), le choix est lu au démarrage, avant le reste du
 * code : toutes les feuilles de style sont ainsi créées une seule fois, avec les bonnes couleurs.
 * Changer de thème redémarre l'appli (moins d'une seconde), sans rien perdre : tout est enregistré.
 */
import { Appearance, Platform } from 'react-native';

export type ThemeChoice = 'auto' | 'light' | 'dark';
export type Scheme = 'light' | 'dark';

const FILE_NAME = 'liberate-theme.txt';
const WEB_KEY = 'liberate-theme';

export const isThemeChoice = (v: unknown): v is ThemeChoice => v === 'auto' || v === 'light' || v === 'dark';

/** Thème à afficher : le choix fait dans les réglages, sinon celui du téléphone (clair s'il ne le dit pas). */
export const resolveScheme = (choice: ThemeChoice, device: string | null | undefined): Scheme =>
  choice === 'auto' ? (device === 'dark' ? 'dark' : 'light') : choice;

function themeFile(): { textSync(): string; write(s: string): Promise<void> | void; create(): void; exists: boolean } | null {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { File, Paths } = require('expo-file-system') as typeof import('expo-file-system');
    return new File(Paths.document, FILE_NAME) as never;
  } catch {
    return null;
  }
}

function readChoice(): ThemeChoice {
  try {
    const v = Platform.OS === 'web' ? globalThis.localStorage?.getItem(WEB_KEY) : themeFile()?.exists ? themeFile()?.textSync().trim() : null;
    if (isThemeChoice(v)) return v;
  } catch {
    // rien d'enregistré : on suit le téléphone
  }
  return 'auto';
}

const deviceScheme = () => {
  try {
    return Appearance.getColorScheme();
  } catch {
    return null;
  }
};

let choice = readChoice();

/** Thème de ce lancement. Ne change pas tant que l'appli n'a pas redémarré. */
export const scheme: Scheme = resolveScheme(choice, deviceScheme());
export const isDark = scheme === 'dark';

// Clavier, feuilles natives, menus et verre d'Apple suivent aussi le choix fait dans l'appli.
if (Platform.OS !== 'web' && choice !== 'auto') {
  try {
    Appearance.setColorScheme(choice);
  } catch {
    // anciennes versions : le système garde son thème
  }
}

export const themeChoice = () => choice;

async function reload() {
  try {
    if (Platform.OS === 'web') {
      globalThis.location?.reload();
      return;
    }
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { reloadAppAsync } = require('expo') as typeof import('expo');
    await reloadAppAsync('theme');
  } catch {
    // en test : rien à redémarrer
  }
}

/** Enregistre le choix, et redémarre l'appli seulement si les couleurs à l'écran doivent changer. */
export async function applyTheme(next: ThemeChoice) {
  choice = next;
  try {
    if (Platform.OS === 'web') globalThis.localStorage?.setItem(WEB_KEY, next);
    else {
      const f = themeFile();
      if (f && !f.exists) f.create();
      await f?.write(next);
      // « Auto » rend la main au téléphone, pour pouvoir relire son vrai thème juste après.
      Appearance.setColorScheme(next);
      if (next === 'auto') await new Promise((r) => setTimeout(r, 200));
    }
  } catch {
    // tant pis : le thème du téléphone sera repris au prochain lancement
  }
  if (resolveScheme(next, deviceScheme()) !== scheme) await reload();
}

/** Au retour dans l'appli : si le téléphone est passé en sombre (ou en clair) entre-temps, on suit. */
export async function followDevice() {
  if (choice === 'auto' && resolveScheme('auto', deviceScheme()) !== scheme) await reload();
}
