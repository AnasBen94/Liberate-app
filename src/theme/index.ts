// Identité Liberate : fond blanc, Poppins, violet du logo, une couleur par domaine.

export const colors = {
  bg: '#FFFFFF',
  ink: '#111114',
  muted: '#6B6B76',
  line: '#ECECF1',
  card: '#F5F5F8',
  brand: '#7C39D6',
  brandLight: '#A762F5',
  brandSoft: '#F1E9FC',
  ringTrack: '#E7E2F1',
  danger: '#D93A2B',
  success: '#1F9D57',
  white: '#FFFFFF',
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

export const radius = { sm: 12, md: 16, lg: 20, xl: 24, pill: 999 } as const;
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 28 } as const;
