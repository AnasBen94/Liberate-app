import { describe, expect, it } from 'vitest';

import { EXERCISES, SPLITS, alternatives, buildSession, byId, equipFor, recommendedSplit, splitById } from '../exercises';

describe('bibliothèque d’exercices', () => {
  it('a des identifiants uniques et un conseil pour chaque exercice', () => {
    const ids = EXERCISES.map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(EXERCISES.length).toBeGreaterThanOrEqual(70);
    for (const e of EXERCISES) expect(e.cue.length).toBeGreaterThan(10);
  });

  it('conseille un split selon le rythme et le niveau', () => {
    expect(recommendedSplit(2).id).toBe('full-body');
    expect(recommendedSplit(3, 'Débutant').id).toBe('full-body');
    expect(recommendedSplit(3, 'Intermédiaire').id).toBe('ppl');
    expect(recommendedSplit(4).id).toBe('haut-bas');
    expect(recommendedSplit(5, 'Confirmé').id).toBe('split-muscle');
  });

  it('construit chaque séance de chaque split, sans doublon, avec le matériel disponible', () => {
    for (const materiel of ['Salle complète', 'Haltères à la maison', 'Poids du corps']) {
      const allowed = equipFor(materiel);
      for (const split of SPLITS) {
        split.days.forEach((_, i) => {
          const s = buildSession(split, i, { materiel });
          const ids = s.exercises.map((e) => e.exId);
          expect(new Set(ids).size).toBe(ids.length);
          expect(s.exercises.length).toBeGreaterThanOrEqual(4);
          for (const id of ids) expect(allowed).toContain(byId(id)!.equip);
        });
      }
    }
  });

  it('applique un exercice choisi par la personne', () => {
    const split = splitById('ppl')!;
    const s = buildSession(split, 0, { swaps: { 'ppl:0:0': 'pompes' } });
    expect(s.exercises[0].exId).toBe('pompes');
  });

  it('adapte séries et répétitions au niveau', () => {
    const split = splitById('full-body')!;
    expect(buildSession(split, 0, { niveau: 'Débutant' }).exercises[0]).toMatchObject({ sets: 3, reps: '10' });
    expect(buildSession(split, 0, { niveau: 'Confirmé' }).exercises[0]).toMatchObject({ sets: 4, reps: '6-8' });
  });

  it('propose des alternatives du même muscle', () => {
    const alts = alternatives('dc-barre', 'Salle complète');
    expect(alts.length).toBeGreaterThan(2);
    for (const a of alts) expect(a.muscle).toBe('pecs');
    expect(alternatives('dc-barre', 'Poids du corps').every((a) => ['poids', 'elastique'].includes(a.equip))).toBe(true);
  });
});

describe('préférences de matériel', () => {
  it('en salle, privilégie barre, haltères, poulie et machines', () => {
    for (const split of SPLITS) {
      split.days.forEach((_, i) => {
        const s = buildSession(split, i, { materiel: 'Salle complète' });
        const elastic = s.exercises.filter((e) => byId(e.exId)!.equip === 'elastique');
        expect(elastic).toEqual([]);
      });
    }
  });
});
