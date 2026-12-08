import { describe, expect, it } from 'vitest';

import { mainSleep } from '../integrations/sleep';
import { sleepHours } from '../trackers';

const t = (d: number, h: number, m = 0) => new Date(2026, 11, d, h, m).getTime();
const NOW = new Date(2026, 11, 8, 9, 0);

describe('import du sommeil', () => {
  it('assemble les phases d’une nuit avec un réveil', () => {
    const n = mainSleep(
      [
        { start: t(7, 23, 12), end: t(8, 2, 40) },
        { start: t(8, 3, 5), end: t(8, 7, 3) }, // réveil de 25 minutes
      ],
      NOW,
    );
    expect(n).toEqual({ coucher: 23 * 60 + 10, lever: 7 * 60 + 5 });
    expect(sleepHours(n!)).toBeCloseTo(7.92, 1);
  });

  it('ignore une sieste de la veille et garde la vraie nuit', () => {
    const n = mainSleep(
      [
        { start: t(7, 19, 0), end: t(7, 19, 40) },
        { start: t(8, 0, 30), end: t(8, 6, 30) },
      ],
      NOW,
    );
    expect(n).toEqual({ coucher: 30, lever: 6 * 60 + 30 });
  });

  it('ne renvoie rien sans nuit suffisante', () => {
    expect(mainSleep([], NOW)).toBeNull();
    expect(mainSleep([{ start: t(8, 5, 0), end: t(8, 5, 40) }], NOW)).toBeNull();
    // Une nuit d'avant-hier ne compte pas.
    expect(mainSleep([{ start: t(6, 23, 0), end: t(7, 7, 0) }], NOW)).toBeNull();
  });
});
