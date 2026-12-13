import { afterEach, describe, expect, it } from 'vitest';

import { en } from '../../i18n/catalog/en';
import { currentLang, setCurrentLang, tr } from '../../i18n/tr';

describe('traduction de l’appli', () => {
  afterEach(() => setCurrentLang('fr'));

  it('garde le français par défaut', () => {
    expect(currentLang()).toBe('fr');
    expect(tr('Mon avatar')).toBe('Mon avatar');
  });

  it('traduit en anglais, avec les valeurs', () => {
    setCurrentLang('en');
    expect(tr('Mon avatar')).toBe('My avatar');
    expect(tr('{0} jour{1} de série', 3, 's')).toBe('3-day streak');
    expect(tr('Texte inconnu')).toBe('Texte inconnu');
  });

  it('retombe sur l’anglais pour une langue pas encore traduite', () => {
    setCurrentLang('es');
    expect(tr('Mon avatar')).toBe('My avatar');
  });

  it('garde les mêmes valeurs dans chaque traduction', () => {
    for (const [fr, s] of Object.entries(en)) {
      const want = new Set(fr.match(/\{\d+\}/g) ?? []);
      for (const ph of s.match(/\{\d+\}/g) ?? []) expect(want.has(ph), `${fr} → ${s}`).toBe(true);
    }
  });
});
