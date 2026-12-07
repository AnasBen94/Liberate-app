/** XP, niveaux (métamorphose du papillon), séries et coffres à récompense variable. */

export const STAGES = [
  'Œuf',
  'Chenille',
  'Chenille curieuse',
  'Chenille vorace',
  'Cocon',
  'Cocon qui bouge',
  'Éclosion',
  'Jeune papillon',
  'Papillon',
  'Papillon légendaire',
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
  flamme: { label: 'Le badge Flamme', color: '#FF5A3C', rare: false },
  eclair: { label: 'Le badge Éclair', color: '#3D7BFF', rare: false },
  coeur: { label: 'Le badge Cœur', color: '#E83F8A', rare: false },
  'papillon-dore': { label: 'Le papillon doré', color: '#D99A00', rare: true },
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
