import { describe, expect, it } from 'vitest';

import { isFree, suggestSlots, type Busy } from '../slots';

// Lundi 7 décembre 2026, 8 h.
const MONDAY = new Date(2026, 11, 7, 8, 0);
const at = (d: number, h: number, m = 0) => new Date(2026, 11, d, h, m).getTime();
const fmt = (d: Date) => `${d.getDate()} ${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`;

describe('créneaux de séance', () => {
  it('étale trois séances sur la semaine, sans jours consécutifs', () => {
    const s = suggestSlots({ now: MONDAY, count: 3 });
    expect(s.map(fmt)).toEqual(['7 18:00', '9 18:00', '12 10:00']);
  });

  it('évite un rendez-vous et garde une marge de 30 minutes', () => {
    const busy: Busy[] = [{ start: at(7, 17, 45), end: at(7, 19, 30) }];
    const [first] = suggestSlots({ now: MONDAY, count: 1, busy });
    // 18 h et 19 h touchent le rendez-vous : on passe à 7 h... déjà passé, donc 12 h 30.
    expect(fmt(first)).toBe('7 12:30');
  });

  it('ne propose rien dans l’heure qui vient', () => {
    const late = new Date(2026, 11, 7, 17, 30);
    const [first] = suggestSlots({ now: late, count: 1 });
    expect(fmt(first)).toBe('7 19:00');
  });

  it('saute un jour entièrement pris', () => {
    const busy: Busy[] = [{ start: at(7, 0), end: at(8, 0) }];
    const s = suggestSlots({ now: MONDAY, count: 2, busy });
    expect(s.map((d) => d.getDate())).not.toContain(7);
    expect(s).toHaveLength(2);
  });

  it('tient compte des séances déjà prévues', () => {
    const s = suggestSlots({ now: MONDAY, count: 3, taken: [at(7, 18)] });
    expect(s).toHaveLength(2);
    expect(s.map((d) => d.getDate())).not.toContain(7);
    expect(s.map((d) => d.getDate())).not.toContain(8);
  });

  it('isFree respecte la marge', () => {
    const busy: Busy[] = [{ start: at(7, 12), end: at(7, 13) }];
    expect(isFree(at(7, 10), 60, busy)).toBe(true); // finit à 11 h, marge jusqu'à 11 h 30
    expect(isFree(at(7, 10, 45), 60, busy)).toBe(false);
    expect(isFree(at(7, 13, 30), 60, busy)).toBe(true);
  });
});
