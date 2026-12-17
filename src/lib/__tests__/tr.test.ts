import { afterEach, describe, expect, it } from 'vitest';

import { ar } from '../../i18n/catalog/ar';
import { en } from '../../i18n/catalog/en';
import { es } from '../../i18n/catalog/es';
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

  it('traduit en espagnol et en arabe', () => {
    setCurrentLang('es');
    expect(tr('Mon avatar')).toBe('Mi avatar');
    expect(tr('Changer de compte')).toBe('Cambiar de cuenta');
    setCurrentLang('ar');
    expect(tr('Changer de compte')).toBe('تبديل الحساب');
    expect(tr('{0} jour{1} de série', 3, 's')).toBe('سلسلة أيام: 3');
  });

  it('retombe sur l’anglais pour une langue pas encore traduite', () => {
    setCurrentLang('de');
    expect(tr('Mon avatar')).toBe('My avatar');
  });

  it('garde les mêmes valeurs dans chaque traduction', () => {
    for (const catalog of [en, es, ar]) {
      for (const [fr, s] of Object.entries(catalog)) {
        const want = new Set(fr.match(/\{\d+\}/g) ?? []);
        for (const ph of s.match(/\{\d+\}/g) ?? []) expect(want.has(ph), `${fr} → ${s}`).toBe(true);
      }
    }
  });
});
