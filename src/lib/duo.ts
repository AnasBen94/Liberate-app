import { tr } from '@/i18n/tr';

import { daysBetween, weekKey } from './progression';
import type { Quest } from './types';

/**
 * Quête à deux : deux amis, une petite quête par jour, une série commune. Elle avance seulement les jours où
 * les deux l'ont faite. Pas de reproche : un jour manqué par semaine est pardonné, et on ne dit jamais qui a raté.
 */

export type DuoQuestId = 'marche' | 'bouger' | 'lire' | 'appel' | 'dehors' | 'sans-tel';

export const DUO_QUESTS: Record<DuoQuestId, { title: string; detail: string; minutes: number; xp: number; tip: string }> = {
  marche: { title: tr('Marcher 15 minutes'), detail: tr('Où tu veux, à ton rythme'), minutes: 15, xp: 15, tip: tr('Sors sans écouteurs une fois sur deux : tu remarqueras plus de choses.') },
  bouger: { title: tr('Bouger 10 minutes'), detail: tr('Étirements, danse, escaliers : tout compte'), minutes: 10, xp: 15, tip: tr('Mets une musique que tu aimes et arrête-toi quand elle finit. C’est déjà gagné.') },
  lire: { title: tr('Lire 10 pages'), detail: tr('Un livre, une BD ou un magazine'), minutes: 15, xp: 15, tip: tr('Laisse le livre là où tu poses ton téléphone le soir.') },
  appel: { title: tr('Appeler quelqu’un'), detail: tr('5 minutes de vraie voix'), minutes: 10, xp: 15, tip: tr('Appelle en marchant : c’est plus facile de commencer.') },
  dehors: { title: tr('Prendre l’air sans but'), detail: tr('10 minutes dehors, même s’il fait gris'), minutes: 10, xp: 15, tip: tr('Regarde le ciel, un arbre, une façade. C’est tout ce qu’il y a à faire.') },
  'sans-tel': { title: tr('Une heure sans téléphone'), detail: tr('Dans un tiroir ou en mode avion'), minutes: 60, xp: 20, tip: tr('Décide avant de commencer ce que tu feras à la place.') },
};
export const DUO_QUEST_IDS = Object.keys(DUO_QUESTS) as DuoQuestId[];

/**
 * Petits mots laissés dans le coffre de l'autre. Des phrases prêtes, jamais de texte libre : rien à modérer,
 * et rien de blessant à recevoir.
 */
export const DUO_WORDS = {
  bravo: tr('Bravo, tu déchires !'),
  equipe: tr('On forme une belle équipe.'),
  force: tr('On ne lâche rien.'),
  demain: tr('Même heure demain ?'),
  merci: tr('Merci d’être là.'),
  voir: tr('On se voit bientôt ?'),
} as const;
export type DuoWord = keyof typeof DUO_WORDS;
export const isDuoWord = (w: unknown): w is DuoWord => typeof w === 'string' && w in DUO_WORDS;

/** Duos en même temps, au plus : au-delà, ça devient une corvée. */
export const DUO_MAX = 3;
/** Bonus quand les deux ont fait la leur. */
export const DUO_BONUS_XP = 10;

export interface Duo {
  id: string;
  friendId: string;
  quest: DuoQuestId;
  status: 'pending' | 'active';
  /** C'est moi qui ai proposé. */
  mine: boolean;
  /** Jours où les deux l'ont faite (AAAA-MM-JJ). */
  days: string[];
  meToday: boolean;
  friendToday: boolean;
  /** Le mot de l'autre pour aujourd'hui, visible seulement une fois ma quête faite. */
  word: DuoWord | null;
}

const minus = (day: string, n: number) => {
  const [y, m, d] = day.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d - n)).toISOString().slice(0, 10);
};

/**
 * Série commune : nombre de jours réussis à deux, en remontant depuis aujourd'hui (ou hier si la journée n'est pas
 * finie). Un seul jour manqué par semaine, du lundi au dimanche, ne casse rien : il ne compte simplement pas.
 */
export function duoStreak(days: string[], today: string): number {
  const ok = new Set(days.filter((d) => daysBetween(d, today) >= 0));
  if (!ok.size) return 0;
  const first = [...ok].sort()[0];
  const forgiven = new Set<string>();
  let n = 0;
  for (let day = ok.has(today) ? today : minus(today, 1); day >= first; day = minus(day, 1)) {
    if (ok.has(day)) {
      n += 1;
      continue;
    }
    const week = weekKey(day);
    if (forgiven.has(week)) break;
    forgiven.add(week);
  }
  return n;
}

export const duoQuestId = (duoId: string) => `duo-${duoId}`;
export const isDuoQuest = (questId: string) => questId.startsWith('duo-');

/** Les duos en cours deviennent des quêtes du jour comme les autres : même minuteur, même coffre, même série. */
export const duoQuest = (d: Duo): Quest => ({
  id: duoQuestId(d.id),
  domain: 'liens',
  title: DUO_QUESTS[d.quest].title,
  detail: tr('À deux · {0}', DUO_QUESTS[d.quest].detail),
  xp: DUO_QUESTS[d.quest].xp,
  coachDone: tr('Ta part est faite. À deux, on tient plus longtemps.'),
});

/** On peut encourager l'autre une fois par jour, entre 8 h et 22 h. */
export const nudgeOpen = (now: Date) => now.getHours() >= 8 && now.getHours() < 22;
