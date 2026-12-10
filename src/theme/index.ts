// Identité Liberate : Poppins, violet du logo, une couleur par domaine.

// Style « sable » : fond beige chaud, feuilles et cartes blanches arrondies, actions principales
// en pilule noire, barre d'onglets noire. Le violet est réservé à la marque (logo, XP, accents).
export const colors = {
  bg: '#F2EDE6',
  surface: '#FFFFFF',
  dark: '#1E1F22',
  darkSoft: 'rgba(30,31,34,0.72)',
  ink: '#1E1F22',
  muted: '#6B6760',
  line: '#ECE6DE',
  card: '#FFFFFF',
  brand: '#7C39D6',
  brandLight: '#A762F5',
  brandSoft: '#F1E9FC',
  ringTrack: '#E7E2F1',
  danger: '#D93A2B',
  success: '#1F9D57',
  white: '#FFFFFF',
  bar: '#111113',
  barMuted: '#9A9A9A',
} as const;

export type DomainId = 'corps' | 'esprit' | 'liens' | 'fun';

export const domains: Record<DomainId, { label: string; color: string; hint: string }> = {
  corps: { label: 'Corps', color: '#FF5A3C', hint: 'salle, calories, sommeil' },
  esprit: { label: 'Esprit', color: '#3D7BFF', hint: 'apprentissage, moral' },
  liens: { label: 'Liens', color: '#E83F8A', hint: 'famille, amis, couple' },
  fun: { label: 'Fun', color: '#D99A00', hint: 'sorties, déconnexion' },
};

export const fonts = {
  regular: 'Poppins_400Regular',
  medium: 'Poppins_500Medium',
  semibold: 'Poppins_600SemiBold',
  bold: 'Poppins_700Bold',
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
