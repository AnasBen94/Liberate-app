import { tr } from '@/i18n/tr';

import { DUO_QUESTS, type DuoQuestId } from './duo';
import { daysBetween } from './progression';

/**
 * Le chiffre qui compte pour Liberate : le temps rendu à la vraie vie, pas le temps passé dans l'appli.
 * C'est une estimation, à partir de la durée habituelle de chaque quête validée. Noter un repas ou une humeur
 * se fait sur le téléphone : ça ne compte pas.
 */
const MINUTES: Record<string, number> = { gym: 60, learn: 25, family: 15, friend: 10, couple: 90, outing: 60, screen: 60, irl: 120 };

export function questMinutes(id: string): number {
  if (id.startsWith('duo-')) return DUO_QUESTS[id.slice(4) as DuoQuestId]?.minutes ?? 0;
  return MINUTES[id] ?? 0;
}

/** Minutes estimées sur les `n` derniers jours, aujourd'hui compris. */
export function lifeMinutes(log: Record<string, string[]>, today: string, n: number): number {
  let total = 0;
  for (const [day, ids] of Object.entries(log)) {
    const gap = daysBetween(day, today);
    if (gap < 0 || gap >= n) continue;
    for (const id of ids) total += questMinutes(id);
  }
  return total;
}

/** « 45 min », « 6 h », « 6 h 30 » : arrondi au quart d'heure, puisque c'est une estimation. */
export function fmtLife(min: number): string {
  if (min < 60) return `${min} min`;
  const r = Math.round(min / 15) * 15;
  const m = r % 60;
  return m ? `${Math.floor(r / 60)} h ${String(m).padStart(2, '0')}` : `${Math.floor(r / 60)} h`;
}

const minus = (day: string, n: number) => {
  const [y, m, d] = day.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d - n)).toISOString().slice(0, 10);
};

/**
 * Le souvenir au fond du coffre : un vrai moment de la personne plutôt qu'un objet virtuel. Le choix change
 * d'un jour à l'autre. `titleOf` donne le titre d'une quête du journal, ou null si on ne le connaît plus.
 */
export function souvenir(log: Record<string, string[]>, today: string, questId: string, titleOf: (id: string) => string | null): string | null {
  const options: string[] = [];
  const count = Object.entries(log).filter(([d, ids]) => d <= today && d.slice(0, 7) === today.slice(0, 7) && ids.includes(questId)).length;
  const title = titleOf(questId);
  if (title && count >= 3) options.push(tr('« {0} », déjà {1} fois ce mois-ci.', title, count));
  for (const [n, text] of [[7, tr('Il y a une semaine : « {0} ». Tu continues.')], [30, tr('Il y a un mois : « {0} ». Regarde le chemin.')]] as const) {
    const old = (log[minus(today, n)] ?? []).map(titleOf).find(Boolean);
    if (old) options.push(text.replace('{0}', old));
  }
  const month = lifeMinutes(log, today, 30);
  if (month >= 120) options.push(tr('Environ {0} dans la vraie vie en 30 jours.', fmtLife(month)));
  const ever = Object.entries(log).reduce((a, [d, ids]) => a + (d <= today ? ids.filter((x) => x === questId).length : 0), 0);
  if (title && ever === 1) options.push(tr('Ta toute première fois : « {0} ».', title));
  if (!options.length) return null;
  const [, m, d] = today.split('-').map(Number);
  return options[(m * 31 + d) % options.length];
}

/* ------------------------------------------------------------------ défi 14 jours */

export const DETOX_DAYS = 14;

export interface Detox {
  /** Premier jour (AAAA-MM-JJ). */
  start: string;
  /** Temps d'écran moyen avant de commencer, en minutes par jour (lu dans les réglages du téléphone). */
  before: number;
  /** Jours notés : tenu ou non. */
  days: Record<string, boolean>;
  /** Temps d'écran moyen à la fin. */
  after: number | null;
}

/** Numéro du jour, de 1 à 14 ; 15 et plus : le défi est terminé. */
export const detoxDay = (d: Pick<Detox, 'start'>, today: string) => Math.max(1, daysBetween(d.start, today) + 1);
export const detoxOver = (d: Pick<Detox, 'start'>, today: string) => detoxDay(d, today) > DETOX_DAYS;
export const detoxHeld = (d: Pick<Detox, 'days'>) => Object.values(d.days).filter(Boolean).length;
/** Minutes gagnées par jour (0 si l'écran n'a pas baissé). */
export const detoxSaved = (d: Pick<Detox, 'before' | 'after'>) => (d.after == null ? 0 : Math.max(0, d.before - d.after));
