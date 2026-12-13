/** Séries : semaine en cours, grilles de points, statistiques par habitude. Fonctions pures et testées. */
import { localDay } from './progression';
import { tr } from '@/i18n/tr';

export const WEEK_LABELS = [tr('Lun'), tr('Mar'), tr('Mer'), tr('Jeu'), tr('Ven'), tr('Sam'), tr('Dim')];

const dayOffset = (base: Date, delta: number) => {
  const d = new Date(base.getFullYear(), base.getMonth(), base.getDate() + delta);
  return localDay(d);
};

/** Les 7 jours de la semaine en cours, du lundi au dimanche. */
export function currentWeek(now = new Date()) {
  const monday = (now.getDay() + 6) % 7;
  return WEEK_LABELS.map((label, i) => {
    const day = dayOffset(now, i - monday);
    return { label, day, date: Number(day.slice(8)), isToday: i === monday, isFuture: i > monday };
  });
}

/** Les n derniers jours, du plus ancien au plus récent (aujourd'hui inclus). */
export function lastDays(n: number, now = new Date()) {
  return Array.from({ length: n }, (_, i) => dayOffset(now, i - (n - 1)));
}

/** Prochain palier de série : 3, 7, 14, 30, 60, 100, 365 jours. */
export function nextMilestone(streak: number) {
  return [3, 7, 14, 30, 60, 100, 365].find((m) => m > streak) ?? streak + 100;
}

export interface HabitStats {
  doneDays: number; // jours validés sur la période
  streak: number; // jours consécutifs jusqu'à aujourd'hui (ou hier si pas encore fait aujourd'hui)
  grid: boolean[]; // 35 derniers jours
  doneToday: boolean;
}

export function habitStats(log: Record<string, string[]>, questId: string, period = 60, now = new Date()): HabitStats {
  const days = lastDays(period, now);
  const has = (d: string) => (log[d] ?? []).includes(questId);
  const doneDays = days.filter(has).length;
  const today = days[days.length - 1];
  let i = days.length - 1;
  if (!has(today)) i -= 1;
  let streak = 0;
  while (i >= 0 && has(days[i])) {
    streak++;
    i--;
  }
  return { doneDays, streak, grid: lastDays(35, now).map(has), doneToday: has(today) };
}

/** Intensité 0 à 3 d'une journée selon les XP gagnés, pour la grille de points. */
export const level = (xp: number) => (xp <= 0 ? 0 : xp < 40 ? 1 : xp < 90 ? 2 : 3);
