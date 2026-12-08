import { describe, expect, it } from 'vitest';

import { CATEGORIES, DEFAULT_AVATAR, avatarShapes, avatarSvg, isLocked, nextUnlock, randomAvatar, sanitize, unlocksAt } from '../avatar';

describe('avatars', () => {
  it('dessine chaque option de chaque catégorie', () => {
    for (const c of CATEGORIES) {
      for (const o of c.options) {
        const shapes = avatarShapes({ ...DEFAULT_AVATAR, [c.id]: o.value });
        expect(shapes.length).toBeGreaterThan(8);
        expect(avatarSvg({ ...DEFAULT_AVATAR, [c.id]: o.value })).toContain('<svg');
      }
    }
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
        expect(isLocked(opt, 1)).toBe(false);
      }
    }
  });

  it('retire un objet verrouillé ou inconnu', () => {
    expect(sanitize({ ...DEFAULT_AVATAR, hat: 'couronne' }, 3).hat).toBe('aucun');
    expect(sanitize({ ...DEFAULT_AVATAR, hat: 'couronne' }, 10).hat).toBe('couronne');
    expect(sanitize({ hair: 'inconnu' as never }, 1).hair).toBe(DEFAULT_AVATAR.hair);
  });

  it('annonce les déblocages par niveau', () => {
    expect(unlocksAt(10).map((u) => u.label)).toContain('Couronne');
    expect(unlocksAt(1)).toEqual([]);
    expect(nextUnlock(1)).toBe(2);
    expect(nextUnlock(10)).toBeNull();
  });
});
