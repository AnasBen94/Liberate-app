import { describe, expect, it } from 'vitest';

import { bedtime, bmr, buildPlan, kcalFloor, safeRythme } from '../plan';
import { emptyProfile, fmtTime, isEmail, isTel } from '../profile';
import { addXp, nextStreak, openChest, xpNeeded } from '../progression';
import { questsFor, welcomeCoach } from '../quests';
import type { Profile } from '../types';

const sam = (): Profile => {
  const p = emptyProfile();
  p.prenom = 'Sam';
  p.age = 27;
  p.genre = 'Homme';
  p.activites = ['Salarié·e', 'Étudiant·e'];
  p.ecole = 'UVSQ';
  p.goals = ['salle', 'nutri', 'sommeil'];
  p.salle = { nom: 'Basic-Fit Villejuif', seances: 4, niveau: 'Intermédiaire', materiel: 'Salle complète' };
  p.nutrition = { ...p.nutrition, tailleCm: 178, poidsKg: 80, but: 'perdre', poidsCibleKg: 74, rythmeKg: 0.5 };
  p.sommeil = { lever: 7 * 60, heures: 7.5 };
  return p;
};

describe('plan', () => {
  it('applique Mifflin-St Jeor', () => {
    expect(bmr({ genre: 'Homme', age: 27, poidsKg: 80, tailleCm: 178 })).toBeCloseTo(1782.5, 1);
    expect(bmr({ genre: 'Femme', age: 27, poidsKg: 80, tailleCm: 178 })).toBeCloseTo(1616.5, 1);
  });

  it('crée un déficit raisonnable pour une perte de 0,5 kg/semaine', () => {
    const plan = buildPlan(sam());
    // TDEE ≈ 1782,5 × 1,55 = 2763 ; déficit 550 → ≈ 2210
    expect(plan.kcal).toBeGreaterThan(2100);
    expect(plan.kcal).toBeLessThan(2300);
    expect(plan.kcalFloorApplied).toBe(false);
    expect(plan.proteinesG).toBe(144);
  });

  it('plafonne le rythme à 1 % du poids par semaine', () => {
    expect(safeRythme(50, 1)).toBe(0.5);
    expect(safeRythme(90, 0.5)).toBe(0.5);
  });

  it('ne descend jamais sous le plancher calorique', () => {
    const p = sam();
    p.genre = 'Femme';
    p.age = 60;
    p.nutrition = { ...p.nutrition, tailleCm: 150, poidsKg: 45, rythmeKg: 1 };
    p.salle.seances = 0;
    const plan = buildPlan(p);
    expect(plan.kcal).toBeGreaterThanOrEqual(kcalFloor('Femme'));
  });

  it("calcule l'heure de coucher", () => {
    expect(fmtTime(bedtime(7 * 60, 7.5))) .toBe('23 h 15');
    expect(fmtTime(bedtime(6 * 60, 8))).toBe('21 h 45');
  });
});

describe('quêtes', () => {
  it('part des objectifs puis complète à 4', () => {
    const p = sam();
    const qs = questsFor(p, buildPlan(p));
    expect(qs.map((q) => q.id)).toEqual(['gym', 'meal', 'sleep', 'mood']);
    expect(qs[0].detail).toContain('Basic-Fit Villejuif');
  });

  it('adapte le message du coach à l’activité', () => {
    expect(welcomeCoach(sam(), 4)).toContain('entre tes cours et ton travail');
  });
});

describe('progression', () => {
  it('monte de niveau et garde le reste d’XP', () => {
    expect(xpNeeded(1)).toBe(100);
    expect(addXp({ xp: 90, level: 1 }, 30)).toEqual({ xp: 20, level: 2, leveledUp: true });
  });

  it('gère la série de jours', () => {
    expect(nextStreak(0, null, '2026-12-07')).toBe(1);
    expect(nextStreak(3, '2026-12-06', '2026-12-07')).toBe(4);
    expect(nextStreak(3, '2026-12-07', '2026-12-07')).toBe(3);
    expect(nextStreak(9, '2026-12-01', '2026-12-07')).toBe(1);
  });

  it('donne un coffre rare au premier coup', () => {
    const r = openChest([], true, () => 0.1);
    expect(r.tier).toBe('Rare');
    expect(r.badge).not.toBeNull();
  });
});

describe('validation', () => {
  it('vérifie mail et téléphone', () => {
    expect(isEmail('anas@exemple.fr')).toBe(true);
    expect(isEmail('anas@exemple')).toBe(false);
    expect(isTel('')).toBe(true);
    expect(isTel('06 12 34 56 78')).toBe(true);
    expect(isTel('12')).toBe(false);
  });
});
