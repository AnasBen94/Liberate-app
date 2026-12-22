import { Platform } from 'react-native';

import { tr } from '@/i18n/tr';

import { isDark } from './mode';

// Identité Liberate : Poppins et violet, rien d'autre. Chaque domaine a sa nuance de violet.

// Style « pastel » : fond blanc (indigo en sombre), cartes lavande très claires ou pastel, très arrondies, actions
// principales en pilule violet clair à texte foncé, barre d'onglets en verre. Tout est violet ; le rouge est réservé
// aux erreurs et aux suppressions.
const light = {
  /** Fond de tous les écrans. */
  bg: '#FFFFFF',
  /** Cartes, boutons ronds, champs posés sur le fond. */
  surface: '#F6F3FF',
  /** Fond des actions principales et des choix sélectionnés : un violet clair, avec du texte `onBrand` dessus (jamais blanc). */
  dark: '#AC8FF2',
  darkSoft: 'rgba(33,23,74,0.74)',
  /** Texte et icônes. */
  ink: '#21174A',
  muted: '#5D5480',
  line: '#DDD4F5',
  card: '#F6F3FF',
  /** Violet de la marque, en aplat (texte `onBrand` dessus). Pour un texte, une icône ou un contour : `accent`. */
  brand: '#AC8FF2',
  /** Un cran plus foncé que `brand` : un texte fin doit rester lisible sur le lavande. */
  accent: '#7C39D6',
  /** Texte violet posé sur `brandSoft`. */
  accentInk: '#6A2FC2',
  brandLight: '#C9B8FA',
  brandSoft: '#E9DFFD',
  ringTrack: '#E0D8F7',
  danger: '#B82A1C',
  dangerFill: '#D93A2B',
  dangerSoft: '#FDECEC',
  success: '#6B2FC4',
  successFill: '#AC8FF2',
  white: '#FFFFFF',
  field: '#EBE4FC',
  /** Fenêtre qui monte du bas, et encadré posé dedans. */
  sheet: '#FFFFFF',
  inset: '#F6F3FF',
  /** Panneau teinté, un cran plus marqué que `field`. */
  panel: '#F0EBFD',
  /** Poignées, interrupteurs éteints, ronds à cocher. */
  handle: '#CFC8E6',
  placeholder: '#67637A',
  /** Texte et icônes posés sur `brand` ou `dark`, dans les deux thèmes. */
  onBrand: '#21174A',
  /** Texte posé sur un aplat pastel ou blanc fixe : reste foncé dans les deux thèmes. */
  onPastel: '#21174A',
  onPastelMuted: 'rgba(33,23,74,0.84)',
};

const night: typeof light = {
  bg: '#1D153A',
  surface: '#2B2150',
  dark: '#AC8FF2',
  darkSoft: 'rgba(243,240,255,0.76)',
  ink: '#F4F1FF',
  muted: '#B4ADD0',
  line: '#40356B',
  card: '#2B2150',
  brand: '#AC8FF2',
  accent: '#C39BFF',
  accentInk: '#DCC6FF',
  brandLight: '#C9B8FA',
  brandSoft: '#3D2A72',
  ringTrack: '#40356B',
  danger: '#FF9486',
  dangerFill: '#D93A2B',
  dangerSoft: '#4A2138',
  success: '#D3B4FF',
  successFill: '#AC8FF2',
  white: '#FFFFFF',
  field: '#382C62',
  sheet: '#2B2150',
  inset: '#1D153A',
  panel: '#35295F',
  handle: '#5B4F87',
  placeholder: '#A19ABF',
  onBrand: '#21174A',
  onPastel: '#21174A',
  onPastelMuted: 'rgba(33,23,74,0.84)',
};

export { isDark } from './mode';
/** Les deux palettes, pour les tests de contraste. */
export const palettes = { light, night };
export const colors = isDark ? night : light;

/** Les nuances de violet des grandes surfaces. Le texte posé dessus est `onPastel`, en clair comme en sombre. */
export const pastel = {
  violet: '#AC8FF2',
  /** Tire vers le bleu. */
  iris: '#BDB2FB',
  /** Tire vers le rose. */
  mauve: '#D6BBFA',
  /** Le plus clair. */
  lilas: '#E2D5FD',
  /** Violet plus doux, pour les grandes cartes. */
  lavender: '#C9B8FA',
} as const;

export const domainPastel: Record<'corps' | 'esprit' | 'liens' | 'fun', string> = {
  corps: pastel.iris,
  esprit: pastel.violet,
  liens: pastel.mauve,
  fun: pastel.lilas,
};

/** Haut des en-têtes de quête : pastel en clair, version profonde du même ton en sombre (texte `ink` dessus). */
export const domainHero: typeof domainPastel = isDark ? { corps: '#4C44A8', esprit: '#5D45B4', liens: '#70429F', fun: '#5A4A94' } : domainPastel;

export type DomainId = 'corps' | 'esprit' | 'liens' | 'fun';

/** Violets vifs des domaines : lisibles sur une carte claire comme sur une carte sombre, et sous une icône blanche. */
export const domains: Record<DomainId, { label: string; color: string; hint: string }> = {
  corps: { label: tr('Corps'), color: '#7D6BEF', hint: tr('salle, calories, sommeil') },
  esprit: { label: tr('Esprit'), color: '#9470F5', hint: tr('apprentissage, moral') },
  liens: { label: tr('Liens'), color: '#A866E6', hint: tr('famille, amis, couple') },
  fun: { label: tr('Fun'), color: '#8A63D2', hint: tr('sorties, déconnexion') },
};

// Poppins n'a ni cyrillique, ni arabe, ni chinois. Sur téléphone, le système prend le relais tout seul ;
// sur le web, on lui indique une police sans empattement plutôt que la police par défaut du navigateur.
const face = (name: string) => (Platform.OS === 'web' ? `${name}, system-ui, -apple-system, 'Segoe UI', Roboto, 'Noto Sans', sans-serif` : name);

export const fonts = {
  regular: face('Poppins_400Regular'),
  medium: face('Poppins_500Medium'),
  semibold: face('Poppins_600SemiBold'),
  bold: face('Poppins_700Bold'),
} as const;

export const radius = { sm: 12, md: 16, lg: 22, xl: 28, pill: 999 } as const;

export const shadow = {
  shadowColor: '#21174A',
  shadowOpacity: isDark ? 0.3 : 0.06,
  shadowRadius: 16,
  shadowOffset: { width: 0, height: 6 },
  elevation: 2,
} as const;
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 28 } as const;
