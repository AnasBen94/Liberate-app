// Avatar qui ressemble : lit un selfie et renvoie une à trois propositions de réglages pour l'Atelier.
// La photo n'est ni enregistrée ni écrite dans les journaux : elle est envoyée au modèle, puis oubliée.
// Déploiement : supabase functions deploy avatar-scan
import { claude, consumeQuota, cors, firstJson, json, requireUser } from '../_shared/anthropic.ts';
import { readScan, SYSTEM } from './traits.ts';

const MODEL = Deno.env.get('AI_AVATAR_MODEL') ?? 'claude-sonnet-5-6';
const DAILY_LIMIT = 5;
const MAX_BASE64 = 2_000_000; // ≈ 1,5 Mo, pour une image de 512 px

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ ok: false, reason: 'method' }, 405);

  const user = await requireUser(req);
  if (!user) return json({ ok: false, reason: 'auth' }, 401);

  let body: { data?: unknown };
  try {
    body = await req.json();
  } catch {
    return json({ ok: false, reason: 'format' }, 400);
  }
  const data = body?.data;
  // « /9j/ » : début d'un JPEG en base64.
  if (typeof data !== 'string' || !data.startsWith('/9j/') || data.length > MAX_BASE64) return json({ ok: false, reason: 'format' }, 400);

  try {
    if (!(await consumeQuota(user.id, 'scan', DAILY_LIMIT))) return json({ ok: false, reason: 'quota' }, 429);
    const reply = await claude({
      model: MODEL,
      system: SYSTEM,
      // La réflexion du modèle compte dans cette limite, la réponse fait environ 300 jetons.
      maxTokens: 4000,
      messages: [
        {
          role: 'user',
          content: [
            { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data } },
            { type: 'text', text: 'Règle mon avatar pour qu’il me ressemble.' },
          ],
        },
      ],
    });
    const result = readScan(firstJson(reply));
    return json(result, !result.ok && result.reason === 'unavailable' ? 502 : 200);
  } catch (e) {
    console.error('avatar-scan', e instanceof Error ? e.message : 'erreur');
    return json({ ok: false, reason: 'unavailable' }, 503);
  }
});
