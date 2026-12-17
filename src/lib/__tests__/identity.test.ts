import { describe, expect, it } from 'vitest';

import {
  PROFILE_COLORS,
  TITLES,
  colorFor,
  colorUnlocked,
  initial,
  permissionOutcome,
  photoErrorText,
  stageOf,
  titleFor,
  unlocksAt,
  uploadName,
} from '../identity';

describe('identité sans avatar', () => {
  it('prend la première lettre d’un prénom', () => {
    expect(initial('anas')).toBe('A');
    expect(initial('  élodie')).toBe('É');
    expect(initial('')).toBe('');
    expect(initial(null)).toBe('');
    expect(initial('🙂 Léa')).toBe('L');
  });

  it('donne toujours la même couleur de départ à un même nom', () => {
    expect(colorFor('lea')).toBe(colorFor('lea'));
    for (const n of ['a', 'bob', 'Inès', 'yanis']) expect(colorFor(n)).toBeLessThan(4);
  });

  it('suit la métamorphose sur 10 niveaux', () => {
    expect([1, 2, 4, 5, 6, 7, 9, 10].map(stageOf)).toEqual(['egg', 'caterpillar', 'caterpillar', 'cocoon', 'cocoon', 'butterfly', 'butterfly', 'legend']);
  });

  it('débloque couleurs et titres par niveau, jamais en avance', () => {
    expect(colorUnlocked(0, 1)).toBe(true);
    expect(colorUnlocked(PROFILE_COLORS.length - 1, 9)).toBe(false);
    expect(colorUnlocked(PROFILE_COLORS.length - 1, 10)).toBe(true);
    expect(titleFor('legende', 3)).toBe(TITLES[2].label());
    expect(titleFor('depart', 5)).toBe(TITLES[0].label());
    expect(titleFor(null, 1)).toBe(TITLES[0].label());
  });

  it('annonce chaque passage de cadre et les nouveautés de chaque niveau', () => {
    expect(unlocksAt(1)).toEqual([]);
    expect(unlocksAt(2).map((u) => u.kind)).toEqual(['stage', 'title']);
    expect(unlocksAt(3).map((u) => u.kind)).toEqual(['color', 'color', 'title']);
    expect(unlocksAt(10).map((u) => u.kind)).toEqual(['stage', 'color', 'title']);
    for (let l = 2; l <= 10; l++) expect(unlocksAt(l).length).toBeGreaterThan(0);
  });

  it('sait quoi faire selon la permission de la caméra', () => {
    expect(permissionOutcome({ granted: true, canAskAgain: false })).toBe('granted');
    expect(permissionOutcome({ granted: false, canAskAgain: true })).toBe('ask');
    expect(permissionOutcome({ granted: false, canAskAgain: false })).toBe('settings');
  });

  it('explique chaque refus de photo, sans détail choquant', () => {
    expect(photoErrorText('nudity')).toBe(photoErrorText('violence'));
    for (const r of ['quota', 'unavailable', 'settings', 'network', 'format']) expect(photoErrorText(r).length).toBeGreaterThan(10);
  });

  it('nomme le fichier comme le serveur l’attend', () => {
    expect(uploadName(1797000000000, 0.5)).toMatch(/^upload-[A-Za-z0-9_-]{1,40}\.jpg$/);
  });
});
