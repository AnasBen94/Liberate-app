import { describe, expect, it } from 'vitest';

import { emptyProfile } from '../profile';
import { defaultSession, isTimed, targetReps, volumeOf } from '../workout';

const ex = (reps: string | null) => ({ name: 'x', sets: 3, reps, restSec: 60 });

describe('séance guidée', () => {
  it('lit la cible de répétitions', () => {
    expect(targetReps(ex('8-10'))).toBe(10);
    expect(targetReps(ex('12'))).toBe(12);
    expect(targetReps(ex(null))).toBe(10);
  });
  it('reconnaît un exercice tenu dans le temps', () => {
    expect(isTimed(ex('45 s'))).toBe(true);
    expect(isTimed(ex('1 min'))).toBe(true);
    expect(isTimed(ex('12'))).toBe(false);
    expect(isTimed(ex('8-10 reps'))).toBe(false);
  });
  it('calcule le volume', () => {
    expect(volumeOf([{ kg: 40, reps: 10 }, { kg: 42.5, reps: 8 }])).toBe(740);
  });
  it('adapte la séance par défaut au niveau', () => {
    const p = emptyProfile();
    expect(defaultSession(p).exercises[0].sets).toBe(3);
    p.salle.niveau = 'Confirmé';
    expect(defaultSession(p).exercises[0].sets).toBe(4);
  });
});
