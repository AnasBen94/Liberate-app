/**
 * Récupère les lieux réels d'une zone de carte. Passe par la fonction Supabase « places »
 * (cache partagé, aucune clé dans l'appli) ; sans Supabase (mode local), interroge Overpass directement.
 */
import { bboxKey, buildOverpassQuery, parseOverpass, snapBbox, type Bbox, type Place } from './osm';
import { supabase } from './supabase';

const memo = new Map<string, Place[]>();

export async function fetchPlaces(view: Bbox): Promise<{ bbox: Bbox; places: Place[] }> {
  const bbox = snapBbox(view);
  const key = bboxKey(bbox);
  const hit = memo.get(key);
  if (hit) return { bbox, places: hit };

  let places: Place[];
  if (supabase) {
    const { data, error } = await supabase.functions.invoke<{ places: Place[] }>('places', { body: { bbox } });
    if (error || !data) throw new Error(error?.message ?? 'places');
    places = data.places;
  } else {
    const res = await fetch('https://overpass-api.de/api/interpreter', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: `data=${encodeURIComponent(buildOverpassQuery(bbox))}`,
    });
    if (!res.ok) throw new Error(`overpass ${res.status}`);
    places = parseOverpass(await res.json());
  }
  if (memo.size > 40) memo.delete(memo.keys().next().value!);
  memo.set(key, places);
  return { bbox, places };
}

/** Ouvre l'itinéraire dans l'appli de plans du téléphone (Plans, Google Maps…), partout dans le monde. */
export function directionsUrl(p: { lat: number; lng: number; name: string }, os: string) {
  if (os === 'ios') return `https://maps.apple.com/?daddr=${p.lat},${p.lng}&q=${encodeURIComponent(p.name)}`;
  return `https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lng}`;
}
