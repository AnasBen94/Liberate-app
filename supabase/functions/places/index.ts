// Lieux réels autour de l'utilisateur (restos, terrains de foot et de basket, salles, parcs…),
// tirés d'OpenStreetMap via Overpass, avec un cache partagé de 7 jours par case de carte.
// Accessible avec la clé anon (JWT) de l'appli, même sans être connecté à un compte : la zone est
// bornée et mise en cache, et rien n'est enregistré sur la personne qui demande.
// Déploiement : supabase functions deploy places
import { createClient } from 'npm:@supabase/supabase-js@2';

import { bboxKey, buildOverpassQuery, isValidBbox, parseOverpass, snapBbox } from '../_shared/osm.ts';

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

const TTL_MS = 7 * 24 * 3600 * 1000;
const ENDPOINTS = ['https://overpass-api.de/api/interpreter', 'https://overpass.private.coffee/api/interpreter'];

async function overpass(query: string) {
  let last = '';
  for (const url of ENDPOINTS) {
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'User-Agent': 'Liberate/0.1 (app mobile; carte des lieux)' },
        body: `data=${encodeURIComponent(query)}`,
        signal: AbortSignal.timeout(28000),
      });
      if (res.ok) return await res.json();
      last = `${url} ${res.status}`;
    } catch (e) {
      last = `${url} ${e instanceof Error ? e.message : e}`;
    }
  }
  throw new Error(last);
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ error: 'method' }, 405);

  let body: { bbox?: unknown };
  try {
    body = await req.json();
  } catch {
    return json({ error: 'format' }, 400);
  }
  if (!isValidBbox(body.bbox)) return json({ error: 'bbox' }, 400);
  const bbox = snapBbox(body.bbox);
  const key = bboxKey(bbox);

  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  const { data: cached } = await admin.from('place_cache').select('places, fetched_at').eq('key', key).maybeSingle();
  if (cached && Date.now() - new Date(cached.fetched_at).getTime() < TTL_MS) {
    return json({ bbox, places: cached.places, cached: true });
  }

  try {
    const places = parseOverpass(await overpass(buildOverpassQuery(bbox)));
    await admin.from('place_cache').upsert({ key, places, fetched_at: new Date().toISOString() });
    return json({ bbox, places, cached: false });
  } catch (e) {
    console.error('overpass', e);
    // Mieux vaut des lieux un peu anciens que rien.
    if (cached) return json({ bbox, places: cached.places, cached: true, stale: true });
    return json({ error: 'source' }, 502);
  }
});
