import { describe, expect, it } from 'vitest';

import {
  BEARDS,
  DEFAULT_MEMOJI,
  GLASSES,
  HAIRS,
  HAIR_COLORS,
  HEADWEAR,
  MOUTHS,
  EYES,
  effectiveMode,
  hairColorUnlocked,
  lookOf,
  memojiArt,
  memojiSvg,
  normalizeMemoji,
  randomMemoji,
  readLook,
  shade,
  storedLook,
} from '../memoji';

describe('memoji : lecture sûre', () => {
  it('complète un avatar partiel et rejette ce qui n’en est pas un', () => {
    expect(normalizeMemoji(null)).toBeNull();
    expect(normalizeMemoji('x')).toBeNull();
    expect(normalizeMemoji([1])).toBeNull();
    expect(normalizeMemoji({ hair: 'afro' })).toEqual({ ...DEFAULT_MEMOJI, hair: 'afro' });
  });

  it('remplace les valeurs inconnues ou hors limites', () => {
    const m = normalizeMemoji({ hair: 'mohawk', skin: 99, hairColor: -1, top: 1.5, freckles: 'yes', glasses: 'sun' });
    expect(m).toEqual({ ...DEFAULT_MEMOJI, glasses: 'sun' });
  });

  it('lit seulement le format v2 de profiles.avatar (l’ancien avatar est ignoré)', () => {
    expect(readLook({ hair: 'x', skin: 2 })).toEqual({ mode: null, memoji: null, atelier: null, portrait: null });
    expect(readLook(storedLook('avatar', DEFAULT_MEMOJI))).toEqual({ mode: 'avatar', memoji: DEFAULT_MEMOJI, atelier: null, portrait: null });
    expect(readLook({ v: 2, mode: 'hack', memoji: null })).toEqual({ mode: null, memoji: null, atelier: null, portrait: null });
    expect(lookOf(storedLook('initial', null))).toEqual({ picMode: 'initial', memoji: null, portrait: null });
  });
});

describe('memoji : ce qui s’affiche', () => {
  it('sans choix : la photo si elle existe, sinon l’initiale', () => {
    expect(effectiveMode(null, { photo: true, memoji: true })).toBe('photo');
    expect(effectiveMode(undefined, { photo: false, memoji: true })).toBe('initial');
  });

  it('respecte le choix, et retombe sur l’initiale s’il manque le contenu', () => {
    expect(effectiveMode('avatar', { photo: true, memoji: true })).toBe('avatar');
    expect(effectiveMode('initial', { photo: true, memoji: true })).toBe('initial');
    expect(effectiveMode('avatar', { photo: true, memoji: false })).toBe('initial');
    expect(effectiveMode('photo', { photo: false, memoji: true })).toBe('initial');
  });
});

describe('memoji : hasard', () => {
  it('est reproductible et n’utilise que des options débloquées au niveau 1', () => {
    expect(randomMemoji(42)).toEqual(randomMemoji(42));
    for (let s = 0; s < 300; s++) {
      const m = randomMemoji(s);
      expect(normalizeMemoji(m)).toEqual(m);
      expect(hairColorUnlocked(m.hairColor, 1)).toBe(true);
      expect(m.headwear).toBe('none');
    }
  });

  it('les couleurs vives demandent un niveau', () => {
    const locked = HAIR_COLORS.map((c, i) => (c.level > 1 ? i : -1)).filter((i) => i >= 0);
    expect(locked.length).toBeGreaterThan(0);
    for (const i of locked) expect(hairColorUnlocked(i, 1)).toBe(false);
    for (const i of locked) expect(hairColorUnlocked(i, 10)).toBe(true);
  });
});

describe('memoji : dessin', () => {
  it('chaque option se dessine sans valeur cassée', () => {
    const variants = [
      ...HAIRS.map((hair) => ({ hair })),
      ...EYES.map((eyes) => ({ eyes })),
      ...MOUTHS.map((mouth) => ({ mouth })),
      ...BEARDS.map((beard) => ({ beard })),
      ...GLASSES.map((glasses) => ({ glasses })),
      ...HEADWEAR.flatMap((headwear) => HAIRS.map((hair) => ({ headwear, hair }))),
      { freckles: true },
    ];
    for (const v of variants) {
      const svg = memojiSvg({ ...DEFAULT_MEMOJI, ...v });
      expect(svg).not.toMatch(/NaN|undefined|null/);
    }
  });

  it('les dégradés ont des identifiants propres à chaque avatar', () => {
    const a = memojiArt(DEFAULT_MEMOJI, 'a');
    const b = memojiArt(DEFAULT_MEMOJI, 'b');
    expect(a.defs.every((d) => d.id.startsWith('a-'))).toBe(true);
    expect(b.defs.every((d) => d.id.startsWith('b-'))).toBe(true);
    const used = a.shapes.map((s) => s.fill).filter((f) => f.startsWith('url('));
    for (const u of used) expect(a.defs.some((d) => u === `url(#${d.id})`)).toBe(true);
  });

  it('le voile cache les cheveux et les oreilles', () => {
    const hijab = memojiArt({ ...DEFAULT_MEMOJI, headwear: 'hijab', hair: 'long' }, 'h');
    expect(hijab.shapes.some((s) => s.fill === 'url(#h-hair)')).toBe(false);
    expect(hijab.shapes.some((s) => s.k === 'ellipse' && s.cx === 25.5)).toBe(false);
  });

  it('shade éclaircit et assombrit', () => {
    expect(shade('#808080', 1)).toBe('#ffffff');
    expect(shade('#808080', -1)).toBe('#000000');
    expect(shade('#808080', 0)).toBe('#808080');
  });
});

describe('réglages de l’Atelier dans profiles.avatar', () => {
  it('les garde quand ils sont petits, et les relit', async () => {
    const { storedLook, readLook, lookOf, ATELIER_MAX } = await import('../memoji');
    const settings = JSON.stringify({ version: 6, options: [1, 2, 3], offsets: {} });
    const look = storedLook('avatar', null, settings);
    expect(look.atelier).toBe(settings);
    expect(readLook(look).atelier).toBe(settings);
    expect(storedLook('avatar', null, 'x'.repeat(ATELIER_MAX + 1)).atelier).toBeUndefined();
    expect(storedLook('photo', null)).toEqual({ v: 2, mode: 'photo', memoji: null });
    // Les amis ne reçoivent que le mode, l'ancien dessin et l'avatar 3D choisi.
    expect(lookOf(look)).toEqual({ picMode: 'avatar', memoji: null, portrait: null });
  });
});
