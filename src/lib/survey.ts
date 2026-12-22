import type { GlyphName } from '@/components/brand';
import { tr } from '@/i18n/tr';

import { MAX_GOALS } from './profile';
import type { GoalId, NutriBut, Profile } from './types';

/**
 * Questionnaire du premier lancement, avant le choix des objectifs. Trois parties (Santé, Social, Focus),
 * chacune faite de mini-volets (Santé : sommeil, alimentation, activité, hydratation, énergie…).
 * On choisit d'abord les volets qui nous concernent, puis on répond à leurs questions, une par écran.
 * Tout est facultatif : les réponses présélectionnent les objectifs et règlent les cibles du plan.
 * Rien de médical : on parle de rythme de vie.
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

export interface SurveyVolet {
  id: string;
  label: string;
  icon: GlyphName;
  tint: string;
  /** Objectif proposé quand ce volet est choisi. */
  goal: GoalId;
  questions: SurveyQuestion[];
}

export interface SurveyPartDef {
  id: SurveyPart;
  kicker: string;
  title: string;
  text: string;
  volets: SurveyVolet[];
}

const opts = (...l: [string, string][]) => l.map(([id, label]) => ({ id, label }));

export const SURVEY_PARTS: SurveyPartDef[] = [
  {
    id: 'health',
    kicker: tr('Santé'),
    title: tr('Ta santé au quotidien'),
    text: tr('Choisis ce qui te concerne. Rien de médical, et tu peux tout passer.'),
    volets: [
      {
        id: 'sommeil',
        label: tr('Sommeil'),
        icon: 'moon',
        tint: '#BDA2FF',
        goal: 'sommeil',
        questions: [
          { id: 'sleep', title: tr('Tu dors combien d\'heures, en général ?'), options: opts(['<6', tr('Moins de 6 h')], ['6-7', tr('6 à 7 h')], ['7-8', tr('7 à 8 h')], ['8+', tr('Plus de 8 h')]) },
          { id: 'wake', title: tr('Tu te lèves vers quelle heure ?'), options: opts(['<6', tr('Avant 6 h')], ['6-7', tr('Entre 6 h et 7 h')], ['7-8', tr('Entre 7 h et 8 h')], ['8+', tr('Après 8 h')]) },
          { id: 'sleepHow', title: tr('Ton sommeil, c\'est plutôt…'), options: opts(['good', tr('Je dors bien')], ['late', tr('J\'ai du mal à m\'endormir')], ['wake', tr('Je me réveille la nuit')], ['tired', tr('Je suis fatigué le matin')]) },
        ],
      },
      {
        id: 'alimentation',
        label: tr('Alimentation'),
        icon: 'food',
        tint: '#D6A6F7',
        goal: 'nutri',
        questions: [
          { id: 'meals', title: tr('Tu manges comment, en général ?'), options: opts(['3', tr('3 repas par jour')], ['3+', tr('3 repas et des en-cas')], ['2', tr('2 repas par jour')], ['irregular', tr('Ça dépend des jours')]) },
          { id: 'foodGoal', title: tr('Ce que tu cherches'), options: opts(['balance', tr('Manger plus équilibré')], ['keep', tr('Garder mon poids')], ['lose', tr('Perdre du poids')], ['muscle', tr('Prendre du muscle')]) },
          { id: 'diet', title: tr('Tu suis un régime particulier ?'), options: opts(['none', tr('Non')], ['vege', tr('Végétarien')], ['vegan', tr('Végan')], ['halal', tr('Halal')]) },
        ],
      },
      {
        id: 'activite',
        label: tr('Activité'),
        icon: 'dumbbell',
        tint: '#F2D3FB',
        goal: 'salle',
        questions: [
          { id: 'move', title: tr('Tu bouges combien par semaine ?'), options: opts(['none', tr('Presque pas')], ['1-2', tr('1 à 2 fois')], ['3-4', tr('3 à 4 fois')], ['5+', tr('5 fois ou plus')]) },
          { id: 'sports', title: tr('Ce que tu aimes faire'), multi: true, max: 3, options: opts(['gym', tr('Salle de sport')], ['run', tr('Course')], ['team', tr('Sport collectif')], ['walk', tr('Marche')], ['bike', tr('Vélo')], ['swim', tr('Natation')]) },
          { id: 'level', title: tr('Ton niveau'), options: opts(['debutant', tr('Débutant')], ['intermediaire', tr('Intermédiaire')], ['confirme', tr('Confirmé')]) },
        ],
      },
      {
        id: 'hydratation',
        label: tr('Hydratation'),
        icon: 'droplet',
        tint: '#C3B3FF',
        goal: 'nutri',
        questions: [
          { id: 'water', title: tr('Tu bois combien de verres d\'eau par jour ?'), options: opts(['<4', tr('Moins de 4')], ['4-6', tr('4 à 6')], ['6-8', tr('6 à 8')], ['8+', tr('8 ou plus')]) },
        ],
      },
      {
        id: 'energie',
        label: tr('Énergie et moral'),
        icon: 'bolt',
        tint: '#F8B4EE',
        goal: 'moral',
        questions: [
          { id: 'energy', title: tr('Ton énergie dans la journée'), options: opts(['low', tr('Plutôt basse')], ['mid', tr('Ça varie')], ['high', tr('Plutôt bonne')]) },
          { id: 'stress', title: tr('Tu te sens sous pression…'), options: opts(['rare', tr('Rarement')], ['some', tr('Parfois')], ['often', tr('Souvent')]) },
        ],
      },
    ],
  },
  {
    id: 'social',
    kicker: tr('Social'),
    title: tr('Ta vie sociale'),
    text: tr('Choisis les liens que tu veux entretenir. On te proposera les bons moments.'),
    volets: [
      {
        id: 'amis',
        label: tr('Amis'),
        icon: 'users',
        tint: '#F8B4EE',
        goal: 'amis',
        questions: [
          { id: 'friends', title: tr('Tu vois tes amis en vrai…'), options: opts(['rare', tr('Rarement')], ['month', tr('Une fois par mois')], ['week', tr('Chaque semaine')], ['more', tr('Plusieurs fois par semaine')]) },
          { id: 'style', title: tr('Pour tes activités, tu préfères…'), options: opts(['solo', tr('Seul')], ['duo', tr('À deux')], ['group', tr('En groupe')], ['any', tr('Ça dépend')]) },
        ],
      },
      {
        id: 'famille',
        label: tr('Famille'),
        icon: 'heart',
        tint: '#F2D3FB',
        goal: 'famille',
        questions: [
          { id: 'family', title: tr('Tu prends des nouvelles de ta famille…'), options: opts(['day', tr('Tous les jours')], ['week', tr('Chaque semaine')], ['month', tr('Une fois par mois')], ['rare', tr('Rarement')]) },
        ],
      },
      {
        id: 'couple',
        label: tr('Couple'),
        icon: 'couple',
        tint: '#D6A6F7',
        goal: 'couple',
        questions: [
          { id: 'coupleTime', title: tr('Des moments à deux, sans téléphone…'), options: opts(['rare', tr('Rarement')], ['week', tr('Une fois par semaine')], ['often', tr('Plusieurs fois par semaine')]) },
        ],
      },
      {
        id: 'sorties',
        label: tr('Sorties'),
        icon: 'ticket',
        tint: '#D6A6F7',
        goal: 'sortir',
        questions: [
          { id: 'outings', title: tr('Tu sors combien de fois par semaine ?'), options: opts(['0', tr('Presque jamais')], ['1', tr('1 fois')], ['2-3', tr('2 à 3 fois')], ['4+', tr('4 fois ou plus')]) },
          { id: 'outTypes', title: tr('Ce qui te donne envie de sortir'), multi: true, max: 3, options: opts(['concert', tr('Concerts')], ['expo', tr('Expos et musées')], ['nature', tr('Nature')], ['sport', tr('Sport')], ['food', tr('Restos et cafés')], ['games', tr('Jeux et soirées')]) },
        ],
      },
    ],
  },
  {
    id: 'focus',
    kicker: tr('Focus'),
    title: tr('Ton téléphone et toi'),
    text: tr('Choisis ce que tu veux reprendre en main, sans te juger.'),
    volets: [
      {
        id: 'ecran',
        label: tr('Temps d\'écran'),
        icon: 'phone',
        tint: '#C3B3FF',
        goal: 'ecran',
        questions: [
          { id: 'screen', title: tr('Ton temps d\'écran par jour, environ ?'), options: opts(['<2', tr('Moins de 2 h')], ['2-4', tr('2 à 4 h')], ['4-6', tr('4 à 6 h')], ['6+', tr('Plus de 6 h')]) },
          { id: 'when', title: tr('Le moment où tu scrolles le plus'), options: opts(['morning', tr('Au réveil')], ['day', tr('Au travail ou en cours')], ['night', tr('Le soir au lit')], ['all', tr('Toute la journée')]) },
        ],
      },
      {
        id: 'distractions',
        label: tr('Distractions'),
        icon: 'bell',
        tint: '#F2D3FB',
        goal: 'ecran',
        questions: [
          { id: 'drains', title: tr('Ce qui te prend le plus de temps'), multi: true, max: 3, options: opts(['social', tr('Réseaux sociaux')], ['video', tr('Vidéos')], ['games', tr('Jeux')], ['messages', tr('Messages')], ['news', tr('Actus')]) },
          { id: 'notifs', title: tr('Tes notifications'), options: opts(['all', tr('Presque toutes activées')], ['some', tr('Quelques-unes')], ['few', tr('Presque aucune')]) },
        ],
      },
      {
        id: 'concentration',
        label: tr('Concentration'),
        icon: 'book',
        tint: '#F2D3FB',
        goal: 'apprendre',
        questions: [
          { id: 'focusFor', title: tr('Tu veux te concentrer surtout pour…'), options: opts(['study', tr('Étudier')], ['work', tr('Travailler')], ['read', tr('Lire')], ['calm', tr('Me poser')]) },
          { id: 'focusLen', title: tr('Tu tiens combien de temps sans regarder ton téléphone ?'), options: opts(['<10', tr('Moins de 10 min')], ['10-25', tr('10 à 25 min')], ['25-45', tr('25 à 45 min')], ['45+', tr('Plus de 45 min')]) },
        ],
      },
    ],
  },
];

/** Clé des volets choisis pour une partie, dans les réponses. */
export const voletsKey = (part: SurveyPart) => `${part}:volets`;

/** Les questions à poser pour une partie : celles des volets choisis, dans l'ordre. */
export function partFlow(part: SurveyPart, a: SurveyAnswers): { volet: SurveyVolet; q: SurveyQuestion }[] {
  const def = SURVEY_PARTS.find((p) => p.id === part)!;
  const chosen = a[voletsKey(part)] ?? [];
  return def.volets.filter((v) => chosen.includes(v.id)).flatMap((v) => v.questions.map((q) => ({ volet: v, q })));
}

const one = (a: SurveyAnswers, id: string) => a[id]?.[0];
const has = (a: SurveyAnswers, id: string, v: string) => !!a[id]?.includes(v);

/** Objectifs proposés d'après les volets choisis, du plus utile au moins utile (au plus MAX_GOALS). */
export function suggestGoals(a: SurveyAnswers): GoalId[] {
  const out: GoalId[] = [];
  const push = (g: GoalId) => {
    if (!out.includes(g)) out.push(g);
  };
  const screen = one(a, 'screen');
  // Le cœur de Liberate : un temps d'écran élevé passe en premier.
  if (screen === '4-6' || screen === '6+') push('ecran');
  if (has(a, 'stress', 'often')) push('moral');
  for (const part of SURVEY_PARTS) {
    const chosen = a[voletsKey(part.id)] ?? [];
    for (const v of part.volets) if (chosen.includes(v.id)) push(v.goal);
  }
  return out.slice(0, MAX_GOALS);
}

/** Règle les cibles du profil d'après les réponses ; une question sans réponse ne change rien. */
export function applySurvey(p: Profile, a: SurveyAnswers | undefined): Profile {
  if (!a || !Object.keys(a).length) return p;
  const pick = <T,>(id: string, map: Record<string, T>): T | undefined => map[one(a, id) ?? ''];
  const seances = pick('move', { none: 2, '1-2': 2, '3-4': 3, '5+': 4 });
  const niveau = pick('level', { debutant: 'Débutant', intermediaire: 'Intermédiaire', confirme: 'Confirmé' });
  const heures = pick('sleep', { '<6': 7, '6-7': 7.5, '7-8': 8, '8+': 8 });
  const lever = pick('wake', { '<6': 5.5 * 60, '6-7': 6.5 * 60, '7-8': 7.5 * 60, '8+': 8.5 * 60 });
  const but = pick<NutriBut>('foodGoal', { keep: 'garder', balance: 'garder', lose: 'perdre', muscle: 'muscle' });
  const regime = pick('diet', { none: 'Classique', vege: 'Végétarien', vegan: 'Végan', halal: 'Halal' });
  const amis = pick('friends', { rare: 1, month: 1, week: 2, more: 3 });
  const familleJours = pick('family', { day: 2, week: 7, month: 7, rare: 7 });
  const couple = pick('coupleTime', { rare: 1, week: 2, often: 3 });
  // Viser un peu plus de sorties et un peu moins d'écran qu'aujourd'hui, pas tout d'un coup.
  const sorties = pick('outings', { '0': 1, '1': 2, '2-3': 3, '4+': 4 });
  const ecran = pick('screen', { '<2': 2, '2-4': 3, '4-6': 4, '6+': 5 });
  const minutes = pick('focusLen', { '<10': 10, '10-25': 20, '25-45': 30, '45+': 45 });
  const sports: Record<string, string> = { gym: 'Salle de sport', run: 'Course', team: 'Sport collectif', walk: 'Marche', bike: 'Vélo', swim: 'Natation' };
  const activites = (a.sports ?? []).map((s) => sports[s]).filter(Boolean);
  return {
    ...p,
    activites: activites.length ? activites : p.activites,
    salle: { ...p.salle, seances: seances ?? p.salle.seances, niveau: niveau ?? p.salle.niveau },
    sommeil: { lever: lever ?? p.sommeil.lever, heures: heures ?? p.sommeil.heures },
    nutrition: { ...p.nutrition, but: but ?? p.nutrition.but, regime: regime ?? p.nutrition.regime },
    liens: { familleJours: familleJours ?? p.liens.familleJours, amisParSemaine: amis ?? p.liens.amisParSemaine, coupleParSemaine: couple ?? p.liens.coupleParSemaine },
    fun: { sortiesParSemaine: sorties ?? p.fun.sortiesParSemaine, ecranMaxH: ecran ?? p.fun.ecranMaxH },
    apprentissage: { ...p.apprentissage, minutes: minutes ?? p.apprentissage.minutes },
    survey: a,
  };
}
