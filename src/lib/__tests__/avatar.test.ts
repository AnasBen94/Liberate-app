import { describe, expect, it } from 'vitest';

import { CATEGORIES, DEFAULT_AVATAR, NONE, avatarMarkup, beardShift, avatarSvg, isLegacyAvatar, isLocked, nextUnlock, randomAvatar, sanitize, unlocksAt } from '../avatar';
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

  it('déplace la barbe avec la bouche', () => {
    expect(beardShift('1')).toEqual([2, 3]);
    const [dx] = beardShift('10'); // bouche grande ouverte, sur le côté
    expect(dx).toBeLessThan(-30);
    const a = avatarMarkup({ ...DEFAULT_AVATAR, beard: '9', lips: '1' });
    const b = avatarMarkup({ ...DEFAULT_AVATAR, beard: '9', lips: '10' });
    expect(a).not.toBe(b);
    // Collier : la bouche passe devant la barbe.
    const [fx, fy] = beardShift('7');
    const full = avatarMarkup({ ...DEFAULT_AVATAR, beard: '1', lips: '7' });
    const beardAt = full.indexOf(`translate(${653 + fx} ${603 + fy})`);
    expect(beardAt).toBeGreaterThan(-1);
    expect(full.indexOf('stroke-width="22"')).toBeGreaterThan(beardAt);
    expect(avatarMarkup({ ...DEFAULT_AVATAR, beard: '9', lips: '7' })).not.toContain('stroke-width="22"');
  });

  it('annonce les déblocages par niveau', () => {
    expect(unlocksAt(3).map((u) => u.label)).toContain('Casquette');
    expect(unlocksAt(1)).toEqual([]);
    expect(nextUnlock(1)).toBe(2);
    expect(nextUnlock(10)).toBeNull();
  });
});
