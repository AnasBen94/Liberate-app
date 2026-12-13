import { describe, expect, it } from 'vitest';

import { CATEGORIES, DEFAULT_AVATAR, NONE, NOSE_GAP, avatarMarkup, beardFit, avatarSvg, isLegacyAvatar, isLocked, nextUnlock, randomAvatar, sanitize, unlocksAt } from '../avatar';
import { NOTIONISTS } from '../notionists';

describe('avatars Notionists', () => {
  it('dessine chaque option de chaque catégorie', () => {
    for (const c of CATEGORIES) {
      for (const o of c.options) {
        const cfg = { ...DEFAULT_AVATAR, [c.id]: o.value };
        const svg = avatarSvg(cfg);
        expect(svg).toContain('<svg');
        if (c.kind === 'item' && o.value !== NONE) expect(avatarMarkup(cfg).length).toBeGreaterThan(avatarMarkup({ ...DEFAULT_AVATAR, [c.id]: NONE }).length);
      }
    }
  });

  it('reprend toutes les pièces du pack', () => {
    expect(NOTIONISTS.hair.items.length).toBe(58);
    expect(NOTIONISTS.body.items.length).toBe(55);
    expect(NOTIONISTS.eyes.items.length).toBe(31);
    expect(CATEGORIES.find((c) => c.id === 'hair')!.options).toHaveLength(59);
  });

  it('n’utilise que le noir et le blanc du pack', () => {
    const all = Object.values(NOTIONISTS).flatMap((l) => l.items.map((i) => i.svg)).join('');
    const colors = new Set(all.match(/#[0-9A-Fa-f]{6}\b/g));
    expect([...colors].sort()).toEqual(['#000000', '#FFFFFF']);
  });

  it('donne toujours le même avatar pour un même prénom', () => {
    expect(randomAvatar('Anas')).toEqual(randomAvatar('Anas'));
    expect(randomAvatar('Anas')).not.toEqual(randomAvatar('Sarah'));
  });

  it('ne tire au hasard que des objets débloqués', () => {
    for (let i = 0; i < 200; i++) {
      const a = randomAvatar(`x${i}`, 1);
      for (const c of CATEGORIES) {
        const opt = c.options.find((o) => o.value === a[c.id])!;
        expect(opt).toBeDefined();
        expect(isLocked(opt, 1)).toBe(false);
      }
    }
  });

  it('retire un objet verrouillé ou inconnu, et reconnaît les anciens avatars', () => {
    expect(sanitize({ ...DEFAULT_AVATAR, accessory: '1' }, 1).accessory).toBe(NONE);
    expect(sanitize({ ...DEFAULT_AVATAR, accessory: '1' }, 10).accessory).toBe('1');
    expect(sanitize({ hair: 'inconnu' }, 1).hair).toBe(DEFAULT_AVATAR.hair);
    expect(isLegacyAvatar({ hair: 'boucles', skin: 2 })).toBe(true);
    expect(isLegacyAvatar(DEFAULT_AVATAR)).toBe(false);
  });

  it('adapte la barbe pour que la bouche et la moustache restent entières', () => {
    for (const beard of NOTIONISTS.beard.items) {
      const [, by1, , by2] = beard.b!;
      const [h1, h2] = beard.h!;
      for (const lips of NOTIONISTS.lips.items) {
        for (const nose of ['1', '20']) {
          const { mouthDy, slices } = beardFit(beard.id, lips.id, nose);
          const M = lips.b!;
          const bottom = M[3] + mouthDy;
          for (const s of slices) {
            expect(s.m[3]).toBeGreaterThan(0);
            const y1 = Math.max(s.y1, by1);
            const y2 = Math.min(s.y2, by2);
            if (y2 <= y1) continue;
            const t1 = s.m[3] * y1 + s.m[5];
            const mustacheOnly = h2 >= by2;
            if (mustacheOnly) {
              // Le bas du milieu de la moustache est posé au-dessus du haut de la bouche, avec la même pente.
              const [xl, yl, xr, yr] = lips.t!;
              const mc = (beard.b![0] + beard.b![2]) / 2;
              const ay = s.m[1] * mc + s.m[3] * by2 + s.m[5];
              expect(ay).toBeLessThanOrEqual((yl + yr) / 2 + mouthDy);
              const slope = Math.atan2(yr - yl, xr - xl);
              // Même sens que la bouche ; jamais plus penchée (elle se redresse un peu si le nez manque de place).
              const tilt = Math.atan2(s.m[1], s.m[0]);
              const target = Math.max(-0.437, Math.min(0.437, slope));
              expect(Math.abs(tilt)).toBeLessThanOrEqual(Math.abs(target) + 0.01);
              if (Math.abs(target) > 0.05) expect(Math.sign(tilt)).toBe(Math.sign(target));
              continue;
            }
            if (h1 <= by1) expect(t1).toBeGreaterThanOrEqual(bottom);
            if (s.y1 === h2) expect(t1).toBeGreaterThanOrEqual(bottom);
          }
        }
      }
    }
    expect(avatarMarkup({ ...DEFAULT_AVATAR, beard: '9', lips: '1' })).not.toBe(avatarMarkup({ ...DEFAULT_AVATAR, beard: '9', lips: '10' }));
  });

  it('garde toujours la barbe à distance du nez', () => {
    for (const beard of NOTIONISTS.beard.items) {
      const [bx1, by1, bx2] = beard.b!;
      for (const lips of NOTIONISTS.lips.items) {
        for (const nose of NOTIONISTS.nose.items) {
          const { slices } = beardFit(beard.id, lips.id, nose.id);
          const s0 = slices[0];
          // Point le plus haut de la partie haute sous le nez (coins de la boîte transformés).
          const yTop = beard.n ?? by1;
          const pts = [bx1, bx2, (bx1 + bx2) / 2].map((x) => s0.m[1] * x + s0.m[3] * yTop + s0.m[5]);
          const highest = beard.id === '2' ? s0.m[3] * yTop + s0.m[5] : Math.min(...pts);
          expect(highest).toBeGreaterThanOrEqual(nose.b![3] + NOSE_GAP - 1.5);
        }
      }
    }
  });

  it('annonce les déblocages par niveau', () => {
    expect(unlocksAt(3).map((u) => u.label)).toContain('Casquette');
    expect(unlocksAt(1)).toEqual([]);
    expect(nextUnlock(1)).toBe(2);
    expect(nextUnlock(10)).toBeNull();
  });
});
