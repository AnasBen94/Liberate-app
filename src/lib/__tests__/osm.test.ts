// @ts-ignore : test lancé par Node (vitest), les types Node ne sont pas installés dans l'appli
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

import { KIND_ORDER, MAX_SPAN, buildOverpassQuery, distanceLabel, distanceM, isValidBbox, kindOf, parseOverpass, pitchSport, snapBbox } from '../osm';

describe('lieux OpenStreetMap', () => {
  it('garde la copie du serveur identique à celle de l’appli', () => {
    const app = readFileSync(new URL('../osm.ts', import.meta.url), 'utf8');
    const server = readFileSync(new URL('../../../supabase/functions/_shared/osm.ts', import.meta.url), 'utf8');
    expect(server).toBe(app);
  });

  it('cale la zone sur la grille et la borne', () => {
    const b = snapBbox([2.351, 48.851, 2.379, 48.869]);
    expect(b[0]).toBeLessThanOrEqual(2.351);
    expect(b[3]).toBeGreaterThanOrEqual(48.869);
    expect(snapBbox([2.3512, 48.8511, 2.3791, 48.8689])).toEqual(b);
    const huge = snapBbox([-5, 40, 10, 52]);
    expect(huge[2] - huge[0]).toBeLessThanOrEqual(MAX_SPAN + 0.05);
    expect(isValidBbox(b)).toBe(true);
    expect(isValidBbox([1, 2, 0, 3])).toBe(false);
    expect(isValidBbox('x')).toBe(false);
  });

  it('demande chaque catégorie séparément', () => {
    const q = buildOverpassQuery([2.34, 48.84, 2.36, 48.86]);
    expect(q.match(/out center tags/g)).toHaveLength(KIND_ORDER.length);
    expect(q).toContain('(48.84,2.34,48.86,2.36)');
  });

  it('reconnaît terrains, restos et piscines', () => {
    expect(kindOf({ leisure: 'pitch', sport: 'soccer' })).toBe('sport');
    expect(kindOf({ leisure: 'pitch', sport: 'basketball' })).toBe('sport');
    expect(kindOf({ leisure: 'pitch', sport: 'table_soccer' })).toBeNull();
    expect(pitchSport('multi;soccer')).toBe('foot');
    expect(pitchSport('table_tennis')).toBeNull();
    expect(kindOf({ amenity: 'restaurant', name: 'Chez Lina' })).toBe('food');
    expect(kindOf({ amenity: 'restaurant' })).toBeNull();
    expect(kindOf({ leisure: 'sports_centre', sport: 'swimming' })).toBe('piscine');
    expect(kindOf({ leisure: 'fitness_station' })).toBe('fitness');
    expect(kindOf({ shop: 'bakery' })).toBeNull();
  });

  it('transforme la réponse Overpass, sans doublon', () => {
    const places = parseOverpass({
      elements: [
        { type: 'way', id: 1, center: { lat: 48.79, lon: 2.36 }, tags: { leisure: 'pitch', sport: 'soccer', surface: 'artificial_turf', lit: 'yes' } },
        { type: 'way', id: 1, center: { lat: 48.79, lon: 2.36 }, tags: { leisure: 'pitch', sport: 'soccer' } },
        { type: 'node', id: 2, lat: 48.8, lon: 2.37, tags: { amenity: 'restaurant', name: 'Le Coin', cuisine: 'italian;pizza', website: 'lecoin.fr', 'addr:housenumber': '3', 'addr:street': 'rue Jean', 'addr:city': 'Villejuif' } },
        { type: 'node', id: 3, tags: { amenity: 'cafe', name: 'Sans position' } },
      ],
    });
    expect(places).toHaveLength(2);
    expect(places[0]).toMatchObject({ id: 'w1', kind: 'sport', sport: 'foot', name: 'Terrain de foot', detail: 'gazon synthétique · éclairé' });
    expect(places[1]).toMatchObject({ kind: 'food', website: 'https://lecoin.fr', address: '3 rue Jean, Villejuif', detail: 'italian, pizza' });
  });

  it('affiche les distances', () => {
    const d = distanceM({ lat: 48.8566, lng: 2.3522 }, { lat: 48.8584, lng: 2.2945 });
    expect(d).toBeGreaterThan(4000);
    expect(d).toBeLessThan(4500);
    expect(distanceLabel(240)).toBe('240 m');
    expect(distanceLabel(4230)).toBe('4,2 km');
  });
});
