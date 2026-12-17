import { tr } from '@/i18n/tr';

import { MAX_GOALS } from './profile';
import type { GoalId, Profile } from './types';

/**
 * Questionnaire du premier lancement, en trois parties (santé, social, focus) avant le choix des objectifs.
 * Les réponses sont facultatives : elles présélectionnent les objectifs et règlent les cibles du plan
 * (séances, sommeil, amis, sorties, temps d'écran). Rien de médical : on parle de rythme de vie.
 */
export type SurveyPart = 'health' | 'social' | 'focus';
export type SurveyAnswers = Record<string, string[]>;

export const isSurveyPart = (s: string): s is SurveyPart => s === 'health' || s === 'social' || s === 'focus';

export interface SurveyQuestion {
  id: string;
  title: string;
  /** Plusieurs réponses possibles (au plus `max`). */
  multi?: boolean;
  max?: number;
  options: { id: string; label: string }[];
}

export const SURVEY_PARTS: { id: SurveyPart; kicker: string; title: string; text: string; questions: SurveyQuestion[] }[] = [
  {
    id: 'health',
    kicker: tr('Santé'),
    title: tr('Ton rythme au quotidien'),
    text: tr('Trois questions sur ton rythme. Rien de médical, et tu peux passer.'),
    questions: [
      {
        id: 'move',
        title: tr('Tu bouges combien par semaine ?'),
        options: [
          { id: 'none', label: tr('Presque pas') },
          { id: '1-2', label: tr('1 à 2 fois') },
          { id: '3-4', label: tr('3 à 4 fois') },
          { id: '5+', label: tr('5 fois ou plus') },
        ],
      },
      {
        id: 'sleep',
        title: tr('Tu dors combien d\'heures, en général ?'),
        options: [
          { id: '<6', label: tr('Moins de 6 h') },
          { id: '6-7', label: tr('6 à 7 h') },
          { id: '7-8', label: tr('7 à 8 h') },
          { id: '8+', label: tr('Plus de 8 h') },
        ],
      },
      {
        id: 'improve',
        title: tr('Ce que tu veux améliorer'),
        multi: true,
        max: 3,
        options: [
          { id: 'energy', label: tr('Avoir plus d\'énergie') },
          { id: 'sleep', label: tr('Mieux dormir') },
          { id: 'fit', label: tr('Être en forme') },
          { id: 'food', label: tr('Mieux manger') },
          { id: 'mood', label: tr('Garder le moral') },
        ],
      },
    ],
  },
  {
    id: 'social',
    kicker: tr('Social'),
    title: tr('Ta vie sociale'),
    text: tr('Pour te proposer les bonnes personnes et les bons moments.'),
    questions: [
      {
        id: 'friends',
        title: tr('Tu vois tes amis en vrai…'),
        options: [
          { id: 'rare', label: tr('Rarement') },
          { id: 'month', label: tr('Une fois par mois') },
          { id: 'week', label: tr('Chaque semaine') },
          { id: 'more', label: tr('Plusieurs fois par semaine') },
        ],
      },
      {
        id: 'style',
        title: tr('Pour tes activités, tu préfères…'),
        options: [
          { id: 'solo', label: tr('Seul') },
          { id: 'duo', label: tr('À deux') },
          { id: 'group', label: tr('En groupe') },
          { id: 'any', label: tr('Ça dépend') },
        ],
      },
      {
        id: 'want',
        title: tr('Ce que tu aimerais'),
        multi: true,
        max: 3,
        options: [
          { id: 'friends', label: tr('Voir plus mes amis') },
          { id: 'family', label: tr('Passer du temps en famille') },
          { id: 'couple', label: tr('Plus de moments à deux') },
          { id: 'out', label: tr('Sortir et découvrir') },
          { id: 'meet', label: tr('Rencontrer du monde') },
        ],
      },
    ],
  },
  {
    id: 'focus',
    kicker: tr('Focus'),
    title: tr('Ton téléphone et toi'),
    text: tr('Pour t\'aider à reprendre la main, sans te juger.'),
    questions: [
      {
        id: 'screen',
        title: tr('Ton temps d\'écran par jour, environ ?'),
        options: [
          { id: '<2', label: tr('Moins de 2 h') },
          { id: '2-4', label: tr('2 à 4 h') },
          { id: '4-6', label: tr('4 à 6 h') },
          { id: '6+', label: tr('Plus de 6 h') },
        ],
      },
      {
        id: 'drains',
        title: tr('Ce qui te prend le plus de temps'),
        multi: true,
        max: 3,
        options: [
          { id: 'social', label: tr('Réseaux sociaux') },
          { id: 'video', label: tr('Vidéos') },
          { id: 'games', label: tr('Jeux') },
          { id: 'messages', label: tr('Messages') },
          { id: 'news', label: tr('Actus') },
        ],
      },
      {
        id: 'focusFor',
        title: tr('Tu veux te concentrer surtout pour…'),
        options: [
          { id: 'study', label: tr('Étudier') },
          { id: 'work', label: tr('Travailler') },
          { id: 'read', label: tr('Lire') },
          { id: 'calm', label: tr('Me poser') },
        ],
      },
    ],
  },
];

const one = (a: SurveyAnswers, id: string) => a[id]?.[0];
const has = (a: SurveyAnswers, id: string, v: string) => !!a[id]?.includes(v);

/** Objectifs proposés d'après les réponses, du plus utile au moins utile (au plus MAX_GOALS). */
export function suggestGoals(a: SurveyAnswers): GoalId[] {
  const out: GoalId[] = [];
  const push = (g: GoalId) => {
    if (!out.includes(g)) out.push(g);
  };
  const screen = one(a, 'screen');
  if (screen === '4-6' || screen === '6+') push('ecran');
  const improve: Record<string, GoalId> = { sleep: 'sommeil', energy: 'sommeil', fit: 'salle', food: 'nutri', mood: 'moral' };
  for (const v of a.improve ?? []) if (improve[v]) push(improve[v]);
  const want: Record<string, GoalId> = { friends: 'amis', family: 'famille', couple: 'couple', out: 'sortir', meet: 'sortir' };
  for (const v of a.want ?? []) if (want[v]) push(want[v]);
  if (one(a, 'friends') === 'rare') push('amis');
  const focusFor = one(a, 'focusFor');
  if (focusFor === 'study' || focusFor === 'read') push('apprendre');
  if (screen === '2-4' || (a.drains?.length ?? 0) > 0) push('ecran');
  return out.slice(0, MAX_GOALS);
}

/** Règle les cibles du profil d'après les réponses ; une question sans réponse ne change rien. */
export function applySurvey(p: Profile, a: SurveyAnswers | undefined): Profile {
  if (!a || !Object.keys(a).length) return p;
  const seances = ({ none: 2, '1-2': 2, '3-4': 3, '5+': 4 } as Record<string, number>)[one(a, 'move') ?? ''];
  const heures = ({ '<6': 7, '6-7': 7.5, '7-8': 8, '8+': 8 } as Record<string, number>)[one(a, 'sleep') ?? ''];
  const amis = ({ rare: 1, month: 1, week: 2, more: 3 } as Record<string, number>)[one(a, 'friends') ?? ''];
  // Viser un peu moins qu'aujourd'hui, pas tout d'un coup.
  const ecran = ({ '<2': 2, '2-4': 3, '4-6': 4, '6+': 5 } as Record<string, number>)[one(a, 'screen') ?? ''];
  const sorties = has(a, 'want', 'out') || has(a, 'want', 'meet') ? 2 : undefined;
  return {
    ...p,
    salle: seances ? { ...p.salle, seances } : p.salle,
    sommeil: heures ? { ...p.sommeil, heures } : p.sommeil,
    liens: amis ? { ...p.liens, amisParSemaine: amis } : p.liens,
    fun: { sortiesParSemaine: sorties ?? p.fun.sortiesParSemaine, ecranMaxH: ecran ?? p.fun.ecranMaxH },
    survey: a,
  };
}
