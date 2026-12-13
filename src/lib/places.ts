/**
 * Récupère les lieux réels d'une zone de carte, directement auprès d'OpenStreetMap (Overpass),
 * depuis le téléphone. Les serveurs Overpass publics refusent les adresses des hébergeurs cloud
 * (dont Supabase) : la demande doit donc partir de l'appareil. Chaque zone est gardée 7 jours
 * sur le téléphone pour ne pas redemander les mêmes lieux.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';

import { bboxKey, buildOverpassQuery, parseOverpass, snapBbox, type Bbox, type Place } from './osm';

/** Serveurs Overpass publics, gratuits mais parfois lents ou en panne : on les interroge en même temps. */
const ENDPOINTS = ['https://overpass-api.de/api/interpreter', 'https://maps.mail.ru/osm/tools/overpass/api/interpreter'];
const TIMEOUT_MS = 60000;
const TTL_MS = 7 * 24 * 3600 * 1000;
const PREFIX = 'places:v2:';

const memo = new Map<string, Place[]>();

async function ask(url: string, query: string, signal: AbortSignal): Promise<unknown> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' },
    body: `data=${encodeURIComponent(query)}`,
    signal,
  });
  const text = await res.text();
  // En cas d'erreur, Overpass répond souvent 200 avec une page HTML ou une « remark ».
  if (!res.ok || !text.trimStart().startsWith('{')) throw new Error(`${url} ${res.status}`);
  const data = JSON.parse(text) as { elements?: unknown[]; remark?: string };
  if (!Array.isArray(data.elements) || (data.remark && /error|timed out|memory/i.test(data.remark))) {
    throw new Error(`${url} ${data.remark ?? 'format'}`);
  }
  return data;
}

/** Le premier serveur qui répond correctement gagne ; les autres demandes sont annulées. */
async function overpass(query: string): Promise<unknown> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    return await Promise.any(ENDPOINTS.map((url) => ask(url, query, ctrl.signal)));
  } finally {
    clearTimeout(timer);
    ctrl.abort();
  }
}

export async function fetchPlaces(view: Bbox): Promise<{ bbox: Bbox; places: Place[] }> {
  const bbox = snapBbox(view);
  const key = bboxKey(bbox);
  const hit = memo.get(key);
  if (hit) return { bbox, places: hit };

  const stored = await AsyncStorage.getItem(PREFIX + key).catch(() => null);
  let old: Place[] | null = null;
  if (stored) {
    try {
      const { at, places } = JSON.parse(stored) as { at: number; places: Place[] };
      if (Date.now() - at < TTL_MS) {
        memo.set(key, places);
        return { bbox, places };
      }
      old = places;
    } catch {
      // cache abîmé : on redemande
    }
  }

  let places: Place[];
  try {
    places = parseOverpass(await overpass(buildOverpassQuery(bbox)));
  } catch (e) {
    // Mieux vaut des lieux un peu anciens que rien.
    if (old) return { bbox, places: old };
    throw e;
  }
  if (!places.length) return { bbox, places }; // pas gardé : on redemandera
  if (memo.size > 40) memo.delete(memo.keys().next().value!);
  memo.set(key, places);
  AsyncStorage.setItem(PREFIX + key, JSON.stringify({ at: Date.now(), places })).catch(() => undefined);
  return { bbox, places };
}

/** Ouvre l'itinéraire dans l'appli de plans du téléphone (Plans, Google Maps…), partout dans le monde. */
export function directionsUrl(p: { lat: number; lng: number; name: string }, os: string) {
  if (os === 'ios') return `https://maps.apple.com/?daddr=${p.lat},${p.lng}&q=${encodeURIComponent(p.name)}`;
  return `https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lng}`;
}
