import { describe, expect, it } from 'vitest';

import { DICTS, LANGS, pickLang, translate } from '../../i18n';
import { fr } from '../../i18n/locales/fr';
import { withName } from '../../features/welcome/content';
import { locale } from '@/i18n/tr';

const placeholders = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort().join(',');

describe('traductions du premier lancement', () => {
  it('propose les dix langues demandées', () => {
    expect([...LANGS].sort()).toEqual(['ar', 'de', 'en', 'es', 'fr', 'it', 'nl', 'pt', 'ru', 'zh']);
  });

  it('a chaque texte dans chaque langue, avec les mêmes variables', () => {
    for (const lang of LANGS) {
      const d = DICTS[lang];
      expect(Object.keys(d).sort(), lang).toEqual(Object.keys(fr).sort());
      for (const key of Object.keys(fr) as (keyof typeof fr)[]) {
        expect(d[key].trim().length, `${lang}.${key}`).toBeGreaterThan(0);
        expect(placeholders(d[key]), `${lang}.${key}`).toBe(placeholders(fr[key]));
      }
    }
  });

  it('remplace les variables', () => {
    expect(translate('en', 'stepOf', { n: 2, total: 5 })).toBe('Step 2 of 5');
    expect(translate('fr', 'previewTitleName', { name: 'Anas' })).toBe('Anas, voici ta journée.');
  });

  it('choisit la langue de l’appareil, sinon l’anglais', () => {
    expect(pickLang([locale()])).toBe('fr');
    expect(pickLang(['zh-Hans-CN'])).toBe('zh');
    expect(pickLang(['pt_BR'])).toBe('pt');
    expect(pickLang(['ja-JP', 'de-DE'])).toBe('de');
    expect(pickLang(['ja-JP'])).toBe('en');
    expect(pickLang([])).toBe('en');
  });
});

describe('prénom facultatif', () => {
  it('retire proprement la place du prénom quand il manque', () => {
    expect(withName(translate('fr', 'coachWelcome'), '')).toMatch(/^Salut ! J’ai préparé/);
    expect(withName(translate('ar', 'homeWelcomeName'), '')).toBe('أهلًا بك!');
    expect(withName(translate('it', 'homeWelcomeName'), '')).not.toContain('{name}');
    expect(withName(translate('en', 'homeWelcomeName'), '')).toBe('Welcome!');
    expect(withName(translate('es', 'homeWelcomeName'), '')).toBe('¡Hola!');
    expect(withName(translate('zh', 'coachWelcome'), '')).toMatch(/^嗨！/);
    expect(withName(translate('ru', 'coachWelcome'), '')).toMatch(/^Привет!/);
    expect(withName(translate('de', 'homeWelcomeName'), 'Anas')).toBe('Willkommen, Anas!');
  });
});
