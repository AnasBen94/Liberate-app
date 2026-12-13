import type { DomainId } from '@/theme';

import { localDay } from './progression';
import { lastDays } from './streaks';
import type { Plan, Profile } from './types';
import { tr } from '@/i18n/tr';

/**
 * Le journal suit ce qui compte pour la personne : un suivi par objectif choisi
 * (calories, sommeil, apprentissage, humeur, salle, liens, sorties, écran)
 * plus les objectifs qu'elle crée elle-même.
 */
export type TrackerKind = 'calories' | 'sommeil' | 'compteur' | 'humeur' | 'salle';
export type Period = 'jour' | 'semaine';
export type Mode = 'auMoins' | 'auPlus';

export interface TrackerDef {
  id: string;
  kind: TrackerKind;
  label: string;
  domain: DomainId;
  unit: string;
  target: number;
  period: Period;
  mode: Mode;
  /** Ajouts rapides proposés (compteurs). */
  steps?: number[];
  /** Quête du jour que ce suivi permet de valider. */
  questId?: string;
  custom?: boolean;
  /** Valeur lue dans Santé / Health Connect (pas de saisie à la main). */
  source?: 'sante';
}

export interface CustomGoal {
  id: string;
  label: string;
  unit: string;
  target: number;
  period: Period;
  mode: Mode;
  domain: DomainId;
}

export interface SleepEntry {
  coucher: number; // minutes depuis minuit (peut être après minuit : 30 = 0 h 30)
  lever: number;
}

/** Durée d'une nuit en heures, en gérant le passage de minuit. */
export function sleepHours(e: SleepEntry) {
  const d = (e.lever - e.coucher + 1440) % 1440;
  return d / 60;
}

/** Coucher à l'heure : au plus 15 minutes après l'heure prévue (en tenant compte de minuit). */
export function onTimeBed(coucher: number, prevu: number) {
  const diff = ((coucher - prevu + 720 + 1440) % 1440) - 720;
  return diff <= 15;
}

export function trackersFor(p: Profile, plan: Plan, custom: CustomGoal[], targets: Record<string, number> = {}, opts: { steps?: boolean } = {}): TrackerDef[] {
  const has = (g: string) => p.goals.includes(g as never);
  const t: TrackerDef[] = [];
  if (has('nutri')) {
    t.push({ id: 'calories', kind: 'calories', label: tr('Calories'), domain: 'corps', unit: 'kcal', target: plan.kcal, period: 'jour', mode: 'auPlus', questId: 'meal' });
    t.push({ id: 'eau', kind: 'compteur', label: tr('Eau'), domain: 'corps', unit: 'verres', target: Math.max(4, Math.round(plan.eauMl / 250)), period: 'jour', mode: 'auMoins', steps: [1, 2] });
  }
  // Pas : seulement si la personne a relié Santé / Health Connect.
  if (opts.steps) t.push({ id: 'pas', kind: 'compteur', label: tr('Pas'), domain: 'corps', unit: 'pas', target: 8000, period: 'jour', mode: 'auMoins', source: 'sante' });
  if (has('sommeil')) t.push({ id: 'sommeil', kind: 'sommeil', label: tr('Sommeil'), domain: 'corps', unit: 'h', target: plan.sommeilH, period: 'jour', mode: 'auMoins', questId: 'sleep' });
  if (has('salle')) t.push({ id: 'salle', kind: 'salle', label: tr('Salle'), domain: 'corps', unit: 'séances', target: plan.seances, period: 'semaine', mode: 'auMoins' });
  if (has('apprendre')) t.push({ id: 'apprendre', kind: 'compteur', label: tr('Apprentissage'), domain: 'esprit', unit: 'min', target: plan.apprendreMin, period: 'jour', mode: 'auMoins', steps: [5, 15, 30], questId: 'learn' });
  if (has('moral')) t.push({ id: 'humeur', kind: 'humeur', label: tr('Humeur'), domain: 'esprit', unit: '', target: 1, period: 'jour', mode: 'auMoins', questId: 'mood' });
  if (has('famille')) t.push({ id: 'famille', kind: 'compteur', label: tr('Famille'), domain: 'liens', unit: 'moments', target: Math.max(1, p.liens.familleJours || 2), period: 'semaine', mode: 'auMoins', steps: [1], questId: 'family' });
  if (has('amis')) t.push({ id: 'amis', kind: 'compteur', label: tr('Amis'), domain: 'liens', unit: 'moments', target: Math.max(1, p.liens.amisParSemaine || 1), period: 'semaine', mode: 'auMoins', steps: [1], questId: 'friend' });
  if (has('couple')) t.push({ id: 'couple', kind: 'compteur', label: tr('Couple'), domain: 'liens', unit: 'moments', target: Math.max(1, p.liens.coupleParSemaine || 2), period: 'semaine', mode: 'auMoins', steps: [1], questId: 'couple' });
  if (has('sortir')) t.push({ id: 'sorties', kind: 'compteur', label: tr('Sorties'), domain: 'fun', unit: 'sorties', target: Math.max(1, p.fun.sortiesParSemaine || 1), period: 'semaine', mode: 'auMoins', steps: [1], questId: 'outing' });
  if (has('ecran')) t.push({ id: 'ecran', kind: 'compteur', label: tr('Écran'), domain: 'fun', unit: 'min', target: Math.round((p.fun.ecranMaxH || 2) * 60), period: 'jour', mode: 'auPlus', steps: [15, 30, 60], questId: 'screen' });
  for (const g of custom) t.push({ ...g, kind: 'compteur', steps: stepsForUnit(g.unit, g.target), custom: true });
  // Objectif ajusté à la main par la personne : il remplace la valeur calculée.
  return t.map((d) => (targets[d.id] ? { ...d, target: targets[d.id] } : d));
}

/** Ajouts rapides adaptés à l'unité : +5/+15/+30 pour des minutes, +1/+5 pour des pages, etc. */
export function stepsForUnit(unit: string, target: number): number[] {
  const u = unit.toLowerCase();
  if (u.startsWith('min')) return [5, 15, 30];
  if (u === 'pas') return [1000, 2500, 5000];
  if (u.startsWith('page')) return [1, 5, 10];
  if (u === 'km') return [1, 5];
  if (target >= 50) return [Math.round(target / 10), Math.round(target / 4)];
  return [1];
}

/** Valeur du jour, ou cumul de la semaine en cours (lundi → aujourd'hui) pour un objectif hebdo. */
export function periodValue(values: Record<string, number> | undefined, period: Period, now = new Date()) {
  if (!values) return 0;
  if (period === 'jour') return values[localDay(now)] ?? 0;
  const monday = (now.getDay() + 6) % 7;
  return lastDays(monday + 1, now).reduce((a, d) => a + (values[d] ?? 0), 0);
}

/** Les 7 derniers jours (du plus ancien à aujourd'hui), pour l'historique en barres. */
export function lastWeek(values: Record<string, number> | undefined, now = new Date()) {
  return lastDays(7, now).map((d) => ({ day: d, value: values?.[d] ?? 0 }));
}

/** Objectif atteint ? Pour un plafond (écran, calories), il faut avoir noté quelque chose et rester dessous. */
export function reached(def: Pick<TrackerDef, 'mode' | 'target'>, value: number) {
  return def.mode === 'auMoins' ? value >= def.target : value > 0 && value <= def.target;
}

export const MOODS = [
  { value: 1, label: tr('Très bas'), color: '#7A7A85' },
  { value: 2, label: tr('Bas'), color: '#3D7BFF' },
  { value: 3, label: tr('Correct'), color: '#A762F5' },
  { value: 4, label: tr('Bien'), color: '#E83F8A' },
  { value: 5, label: tr('Super'), color: '#F2B544' },
] as const;
