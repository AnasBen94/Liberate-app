import { ageFrom } from './birthdate';
import type { PortraitId } from './portraits';
import { applySurvey, type SurveyAnswers } from './survey';
import type { Genre, GoalId, Profile } from './types';

/**
 * Premier lancement : étapes, brouillon des réponses et reprise après interruption.
 * Tout est enregistré dans le store (persisté) : fermer l'appli en cours de route ne fait rien perdre.
 */
export const FIRST_RUN_VERSION = 2;

export type FirstStep =
  | 'welcome'
  | 'demo'
  | 'health'
  | 'social'
  | 'focus'
  | 'goals'
  | 'name'
  | 'birth'
  | 'body'
  | 'preview'
  | 'moment'
  | 'account'
  | 'code'
  | 'signin'
  | 'signinCode'
  | 'done';

export interface FirstDraft {
  prenom: string;
  naissance: string | null;
  goals: GoalId[];
  genre: Genre | null;
  tailleCm: number | null;
  poidsKg: number | null;
  cgu: boolean;
  sante: boolean;
  email: string;
  /** Compte déjà connecté (connexion depuis l'accueil sans progression trouvée). */
  userId: string | null;
  /** Moment choisi pour le rappel du jour (minutes depuis minuit). */
  remindAt: number;
  /** Réponse à la proposition de rappels : oui, non, pas encore demandé. */
  remind: boolean | null;
  /** Avatar 3D choisi avec le prénom (facultatif). */
  portrait?: PortraitId | null;
  /** Réponses du questionnaire (santé, social, focus). */
  survey?: SurveyAnswers;
}

export interface FirstRun {
  version: number;
  step: FirstStep;
  skipped: FirstStep[];
  demoDone: boolean;
  firstActionDone: boolean;
  homeWelcomeSeen: boolean;
  /** Visite guidée des onglets déjà vue (ou passée). */
  guideSeen?: boolean;
  draft: FirstDraft;
}

export const emptyDraft = (): FirstDraft => ({
  prenom: '',
  naissance: null,
  goals: [],
  genre: null,
  tailleCm: null,
  poidsKg: null,
  cgu: false,
  sante: false,
  email: '',
  userId: null,
  remindAt: 19 * 60,
  remind: null,
  survey: {},
});

export const newFirstRun = (): FirstRun => ({
  version: FIRST_RUN_VERSION,
  step: 'welcome',
  skipped: [],
  demoDone: false,
  firstActionDone: false,
  homeWelcomeSeen: false,
  guideSeen: false,
  draft: emptyDraft(),
});

/** Pour les personnes déjà inscrites avant cette version : rien à revoir ni à montrer. */
export const finishedFirstRun = (): FirstRun => ({ ...newFirstRun(), step: 'done', firstActionDone: true, homeWelcomeSeen: true });

/** Le parcours, dans l'ordre. Les mesures ne sont demandées que pour l'objectif « mieux manger ».
 * Le choix du moment des rappels vient après l'aperçu : la valeur d'abord, la demande ensuite. */
export function firstSteps(d: FirstDraft, opts: { accounts: boolean }): FirstStep[] {
  const s: FirstStep[] = ['welcome', 'demo', 'health', 'social', 'focus', 'goals', 'name', 'birth'];
  if (d.goals.includes('nutri')) s.push('body');
  s.push('preview', 'moment');
  if (opts.accounts && !d.userId) s.push('account', 'code');
  return s;
}

/** Étape où reprendre : celle enregistrée si elle existe encore dans le parcours, sinon l'accueil. */
export function resumeStep(run: FirstRun, opts: { accounts: boolean }): FirstStep {
  if (run.version !== FIRST_RUN_VERSION) return 'welcome';
  if ((run.step === 'signin' || run.step === 'signinCode') && opts.accounts) return run.step;
  return firstSteps(run.draft, opts).includes(run.step) ? run.step : 'welcome';
}

/** Profil complet à partir des réponses, sans toucher aux réglages par défaut non demandés. */
export function profileFromDraft(d: FirstDraft, base: Profile, now = new Date()): Profile {
  return applySurvey({
    ...base,
    prenom: d.prenom.trim(),
    ...(d.portrait ? { portrait: d.portrait, picMode: 'avatar' as const } : {}),
    naissance: d.naissance,
    age: d.naissance ? ageFrom(d.naissance, now) : base.age,
    goals: d.goals,
    genre: d.genre ?? base.genre,
    nutrition: { ...base.nutrition, tailleCm: d.tailleCm ?? base.nutrition.tailleCm, poidsKg: d.poidsKg ?? base.nutrition.poidsKg },
    email: d.email.trim() || base.email,
    consent: { cgu: d.cgu, sante: d.sante, date: now.toISOString() },
  }, d.survey);
}
