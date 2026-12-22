import { Platform } from 'react-native';

import { tr } from '@/i18n/tr';

import { isDark } from './mode';

// Identité Liberate : Poppins, violet du logo, une couleur par domaine.

// Style « pastel » : fond lavande (indigo en sombre), cartes blanches ou pastel très arrondies, actions
// principales en pilule noire (violette en sombre), barre d'onglets noire flottante. Le violet reste la couleur de la marque ; le corail sert aux
// écrans d'accueil et d'inscription.
const light = {
  /** Fond de tous les écrans. */
  bg: '#E5E2F7',
  /** Cartes, boutons ronds, champs posés sur le fond. */
  surface: '#FFFFFF',
  /** Fond des actions principales et des choix sélectionnés : le texte dessus est `white`. */
  dark: '#1E1F22',
  darkSoft: 'rgba(30,31,34,0.72)',
  /** Texte et icônes. */
  ink: '#1E1F22',
  muted: '#5F5B6E',
  line: '#D3CCEB',
  card: '#FFFFFF',
  /** Violet de la marque, en aplat (texte `white` dessus). Pour un texte ou une icône : `accent`. */
  brand: '#7C39D6',
  accent: '#7C39D6',
  /** Texte violet posé sur `brandSoft`. */
  accentInk: '#55259C',
  brandLight: '#A762F5',
  brandSoft: '#F1E9FC',
  ringTrack: '#D3CCEB',
  danger: '#B82A1C',
  dangerFill: '#D93A2B',
  dangerSoft: '#FDECEC',
  success: '#146B3B',
  successFill: '#1F9D57',
  white: '#FFFFFF',
  bar: '#16161B',
  barMuted: '#9A9AA3',
  coral: '#F0806F',
  coralDark: '#CC4A37',
  field: '#EDEAF9',
  /** Panneau teinté, un cran plus marqué que `field`. */
  panel: '#F1ECFB',
  /** Poignées, interrupteurs éteints, ronds à cocher. */
  handle: '#CFCBDF',
  placeholder: '#67637A',
  /** Texte posé sur un aplat pastel ou blanc fixe : reste foncé dans les deux thèmes. */
  onPastel: '#1E1F22',
  onPastelMuted: 'rgba(30,31,34,0.72)',
};

const night: typeof light = {
  bg: '#1D153A',
  surface: '#2B2150',
  dark: '#7C39D6',
  darkSoft: 'rgba(243,240,255,0.76)',
  ink: '#F4F1FF',
  muted: '#B4ADD0',
  line: '#40356B',
  card: '#2B2150',
  brand: '#7C39D6',
  accent: '#C39BFF',
  accentInk: '#DCC6FF',
  brandLight: '#A762F5',
  brandSoft: '#3D2A72',
  ringTrack: '#40356B',
  danger: '#FF9486',
  dangerFill: '#D93A2B',
  dangerSoft: '#4A2138',
  success: '#5FD79A',
  successFill: '#1F9D57',
  white: '#FFFFFF',
  bar: '#100B24',
  barMuted: '#9A9AA3',
  coral: '#F0806F',
  coralDark: '#CC4A37',
  field: '#382C62',
  panel: '#35295F',
  handle: '#5B4F87',
  placeholder: '#A19ABF',
  onPastel: '#1E1F22',
  onPastelMuted: 'rgba(30,31,34,0.72)',
};

export { isDark } from './mode';
/** Les deux palettes, pour les tests de contraste. */
export const palettes = { light, night };
export const colors = isDark ? night : light;

/** Aplats pastel des cartes (défi du jour, quêtes), un par domaine. Le texte posé dessus est `onPastel`, en clair comme en sombre. */
export const pastel = {
  lavender: '#C3B3FF',
  orange: '#FFC468',
  sky: '#B3CCFF',
  pink: '#F8B4EE',
  mint: '#A9E5C6',
  coral: '#F7B1A6',
} as const;

export const domainPastel: Record<'corps' | 'esprit' | 'liens' | 'fun', string> = {
  corps: pastel.orange,
  esprit: pastel.sky,
  liens: pastel.pink,
  fun: pastel.mint,
};

/** Haut des en-têtes de quête : pastel en clair, version profonde du même ton en sombre (texte `ink` dessus). */
export const domainHero: typeof domainPastel = isDark ? { corps: '#7A5220', esprit: '#35508C', liens: '#7C3874', fun: '#246A50' } : domainPastel;

export type DomainId = 'corps' | 'esprit' | 'liens' | 'fun';

export const domains: Record<DomainId, { label: string; color: string; hint: string }> = {
  corps: { label: tr('Corps'), color: '#FF5A3C', hint: tr('salle, calories, sommeil') },
  esprit: { label: tr('Esprit'), color: '#3D7BFF', hint: tr('apprentissage, moral') },
  liens: { label: tr('Liens'), color: '#E83F8A', hint: tr('famille, amis, couple') },
  fun: { label: tr('Fun'), color: '#D99A00', hint: tr('sorties, déconnexion') },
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
  shadowColor: '#1E1F22',
  shadowOpacity: isDark ? 0.3 : 0.06,
  shadowRadius: 16,
  shadowOffset: { width: 0, height: 6 },
  elevation: 2,
} as const;
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 28 } as const;
