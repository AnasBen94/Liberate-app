import { describe, expect, it } from 'vitest';

import { ageFrom, checkBirthdate, splitBirthdate } from '../birthdate';

const today = new Date(2026, 11, 11); // 11 décembre 2026

describe('date de naissance', () => {
  it('calcule l’âge révolu, anniversaire compris', () => {
    expect(ageFrom('2000-12-11', today)).toBe(26);
    expect(ageFrom('2000-12-12', today)).toBe(25);
    expect(ageFrom('2000-01-31', today)).toBe(26);
  });

  it('accepte une date valide et renvoie le format AAAA-MM-JJ', () => {
    expect(checkBirthdate('4', '7', '1999', today)).toEqual({ ok: true, iso: '1999-07-04', age: 27 });
  });

  it('refuse les dates incomplètes, impossibles ou futures', () => {
    expect(checkBirthdate('', '7', '1999', today)).toEqual({ ok: false, error: 'incomplete' });
    expect(checkBirthdate('31', '2', '2001', today)).toEqual({ ok: false, error: 'invalid' });
    expect(checkBirthdate('29', '2', '2001', today)).toEqual({ ok: false, error: 'invalid' });
    expect(checkBirthdate('29', '2', '2000', today)).toMatchObject({ ok: true, iso: '2000-02-29' });
    expect(checkBirthdate('1', '13', '1999', today)).toEqual({ ok: false, error: 'invalid' });
    expect(checkBirthdate('1', '1', '2030', today)).toEqual({ ok: false, error: 'invalid' });
  });

  it('applique l’âge minimum et un âge maximum plausible', () => {
    expect(checkBirthdate('12', '12', '2011', today)).toEqual({ ok: false, error: 'young' });
    expect(checkBirthdate('11', '12', '2011', today)).toMatchObject({ ok: true, age: 15 });
    expect(checkBirthdate('1', '1', '1900', today)).toEqual({ ok: false, error: 'old' });
  });

  it('pré-remplit les champs depuis une date enregistrée', () => {
    expect(splitBirthdate('1999-07-04')).toEqual({ day: '04', month: '07', year: '1999' });
    expect(splitBirthdate(null)).toEqual({ day: '', month: '', year: '' });
  });
});
