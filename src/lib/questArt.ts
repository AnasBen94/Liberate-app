import type { DomainId } from '@/theme';

import type { GoalId } from './types';

/**
 * Quel dessin de la collection d'Anas pour quelle quête. Quand il y en a plusieurs, ils tournent d'un jour à
 * l'autre : la même quête ne montre pas la même image deux jours de suite, et reste la même toute la journée.
 */
export type QuestArtId =
  | 'lettre' | 'message' | 'appel' | 'telephone' | 'sortie' | 'cafe' | 'carte' | 'decouvrir'
  | 'cible' | 'repas' | 'salle' | 'sac' | 'relax' | 'lune' | 'eau' | 'zen' | 'inquiet' | 'neutre' | 'heureux';

const FOR: Record<string, QuestArtId[]> = {
  friend: ['lettre', 'message'],
  family: ['appel', 'telephone'],
  couple: ['sortie', 'cafe'],
  outing: ['carte', 'cafe', 'decouvrir'],
  learn: ['cible'],
  screen: ['relax'],
  meal: ['repas'],
  gym: ['salle', 'sac'],
  sleep: ['lune'],
  mood: ['heureux'],
  // Quêtes à deux : une activité, un dessin.
  'duo-marche': ['decouvrir'],
  'duo-bouger': ['sac'],
  'duo-lire': ['cible'],
  'duo-appel': ['appel'],
  'duo-dehors': ['carte'],
  'duo-sans-tel': ['relax'],
};

/** Un dessin par domaine : accueil, filtres, bilan. */
export const DOMAIN_ART: Record<DomainId, QuestArtId> = { corps: 'salle', esprit: 'cible', liens: 'lettre', fun: 'cafe' };

/** Un dessin par objectif : profil et inscription. */
export const GOAL_ART: Record<GoalId, QuestArtId> = {
  salle: 'salle',
  nutri: 'repas',
  sommeil: 'lune',
  apprendre: 'cible',
  moral: 'heureux',
  famille: 'telephone',
  amis: 'message',
  couple: 'lettre',
  sortir: 'carte',
  ecran: 'relax',
};

/** Un dessin par thème du questionnaire d'inscription. */
export const VOLET_ART: Record<string, QuestArtId> = {
  sommeil: 'lune',
  alimentation: 'repas',
  activite: 'sac',
  hydratation: 'eau',
  energie: 'heureux',
  amis: 'message',
  famille: 'telephone',
  couple: 'lettre',
  sorties: 'cafe',
  ecran: 'relax',
  distractions: 'appel',
  concentration: 'cible',
};

/** Les trois visages, et la note du journal qui correspond (voir MOODS dans trackers.ts). */
export const MOOD_FACES: { id: QuestArtId; value: 2 | 3 | 4 }[] = [
  { id: 'inquiet', value: 2 },
  { id: 'neutre', value: 3 },
  { id: 'heureux', value: 4 },
];

/** Numéro du jour, à partir d'une date locale « AAAA-MM-JJ ». */
const dayNumber = (day: string) => {
  const [y, m, d] = day.split('-').map(Number);
  return Math.round(Date.UTC(y, m - 1, d) / 86400000);
};

/** `minor` : pas de verres de cocktail pour les moins de 18 ans. */
export function questArt(questId: string, day: string, minor = false): QuestArtId | undefined {
  const all = FOR[questId];
  if (!all) return undefined;
  const list = minor ? all.filter((a) => a !== 'sortie') : all;
  return list[dayNumber(day) % list.length];
}
