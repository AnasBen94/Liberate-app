import type { TKey } from '@/i18n';

/** Moments proposés pour le rappel du jour (minutes depuis minuit). */
export const MOMENTS: { key: TKey; at: number; icon: 'sun' | 'food' | 'sunset' | 'moon' }[] = [
  { key: 'momentMorning', at: 7 * 60 + 30, icon: 'sun' },
  { key: 'momentNoon', at: 12 * 60 + 30, icon: 'food' },
  { key: 'momentEvening', at: 18 * 60, icon: 'sunset' },
  { key: 'momentNight', at: 20 * 60 + 30, icon: 'moon' },
];

/** Début et fin possibles des heures de silence. */
export const QUIET_STARTS = [21 * 60, 22 * 60, 22 * 60 + 30, 23 * 60];
export const QUIET_ENDS = [6 * 60 + 30, 7 * 60, 8 * 60, 9 * 60];

/** Pour un mineur, le matin commence à 8 h : le silence s'arrête à cette heure-là. */
export const momentsFor = (minor: boolean) => MOMENTS.map((m) => (minor && m.key === 'momentMorning' ? { ...m, at: 8 * 60 } : m));
