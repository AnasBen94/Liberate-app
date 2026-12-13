// Lieux réels autour de l'utilisateur (restos, terrains de foot et de basket, salles, parcs…),
// tirés d'OpenStreetMap via Overpass, avec un cache partagé de 7 jours par case de carte.
// Accessible avec la clé anon (JWT) de l'appli, même sans être connecté à un compte : la zone est
// bornée et mise en cache, et rien n'est enregistré sur la personne qui demande.
// Déploiement : supabase functions deploy places
import { createClient } from 'npm:@supabase/supabase-js@2';

import { bboxKey, buildOverpassQuery, isValidBbox, parseOverpass, snapBbox, type Place } from '../_shared/osm.ts';

/** Ancien format : les terrains de foot, basket et tennis avaient chacun leur catégorie, les autres n'existaient pas. */
function legacy(places: Place[]) {
  return places.flatMap((p) => {
    if (p.kind !== 'sport') return [p];
    return p.sport === 'foot' || p.sport === 'basket' || p.sport === 'tennis' ? [{ ...p, kind: p.sport }] : [];
  });
}

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

const TTL_MS = 7 * 24 * 3600 * 1000;
/** Une zone vide est redemandée plus tôt : c'est souvent un serveur Overpass surchargé, pas une zone sans rien. */
const EMPTY_TTL_MS = 3600 * 1000;
const ENDPOINTS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
  'https://overpass.private.coffee/api/interpreter',
];
/** Les clés du cache changent quand les catégories changent. */
const CACHE_VERSION = 'v2:';

async function overpass(query: string) {
  let last = '';
  for (const url of ENDPOINTS) {
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'User-Agent': 'Liberate/0.1 (app mobile; carte des lieux)' },
        body: `data=${encodeURIComponent(query)}`,
        signal: AbortSignal.timeout(30000),
      });
      if (!res.ok) {
        last = `${url} ${res.status}`;
        console.warn('overpass', last, (await res.text()).slice(0, 200));
        continue;
      }
      const data = await res.json();
      // Overpass répond parfois 200 avec une erreur (« remark ») et une liste vide : on passe au serveur suivant.
      if (typeof data?.remark === 'string' && /error|timed out|out of memory/i.test(data.remark)) {
        last = `${url} ${data.remark.slice(0, 200)}`;
        continue;
      }
      if (!Array.isArray(data?.elements) || !data.elements.length) {
        console.warn('overpass vide', url, JSON.stringify(data).slice(0, 300));
        last = `${url} vide`;
        continue;
      }
      return data;
    } catch (e) {
      last = `${url} ${e instanceof Error ? e.message : e}`;
      console.warn('overpass', last);
    }
  }
  if (last.endsWith(' vide')) return { elements: [] };
  throw new Error(last);
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ error: 'method' }, 405);

  let body: { bbox?: unknown; v?: unknown };
  try {
    body = await req.json();
  } catch {
    return json({ error: 'format' }, 400);
  }
  if (!isValidBbox(body.bbox)) return json({ error: 'bbox' }, 400);
  const bbox = snapBbox(body.bbox);
  const key = CACHE_VERSION + bboxKey(bbox);
  // Les versions de l'appli d'avant la catégorie « Sport » attendent foot / basket / tennis.
  const send = (places: Place[], extra: Record<string, unknown>) =>
    json({ bbox, places: body.v === 2 ? places : legacy(places), ...extra });

  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  const { data: cached } = await admin.from('place_cache').select('places, fetched_at').eq('key', key).maybeSingle();
  const age = cached ? Date.now() - new Date(cached.fetched_at).getTime() : Infinity;
  if (cached && age < ((cached.places as Place[]).length ? TTL_MS : EMPTY_TTL_MS)) {
    return send(cached.places as Place[], { cached: true });
  }

  try {
    const places = parseOverpass(await overpass(buildOverpassQuery(bbox)));
    console.log('places', key, places.length);
    if (places.length || !cached || !(cached.places as Place[]).length) {
      await admin.from('place_cache').upsert({ key, places, fetched_at: new Date().toISOString() });
    }
    return send(places.length || !cached ? places : (cached.places as Place[]), { cached: false });
  } catch (e) {
    console.error('overpass', e);
    // Mieux vaut des lieux un peu anciens que rien.
    if (cached) return send(cached.places as Place[], { cached: true, stale: true });
    return json({ error: 'source' }, 502);
  }
});
