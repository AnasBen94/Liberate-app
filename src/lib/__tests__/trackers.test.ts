import { describe, expect, it } from 'vitest';

import { buildPlan } from '../plan';
import { emptyProfile } from '../profile';
import { lastWeek, onTimeBed, periodValue, reached, sleepHours, stepsForUnit, trackersFor } from '../trackers';
import type { Profile } from '../types';

const profile = (goals: string[]): Profile => {
  const p = emptyProfile();
  p.goals = goals as Profile['goals'];
  p.age = 25;
  p.genre = 'Homme' as Profile['genre'];
  p.nutrition = { ...p.nutrition, tailleCm: 178, poidsKg: 75 };
  return p;
};

describe('journal', () => {
  it('propose un suivi par objectif choisi, plus les objectifs perso', () => {
    const p = profile(['nutri', 'sommeil', 'apprendre']);
    const ids = trackersFor(p, buildPlan(p), [{ id: 'perso-1', label: 'Lecture', unit: 'pages', target: 20, period: 'jour', mode: 'auMoins', domain: 'esprit' }]).map((t) => t.id);
    expect(ids).toEqual(['calories', 'eau', 'sommeil', 'apprendre', 'perso-1']);
  });

  it("applique l'objectif ajusté à la main", () => {
    const p = profile(['sommeil']);
    const [t] = trackersFor(p, buildPlan(p), [], { sommeil: 8.5 });
    expect(t.target).toBe(8.5);
  });

  it('calcule une nuit qui passe minuit', () => {
    expect(sleepHours({ coucher: 23 * 60 + 30, lever: 7 * 60 })).toBe(7.5);
    expect(sleepHours({ coucher: 30, lever: 8 * 60 })).toBe(7.5);
  });

  it("vérifie l'heure du coucher avec 15 minutes de marge", () => {
    expect(onTimeBed(23 * 60 + 10, 23 * 60)).toBe(true);
    expect(onTimeBed(23 * 60 + 40, 23 * 60)).toBe(false);
    expect(onTimeBed(0, 23 * 60 + 50)).toBe(true); // minuit pour 23 h 50 prévu : 10 min de retard
    expect(onTimeBed(15, 23 * 60 + 45)).toBe(false); // 0 h 15 pour 23 h 45 : 30 min de retard
    expect(onTimeBed(22 * 60, 23 * 60)).toBe(true); // en avance
  });

  it('cumule la semaine en cours pour un objectif hebdo', () => {
    const now = new Date(2026, 11, 9, 12); // mercredi 9 décembre 2026
    const v = { '2026-12-06': 5, '2026-12-07': 1, '2026-12-08': 2, '2026-12-09': 1 };
    expect(periodValue(v, 'semaine', now)).toBe(4); // lundi → mercredi, le dimanche d'avant ne compte pas
    expect(periodValue(v, 'jour', now)).toBe(1);
    expect(lastWeek(v, now).map((d) => d.value)).toEqual([0, 0, 0, 5, 1, 2, 1]);
  });

  it('distingue « au moins » et « au plus »', () => {
    expect(reached({ mode: 'auMoins', target: 20 }, 20)).toBe(true);
    expect(reached({ mode: 'auPlus', target: 120 }, 90)).toBe(true);
    expect(reached({ mode: 'auPlus', target: 120 }, 0)).toBe(false);
    expect(reached({ mode: 'auPlus', target: 120 }, 150)).toBe(false);
  });

  it("adapte les ajouts rapides à l'unité", () => {
    expect(stepsForUnit('min', 30)).toEqual([5, 15, 30]);
    expect(stepsForUnit('pages', 20)).toEqual([1, 5, 10]);
    expect(stepsForUnit('fois', 3)).toEqual([1]);
  });

  it('ajoute le suivi des pas seulement quand Santé est relié', () => {
    const p = profile(['sommeil']);
    expect(trackersFor(p, buildPlan(p), []).map((t) => t.id)).not.toContain('pas');
    const pas = trackersFor(p, buildPlan(p), [], {}, { steps: true }).find((t) => t.id === 'pas');
    expect(pas).toMatchObject({ source: 'sante', target: 8000, period: 'jour' });
    expect(trackersFor(p, buildPlan(p), [], { pas: 10000 }, { steps: true }).find((t) => t.id === 'pas')?.target).toBe(10000);
  });
});
