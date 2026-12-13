import { describe, expect, it } from 'vitest';

import { CATEGORIES, DEFAULT_AVATAR, EXPRESSIONS, NONE, ODD_HAIRS, capFits, NOSE_GAP, ODD_LIPS, topOver, avatarMarkup, beardFit, avatarSvg, isLegacyAvatar, isLocked, nextUnlock, randomAvatar, sanitize, unlocksAt } from '../avatar';
import { NOTIONISTS } from '../notionists';

describe('avatars Notionists', () => {
  it('dessine chaque option de chaque catégorie', () => {
    for (const c of CATEGORIES) {
      for (const o of c.options) {
        // La casquette se teste sur une coiffure courte (elle ne va pas avec les autres).
        const cfg = { ...DEFAULT_AVATAR, ...(c.id === 'accessory' ? { hair: '8' } : {}), [c.id]: o.value };
        const svg = avatarSvg(cfg);
        expect(svg).toContain('<svg');
        if (c.kind === 'item' && c.id !== 'expression' && o.value !== NONE) expect(avatarMarkup(cfg).length).toBeGreaterThan(avatarMarkup({ ...cfg, [c.id]: NONE }).length);
      }
    }
  });

  it('reprend toutes les pièces du pack', () => {
    expect(NOTIONISTS.hair.items.filter((i) => !i.id.startsWith('x-')).length).toBe(58);
    // Coiffures ajoutées dans le même style (coupes actuelles, afro, tresses…).
    expect(NOTIONISTS.hair.items.filter((i) => i.id.startsWith('x-')).length).toBe(16);
    expect(NOTIONISTS.body.items.length).toBe(55);
    expect(NOTIONISTS.eyes.items.length).toBe(31);
    // 58 coiffures du pack + crâne rasé, moins celles écartées.
    expect(CATEGORIES.find((c) => c.id === 'hair')!.options).toHaveLength(59 - ODD_HAIRS.length + 16);
    expect(sanitize({ ...DEFAULT_AVATAR, hair: '31' }, 10).hair).toBe(DEFAULT_AVATAR.hair);
  });

  it('n’utilise que le noir et le blanc du pack', () => {
    const all = Object.values(NOTIONISTS).flatMap((l) => l.items.map((i) => i.svg)).join('');
    const colors = new Set(all.match(/#[0-9A-Fa-f]{6}\b/g));
    expect([...colors].sort()).toEqual(['#000000', '#FFFFFF']);
  });

  it('ne garde que des bouches classiques', () => {
    const lips = CATEGORIES.find((c) => c.id === 'lips')!.options.map((o) => o.value);
    expect(lips).toHaveLength(30 - ODD_LIPS.length);
    for (const id of ODD_LIPS) expect(lips).not.toContain(id);
    expect(sanitize({ ...DEFAULT_AVATAR, lips: '17' }, 10).lips).toBe(DEFAULT_AVATAR.lips);
  });

  it('applique les expressions sans enlever les lunettes de vue', () => {
    const base = avatarMarkup(DEFAULT_AVATAR);
    for (const e of EXPRESSIONS) expect(avatarMarkup({ ...DEFAULT_AVATAR, expression: e.id })).not.toBe(base);
    // Rire : yeux dessinés à la place des yeux du pack ; avec des lunettes de vue, les lunettes restent.
    const rire = avatarMarkup({ ...DEFAULT_AVATAR, expression: 'rire' });
    expect(rire).toContain('stroke-width="13"');
    const lunettes = avatarMarkup({ ...DEFAULT_AVATAR, eyes: '21', expression: 'rire' });
    expect(lunettes).toBe(avatarMarkup({ ...DEFAULT_AVATAR, eyes: '21', brows: '12', lips: '25' }));
    expect(EXPRESSIONS).toHaveLength(4);
  });

  it('referme le crâne et range les cheveux sous la casquette', () => {
    const sans = avatarMarkup({ ...DEFAULT_AVATAR, hair: '9' });
    expect(sans).toContain('stroke-width="12"');
    expect(sans).not.toContain('cap-hair');
    // Coiffure courte : les cheveux passent sous la casquette, sans être coupés.
    expect(avatarMarkup({ ...DEFAULT_AVATAR, hair: '8', accessory: '1' })).not.toContain('mask=');
    // Coiffure volumineuse : pas de casquette, plutôt que des mèches coupées.
    expect(capFits('9')).toBe(false);
    // Hijab et casquette ne se combinent pas.
    expect(capFits('62')).toBe(false);
    expect(capFits('63')).toBe(false);
    expect(avatarMarkup({ ...DEFAULT_AVATAR, hair: '9', accessory: '1' })).toBe(avatarMarkup({ ...DEFAULT_AVATAR, hair: '9' }));
    expect(sanitize({ ...DEFAULT_AVATAR, hair: '9', accessory: '1' }, 10).accessory).toBe(NONE);
    for (let i = 0; i < 200; i++) {
      const a = randomAvatar(`c${i}`, 10);
      if (a.accessory !== NONE) expect(capFits(a.hair)).toBe(true);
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
        expect(opt).toBeDefined();
        expect(isLocked(opt, 1)).toBe(false);
      }
    }
  });

  it('retire un objet verrouillé ou inconnu, et reconnaît les anciens avatars', () => {
    expect(sanitize({ ...DEFAULT_AVATAR, hair: '8', accessory: '1' }, 1).accessory).toBe(NONE);
    expect(sanitize({ ...DEFAULT_AVATAR, hair: '8', accessory: '1' }, 10).accessory).toBe('1');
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

  it('garde la barbe à distance du nez, là où elle passe dessous', () => {
    let shrunk = 0;
    let total = 0;
    for (const beard of NOTIONISTS.beard.items) {
      const by1 = beard.b![1];
      const [h1, h2] = beard.h!;
      const isMustache = h1 > by1 && (h2 >= beard.b![3] || ['8', '11'].includes(beard.id));
      for (const lips of NOTIONISTS.lips.items) {
        for (const nose of NOTIONISTS.nose.items) {
          const { slices } = beardFit(beard.id, lips.id, nose.id);
          const s0 = slices[0];
          const ceiling = nose.b![3] + NOSE_GAP;
          if (isMustache) {
            total++;
            if (Math.hypot(s0.m[0], s0.m[1]) < 0.99) shrunk++;
            const y = topOver(s0.m, beard.b!, nose.b![0] - 6, nose.b![2] + 6);
            // Au pire (moustache réduite au minimum), elle frôle à peine.
            if (y !== null) expect(y).toBeGreaterThanOrEqual(ceiling - 12);
          } else if (h1 > by1) {
            const yTop = beard.n ?? by1;
            expect(s0.m[3] * yTop + s0.m[5]).toBeGreaterThanOrEqual(ceiling - 1.5);
          }
        }
      }
    }
    // La moustache ne rapetisse que dans une minorité de cas (bouche déjà tout en bas, nez long).
    expect(shrunk / total).toBeLessThan(0.35);
  });

  it('annonce les déblocages par niveau', () => {
    expect(unlocksAt(3).map((u) => u.label)).toContain('Casquette');
    expect(unlocksAt(1)).toEqual([]);
    expect(nextUnlock(1)).toBe(2);
    expect(nextUnlock(10)).toBeNull();
  });
});
