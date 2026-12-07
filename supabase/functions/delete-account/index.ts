// Supprime le compte de l'utilisateur connecté et, par cascade, toutes ses données.
// Déploiement : supabase functions deploy delete-account
// La clé service_role n'existe que côté serveur (variable d'environnement de la fonction).
import { createClient } from 'npm:@supabase/supabase-js@2';

Deno.serve(async (req) => {
  if (req.method !== 'POST') return new Response('Method not allowed', { status: 405 });

  const authHeader = req.headers.get('Authorization') ?? '';
  const url = Deno.env.get('SUPABASE_URL')!;
  const anon = Deno.env.get('SUPABASE_ANON_KEY')!;
  const service = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

  // Identifie l'utilisateur à partir de son propre jeton
  const asUser = createClient(url, anon, { global: { headers: { Authorization: authHeader } } });
  const { data, error } = await asUser.auth.getUser();
  if (error || !data.user) return new Response('Unauthorized', { status: 401 });

  const admin = createClient(url, service);
  const del = await admin.auth.admin.deleteUser(data.user.id);
  if (del.error) return new Response(del.error.message, { status: 500 });

  return new Response(JSON.stringify({ ok: true }), { headers: { 'Content-Type': 'application/json' } });
});
