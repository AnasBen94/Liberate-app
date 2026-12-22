// @ts-ignore : test lancé par Node (vitest), les types Node ne sont pas installés dans l'appli
import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

import { DOMAIN_ART, GOAL_ART, MOOD_FACES, VOLET_ART, questArt } from '../questArt';
import { SURVEY_PARTS } from '../survey';

const QUESTS = ['gym', 'meal', 'sleep', 'learn', 'mood', 'family', 'friend', 'couple', 'outing', 'screen'];

describe('dessin de chaque quête', () => {
  it('chaque domaine, objectif et thème d’inscription a son dessin, et le fichier existe', () => {
    for (const part of Object.values(SURVEY_PARTS)) for (const v of part.volets) expect(VOLET_ART[v.id], v.id).toBeDefined();
    for (const a of [...Object.values(DOMAIN_ART), ...Object.values(GOAL_ART), ...Object.values(VOLET_ART)]) {
      expect(existsSync(new URL(`../../../assets/plats/${a}.webp`, import.meta.url)), a).toBe(true);
    }
  });

  it('toutes les quêtes ont un dessin, et le fichier existe', () => {
    for (const id of QUESTS) {
      for (const day of ['2026-12-21', '2026-12-22', '2026-12-23']) {
        const a = questArt(id, day);
        expect(a, id).toBeDefined();
        expect(existsSync(new URL(`../../../assets/plats/${a}.webp`, import.meta.url)), `${a}`).toBe(true);
      }
    }
    for (const f of MOOD_FACES) expect(existsSync(new URL(`../../../assets/plats/${f.id}.webp`, import.meta.url))).toBe(true);
  });

  it('chaque quête a aussi sa scène avec un personnage, pour les grandes cartes', () => {
    const ids = new Set([...QUESTS.filter((q) => q !== 'mood').flatMap((q) => ['2026-12-21', '2026-12-22', '2026-12-23'].map((d) => questArt(q, d))), 'eau', 'zen']);
    for (const a of ids) expect(existsSync(new URL(`../../../assets/scenes/${a}.webp`, import.meta.url)), `${a}`).toBe(true);
  });

  it('change d’un jour à l’autre quand il y a le choix, même au passage du mois', () => {
    expect(questArt('friend', '2026-12-31')).not.toBe(questArt('friend', '2027-01-01'));
    expect(questArt('friend', '2026-12-21')).toBe(questArt('friend', '2026-12-21'));
    expect(new Set(['2026-12-21', '2026-12-22', '2026-12-23'].map((d) => questArt('outing', d))).size).toBe(3);
  });

  it('pas de cocktails pour les mineurs', () => {
    for (let d = 1; d <= 9; d++) expect(questArt('couple', `2026-12-0${d}`, true)).toBe('cafe');
  });

  it('rien pour une sortie entre amis : elle a son affiche', () => {
    expect(questArt('irl-abc', '2026-12-21')).toBeUndefined();
  });
});
