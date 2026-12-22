// @ts-ignore : test lancé par Node (vitest), les types Node ne sont pas installés dans l'appli
import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

import { effectiveMode, lookOf, readLook, storedLook } from '../memoji';
import { PORTRAIT_IDS, isPortrait, portraitSettings } from '../portraits';

const file = (p: string) => new URL(`../../../${p}`, import.meta.url);

describe('avatars 3D prêts à choisir', () => {
  it('ont tous leur image et des réglages que l’Atelier sait relire', () => {
    const page: string = readFileSync(file('assets/avatar/atelier.html'), 'utf8');
    const conf = new Function(`${page.slice(page.indexOf('const skins='), page.indexOf('const init='))};return conf`)() as [string, string, unknown, number?][];
    const images: string = readFileSync(file('src/components/portraits.ts'), 'utf8');
    expect(PORTRAIT_IDS.length).toBeGreaterThanOrEqual(24);
    for (const id of PORTRAIT_IDS) {
      expect(existsSync(file(`assets/avatars/${id}.webp`)), id).toBe(true);
      expect(images).toContain(`${id}: require('../../assets/avatars/${id}.webp')`);
      const o = JSON.parse(portraitSettings(id)).options as number[];
      expect(o.length).toBe(conf.length);
      o.forEach((v, i) => {
        const [, name, kind, optional] = conf[i];
        const count = Array.isArray(kind) ? kind.length : typeof kind === 'string' ? kind.split('|').length : (kind as number);
        expect(Number.isInteger(v) && v >= 0 && v <= (optional ? count : count - 1), `${id} ${name} ${v}`).toBe(true);
      });
    }
  });

  it('sont partagés par leur nom seulement, et un nom inconnu est ignoré', () => {
    const look = storedLook('avatar', null, null, 'p03');
    expect(look).toEqual({ v: 2, mode: 'avatar', memoji: null, portrait: 'p03' });
    expect(lookOf(look)).toEqual({ picMode: 'avatar', memoji: null, portrait: 'p03' });
    expect(readLook({ v: 2, mode: 'avatar', memoji: null, portrait: '../secret' }).portrait).toBeNull();
    expect(isPortrait('constructor')).toBe(false);
    expect(effectiveMode('avatar', { photo: false, memoji: isPortrait('p03') })).toBe('avatar');
  });
});
