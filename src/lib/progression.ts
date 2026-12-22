import { tr } from '@/i18n/tr';
/** XP, niveaux (métamorphose du papillon), séries et coffres à récompense variable. */

export const STAGES = [
  'Œuf',
  tr('Chenille'),
  tr('Chenille curieuse'),
  tr('Chenille vorace'),
  tr('Cocon'),
  tr('Cocon qui bouge'),
  tr('Éclosion'),
  tr('Jeune papillon'),
  tr('Papillon'),
  tr('Papillon légendaire'),
] as const;

export const MAX_LEVEL = STAGES.length;
export const xpNeeded = (level: number) => 100 + (level - 1) * 60;
export const stageName = (level: number) => STAGES[Math.min(MAX_LEVEL, Math.max(1, level)) - 1];

export function addXp(state: { xp: number; level: number }, gain: number) {
  let { xp, level } = state;
  xp += gain;
  let leveledUp = false;
  while (level < MAX_LEVEL && xp >= xpNeeded(level)) {
    xp -= xpNeeded(level);
    level += 1;
    leveledUp = true;
  }
  if (level === MAX_LEVEL) xp = Math.min(xp, xpNeeded(MAX_LEVEL));
  return { xp, level, leveledUp };
}

export type BadgeId = 'flamme' | 'eclair' | 'coeur' | 'papillon-dore';
export const BADGES: Record<BadgeId, { label: string; color: string; rare: boolean }> = {
  flamme: { label: tr('Le badge Flamme'), color: '#CF5FD2', rare: false },
  eclair: { label: tr('Le badge Éclair'), color: '#9470F5', rare: false },
  coeur: { label: tr('Le badge Cœur'), color: '#E83F8A', rare: false },
  'papillon-dore': { label: tr('Le papillon doré'), color: '#D99A00', rare: true },
};

export type ChestTier = 'Commun' | 'Rare' | 'Légendaire';
export interface ChestResult {
  tier: ChestTier;
  badge: BadgeId | null;
  bonusXp: number;
}

/**
 * Récompense variable. Le premier coffre est toujours rare pour marquer le jour 1.
 * Aucun coffre ne s'achète : récompenses gagnées uniquement par des actions réelles.
 */
export function openChest(owned: BadgeId[], first: boolean, rand: () => number = Math.random): ChestResult {
  const free = (['flamme', 'eclair', 'coeur'] as BadgeId[]).filter((b) => !owned.includes(b));
  const p = first ? 0.2 : rand();
  if (p < 0.07 && !owned.includes('papillon-dore')) return { tier: 'Légendaire', badge: 'papillon-dore', bonusXp: 50 };
  if (p < 0.35 && free.length) return { tier: 'Rare', badge: free[Math.floor(rand() * free.length)], bonusXp: 0 };
  return { tier: 'Commun', badge: null, bonusXp: 5 + Math.floor(rand() * 4) * 5 };
}

/** Date locale AAAA-MM-JJ (jamais toISOString, qui passe en UTC). */
export function localDay(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function daysBetween(a: string, b: string) {
  const [ya, ma, da] = a.split('-').map(Number);
  const [yb, mb, db] = b.split('-').map(Number);
  return Math.round((Date.UTC(yb, mb - 1, db) - Date.UTC(ya, ma - 1, da)) / 86400000);
}

/** Série : +1 si la dernière quête date d'hier, inchangée si c'est aujourd'hui, repart à 1 sinon. */
export function nextStreak(streak: number, lastDay: string | null, today: string) {
  if (!lastDay) return 1;
  const gap = daysBetween(lastDay, today);
  if (gap === 0) return Math.max(1, streak);
  if (gap === 1) return streak + 1;
  return 1;
}

/* ------------------------------------------------------------------ gels de série */

/** Gels offerts chaque lundi : 1 pour un adulte, 2 pour un 15-17 ans ; jamais plus de 2 en réserve. */
export const FREEZE_CAP = 2;
export const freezesPerWeek = (minor: boolean) => (minor ? 2 : 1);

/** Lundi de la semaine d'un jour (AAAA-MM-JJ), qui sert de clé de semaine. */
export function weekKey(day: string) {
  const [y, m, d] = day.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  const back = (date.getUTCDay() + 6) % 7;
  date.setUTCDate(date.getUTCDate() - back);
  return date.toISOString().slice(0, 10);
}

/** Réserve de gels après la recharge du lundi (une seule recharge par semaine). */
export function refillFreezes(stock: number, lastWeek: string | null, today: string, minor: boolean) {
  const week = weekKey(today);
  if (lastWeek === week) return { stock, week };
  return { stock: Math.min(FREEZE_CAP, stock + freezesPerWeek(minor)), week };
}

/**
 * Série après une quête, gels compris : les jours manqués sont couverts automatiquement
 * s'il reste assez de gels (comme Duolingo), sinon la série repart à 1.
 */
export function applyStreak(streak: number, lastDay: string | null, today: string, freezes: number) {
  if (!lastDay) return { streak: 1, used: 0, frozen: [] as string[] };
  const gap = daysBetween(lastDay, today);
  if (gap <= 0) return { streak: Math.max(1, streak), used: 0, frozen: [] };
  if (gap === 1) return { streak: streak + 1, used: 0, frozen: [] };
  const missed = gap - 1;
  if (streak > 0 && missed <= freezes) {
    const frozen = Array.from({ length: missed }, (_, i) => addDays(lastDay, i + 1));
    return { streak: streak + 1, used: missed, frozen };
  }
  return { streak: 1, used: 0, frozen: [] };
}

function addDays(day: string, n: number) {
  const [y, m, d] = day.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}
