// @ts-ignore : test lancé par Node (vitest), les types Node ne sont pas installés dans l'appli
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

import { readScan, SYSTEM, TRAITS } from '../../../supabase/functions/avatar-scan/traits';

const face = { faces: 1, ok: true, skin: 2, hair: 9, hairColor: 0, beard: 4, beardColor: 0, mustache: 2, glasses: 4 };
const options = (s: string) => JSON.parse(s).options as number[];

describe('scan du visage pour l’avatar', () => {
  // Le nombre d'options de chaque réglage est lu dans la page de l'Atelier : si elle change, ce test le dit.
  const page: string = readFileSync(new URL('../../../assets/avatar/atelier.html', import.meta.url), 'utf8');
  const init = JSON.parse(/const init=(\[[^\]]+\])/.exec(page)![1]) as number[];

  it('ne propose que des réglages qui existent dans l’Atelier', () => {
    const src = page.slice(page.indexOf('const skins='), page.indexOf('const init='));
    const conf = new Function(`${src};return conf`)() as [string, string, unknown, number?][];
    expect(conf.length).toBe(init.length);
    for (const [name, t] of Object.entries(TRAITS)) {
      const [, , kind, optional] = conf[t.index];
      const count = Array.isArray(kind) ? kind.length : typeof kind === 'string' ? kind.split('|').length : (kind as number);
      const max = optional ? count : count - 1;
      for (const v of Object.keys(t.values).map(Number)) {
        if (name === 'hat' && v === 9) continue; // voile : traité à part
        expect(v, `${name} ${v}`).toBeLessThanOrEqual(max);
      }
      expect(Object.keys(t.values).map(Number)).toContain(t.def);
    }
  });

  it('transforme la réponse en réglages complets, lisibles par l’Atelier', () => {
    const r = readScan({ ...face, alt: { hair: 4, face: 0, eyes: 3, nose: 6 } });
    if (!r.ok) throw new Error(r.reason);
    expect(r.proposals).toHaveLength(3);
    for (const p of r.proposals) {
      expect(JSON.parse(p).version).toBe(6);
      expect(options(p)).toHaveLength(init.length);
      expect(p.length).toBeLessThan(1200);
    }
    const o = options(r.proposals[0]);
    expect([o[0], o[24], o[25], o[26], o[28], o[29], o[32]]).toEqual([2, 9, 0, 4, 2, 0, 4]);
    expect(options(r.proposals[1])[24]).toBe(4);
    expect(options(r.proposals[2])[24]).toBe(9);
    expect(options(r.proposals[2])[9]).toBe(3);
  });

  it('ignore les numéros inventés et enlève les propositions en double', () => {
    const r = readScan({ ...face, eyes: 99, glasses: 'rm -rf', lips: -1, alt: { hair: 9, face: 42 } });
    if (!r.ok) throw new Error(r.reason);
    expect(r.proposals).toHaveLength(1);
    const o = options(r.proposals[0]);
    expect([o[9], o[32], o[21]]).toEqual([TRAITS.eyes.def, 0, 1]);
  });

  it('la frange droite ne sert que sur la peau et la couleur du dessin d’origine', () => {
    const hair = (skin: number, hairColor: number) => {
      const r = readScan({ ...face, skin, hairColor, hair: 13 });
      return r.ok ? options(r.proposals[0])[24] : null;
    };
    expect(hair(4, 1)).toBe(13);
    expect(hair(4, 0)).toBe(8);
    expect(hair(1, 1)).toBe(8);
  });

  it('voile : bonnet et cheveux cachés, et l’appli est prévenue', () => {
    const r = readScan({ ...face, hat: 9, hair: 3 });
    if (!r.ok) throw new Error(r.reason);
    expect(r.scarf).toBe(true);
    expect(options(r.proposals[0])[38]).toBe(2);
    expect(options(r.proposals[0])[24]).toBe(0);
  });

  it('explique quand la photo ne convient pas', () => {
    expect(readScan({ faces: 0, ok: true })).toEqual({ ok: false, reason: 'no_face' });
    expect(readScan({ ...face, faces: 3 })).toEqual({ ok: false, reason: 'many_faces' });
    expect(readScan({ ok: false })).toEqual({ ok: false, reason: 'refused' });
    expect(readScan({ error: 'illisible' })).toEqual({ ok: false, reason: 'unavailable' });
    expect(readScan(null)).toEqual({ ok: false, reason: 'unavailable' });
  });

  it('la consigne liste chaque trait et interdit de déduire l’origine', () => {
    for (const n of Object.keys(TRAITS)) expect(SYSTEM).toContain(`- ${n} (`);
    expect(SYSTEM).toContain('Ne déduis ni son âge, ni son origine');
  });
});
