-- Liberate : durcissement des fonctions (alertes de sécurité Supabase).
-- * Les fonctions appelées par l'appli exigent déjà un utilisateur connecté (auth_required) : on retire
--   aussi le droit d'exécution aux visiteurs non connectés (anon).
-- * minor_status et is_discoverable ne servent qu'à l'intérieur d'autres fonctions : plus appelables
--   directement, ni par anon ni par un utilisateur connecté (l'âge d'autrui ne doit pas être lisible).
-- * are_friends, is_blocked, has_posted et is_plan_member restent exécutables : les règles RLS s'en servent.
-- * touch_updated_at : search_path fixé.

do $$
declare f text;
begin
  foreach f in array array[
    'public.accept_invite(text)', 'public.block_user(uuid)', 'public.cancel_request(uuid)', 'public.create_invite()',
    'public.my_friends()', 'public.my_requests()', 'public.my_social_profile()', 'public.request_friend(uuid)',
    'public.respond_request(uuid, boolean)', 'public.search_users(text)', 'public.set_discoverable(boolean)',
    'public.set_pseudo(text)'
  ] loop
    execute format('revoke execute on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
  foreach f in array array['public.minor_status(uuid)', 'public.is_discoverable(uuid)'] loop
    execute format('revoke execute on function %s from public, anon, authenticated', f);
  end loop;
end $$;

alter function public.touch_updated_at() set search_path = public;
