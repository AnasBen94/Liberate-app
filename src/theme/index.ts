import { Platform } from 'react-native';

import { tr } from '@/i18n/tr';

// Identité Liberate : Poppins, violet du logo, une couleur par domaine.

// Style « pastel » : fond clair, cartes blanches ou pastel très arrondies, actions principales en pilule
// noire, barre d'onglets noire flottante. Le violet reste la couleur de la marque ; le corail sert aux
// écrans d'accueil et d'inscription.
export const colors = {
  bg: '#F4F3F0',
  surface: '#FFFFFF',
  dark: '#1E1F22',
  darkSoft: 'rgba(30,31,34,0.72)',
  ink: '#1E1F22',
  muted: '#6B6760',
  line: '#E6E3DE',
  card: '#FFFFFF',
  brand: '#7C39D6',
  brandLight: '#A762F5',
  brandSoft: '#F1E9FC',
  ringTrack: '#E7E2F1',
  danger: '#D93A2B',
  success: '#1F9D57',
  white: '#FFFFFF',
  bar: '#16161B',
  barMuted: '#9A9AA3',
  coral: '#F0806F',
  coralDark: '#CC4A37',
  field: '#EBE9E4',
} as const;

/** Aplats pastel des cartes (défi du jour, quêtes), un par domaine. Le texte posé dessus reste `ink`. */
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
  shadowOpacity: 0.06,
  shadowRadius: 16,
  shadowOffset: { width: 0, height: 6 },
  elevation: 2,
} as const;
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 28 } as const;
