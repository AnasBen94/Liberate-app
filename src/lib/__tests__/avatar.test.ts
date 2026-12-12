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
    expect(sanitize({ ...DEFAULT_AVATAR, glasses: 'cyborg' }, 3).glasses).toBe('aucunes');
    expect(sanitize({ ...DEFAULT_AVATAR, glasses: 'cyborg' }, 10).glasses).toBe('cyborg');
    expect(sanitize({ hair: 'inconnu' }, 1).hair).toBe(DEFAULT_AVATAR.hair);
    // Un avatar enregistré avec l'ancien générateur reste valide : les clés inconnues sont ignorées.
    const ancien = sanitize({ hair: 'boucles', hat: 'couronne', hairColor: 3 } as never, 10);
    expect(Object.keys(ancien).sort()).toEqual(Object.keys(DEFAULT_AVATAR).sort());
  });

  it('recolore cheveux, barbe et tenue, et garde les couleurs d’origine à 0', () => {
    const base = { ...DEFAULT_AVATAR, hair: 'courts', beard: 'fournie', top: 't-shirt' };
    const fills = (c: typeof base) => avatarShapes(c).map((s) => s.fill);
    expect(fills(base)).toContain('#ED4042'); // roux d'origine
    expect(fills(base)).toContain('#FFA402'); // t-shirt orange
    const recolore = fills({ ...base, hairColor: 1, topColor: 3 });
    expect(recolore).not.toContain('#ED4042');
    expect(recolore).toContain('#002439');
    expect(recolore).toContain('#1E90FF');
    // La teinte de peau remplace celle du pack.
    expect(fills({ ...base, skin: 5 })).toContain('#6E3F25');
  });

  it('place la tête comme sur l’avatar d’origine de la tenue', () => {
    const decalee = avatarShapes({ ...DEFAULT_AVATAR, top: 'costume' }).find((s) => s.ty);
    expect(decalee?.ty).toBeGreaterThan(5);
  });

  it('annonce les déblocages par niveau', () => {
    expect(unlocksAt(10).map((u) => u.label)).toContain('Cyborg');
    expect(unlocksAt(1)).toEqual([]);
    expect(nextUnlock(1)).toBe(2);
    expect(nextUnlock(10)).toBeNull();
  });
});
