-- Liberate : ajout d'amis par recherche de pseudo, en plus des codes d'invitation.
-- Règles, appliquées ici et pas seulement dans l'appli :
--   * on cherche un pseudo, jamais un prénom ; 3 caractères minimum, 20 résultats au plus ;
--   * on n'apparaît que si on l'a choisi : par défaut oui pour les adultes, non pour les 15-17 ans ;
--   * un adulte ne voit jamais un 15-17 ans dans les résultats, et inversement ;
--   * entre 15-17 ans, seul le pseudo exact donne un résultat (pas de navigation par début de pseudo) ;
--   * chercher envoie une demande : l'autre accepte ou refuse, et le refus n'est pas annoncé ;
--   * après un refus, pas de nouvelle demande à la même personne pendant 30 jours ;
--   * 20 demandes en attente au plus, personne de bloqué dans un sens ou dans l'autre ;
--   * plus aucune écriture directe dans friendships : tout passe par les fonctions (âge et blocages vérifiés).

alter table public.profiles add column if not exists pseudo text;
-- null = réglage par défaut selon l'âge (adulte : visible, 15-17 ans : invisible)
alter table public.profiles add column if not exists discoverable boolean;
alter table public.profiles drop constraint if exists profiles_pseudo_format;
alter table public.profiles add constraint profiles_pseudo_format check (pseudo is null or pseudo ~ '^[a-z0-9._]{3,20}$');
create unique index if not exists profiles_pseudo_key on public.profiles (pseudo);

drop policy if exists "friendships: request" on public.friendships;
drop policy if exists "friendships: accept" on public.friendships;

create table if not exists public.friend_declines (
  requester_id uuid not null references auth.users (id) on delete cascade,
  target_id uuid not null references auth.users (id) on delete cascade,
  declined_at timestamptz not null default now(),
  primary key (requester_id, target_id)
);
-- Lisible par personne depuis l'appli : seules les fonctions s'en servent.
alter table public.friend_declines enable row level security;

create or replace function public.is_discoverable(u uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select p.pseudo is not null and coalesce(p.discoverable, public.minor_status(u) = false, false)
  from public.profiles p where p.id = u;
$$;

-- Mon profil social : pseudo, visibilité, et si je suis mineur (pour expliquer les règles).
create or replace function public.my_social_profile() returns json
language sql stable security definer set search_path = public as $$
  select json_build_object('pseudo', p.pseudo, 'discoverable', p.discoverable, 'minor', public.minor_status(p.id))
  from public.profiles p where p.id = auth.uid();
$$;

create or replace function public.set_pseudo(new_pseudo text) returns json
language plpgsql volatile security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  p text := lower(trim(both from replace(coalesce(new_pseudo, ''), '@', '')));
begin
  if me is null then raise exception 'auth_required'; end if;
  if p !~ '^[a-z0-9._]{3,20}$' or p ~ '^[._]' or p ~ '[._]$' then
    return json_build_object('ok', false, 'error', 'invalid');
  end if;
  if p ~ '^(admin|support|moderat|modo|staff|officiel|official|liberate)' then
    return json_build_object('ok', false, 'error', 'taken');
  end if;
  if exists (select 1 from public.profiles where pseudo = p and id <> me) then
    return json_build_object('ok', false, 'error', 'taken');
  end if;
  update public.profiles set pseudo = p where id = me;
  if not found then return json_build_object('ok', false, 'error', 'invalid'); end if;
  return json_build_object('ok', true, 'pseudo', p);
exception when unique_violation then
  return json_build_object('ok', false, 'error', 'taken');
end;
$$;

create or replace function public.set_discoverable(v boolean) returns void
language sql volatile security definer set search_path = public as $$
  update public.profiles set discoverable = v where id = auth.uid();
$$;

-- Recherche : pseudo et avatar seulement, et où on en est avec chaque personne.
create or replace function public.search_users(q text)
returns table (id uuid, pseudo text, avatar jsonb, state text)
language plpgsql stable security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  term text := lower(trim(both from replace(coalesce(q, ''), '@', '')));
  me_minor boolean;
begin
  if me is null then raise exception 'auth_required'; end if;
  if length(term) < 3 or term !~ '^[a-z0-9._]+$' then return; end if;
  me_minor := public.minor_status(me);
  if me_minor is null then return; end if;
  return query
    select p.id, p.pseudo, p.avatar,
      case
        when f.status = 'accepted' then 'friend'
        when f.user_id = me then 'sent'
        when f.friend_id = me then 'received'
        else 'none'
      end
    from public.profiles p
    left join public.friendships f
      on (f.user_id = me and f.friend_id = p.id) or (f.user_id = p.id and f.friend_id = me)
    where p.id <> me
      and p.pseudo is not null
      and (case when me_minor then p.pseudo = term else starts_with(p.pseudo, term) end)
      and public.is_discoverable(p.id)
      and public.minor_status(p.id) = me_minor
      and not public.is_blocked(me, p.id)
    order by (p.pseudo = term) desc, length(p.pseudo), p.pseudo
    limit 20;
end;
$$;

create or replace function public.request_friend(target uuid) returns json
language plpgsql volatile security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  me_minor boolean;
  them_minor boolean;
  link public.friendships;
  waiting int;
begin
  if me is null then raise exception 'auth_required'; end if;
  if target = me then return json_build_object('ok', false, 'error', 'self'); end if;
  if (select pseudo from public.profiles where id = me) is null then
    return json_build_object('ok', false, 'error', 'pseudo_required');
  end if;
  me_minor := public.minor_status(me);
  if me_minor is null then return json_build_object('ok', false, 'error', 'age_unknown'); end if;
  them_minor := public.minor_status(target);
  -- Bloqué, invisible ou d'une autre tranche d'âge : même réponse que « introuvable ».
  if them_minor is distinct from me_minor or public.is_blocked(me, target) then
    return json_build_object('ok', false, 'error', 'not_found');
  end if;

  select * into link from public.friendships
    where (user_id = me and friend_id = target) or (user_id = target and friend_id = me);
  if found then
    if link.status = 'accepted' then return json_build_object('ok', true, 'state', 'friend'); end if;
    if link.user_id = me then return json_build_object('ok', true, 'state', 'sent'); end if;
    -- Cette personne m'avait déjà demandé : on devient amis.
    update public.friendships set status = 'accepted' where user_id = target and friend_id = me;
    delete from public.friend_declines where requester_id = target and target_id = me;
    return json_build_object('ok', true, 'state', 'friend');
  end if;

  if not coalesce(public.is_discoverable(target), false) then
    return json_build_object('ok', false, 'error', 'not_found');
  end if;
  -- Refusé il y a moins de 30 jours : on ne renvoie rien, sans le dire.
  if exists (select 1 from public.friend_declines
             where requester_id = me and target_id = target and declined_at > now() - interval '30 days') then
    return json_build_object('ok', true, 'state', 'sent');
  end if;
  select count(*) into waiting from public.friendships where user_id = me and status = 'pending';
  if waiting >= 20 then return json_build_object('ok', false, 'error', 'limit'); end if;
  insert into public.friendships (user_id, friend_id, status) values (me, target, 'pending');
  return json_build_object('ok', true, 'state', 'sent');
end;
$$;

create or replace function public.cancel_request(target uuid) returns void
language sql volatile security definer set search_path = public as $$
  delete from public.friendships where user_id = auth.uid() and friend_id = target and status = 'pending';
$$;

-- Demandes reçues : pseudo, prénom et avatar de qui me demande.
create or replace function public.my_requests()
returns table (id uuid, pseudo text, prenom text, avatar jsonb, created_at timestamptz)
language sql stable security definer set search_path = public as $$
  select p.id, p.pseudo, p.prenom, p.avatar, f.created_at
  from public.friendships f
  join public.profiles p on p.id = f.user_id
  where f.friend_id = auth.uid() and f.status = 'pending'
    and not public.is_blocked(f.user_id, f.friend_id)
    and public.minor_status(f.user_id) is not distinct from public.minor_status(f.friend_id)
  order by f.created_at desc;
$$;

create or replace function public.respond_request(requester uuid, accept boolean) returns boolean
language plpgsql volatile security definer set search_path = public as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'auth_required'; end if;
  if accept then
    update public.friendships set status = 'accepted'
      where user_id = requester and friend_id = me and status = 'pending'
        and not public.is_blocked(requester, me)
        and public.minor_status(requester) is not distinct from public.minor_status(me)
        and public.minor_status(me) is not null;
    return found;
  end if;
  delete from public.friendships where user_id = requester and friend_id = me and status = 'pending';
  insert into public.friend_declines (requester_id, target_id) values (requester, me)
    on conflict (requester_id, target_id) do update set declined_at = now();
  return true;
end;
$$;

-- Mes amis : on ajoute le pseudo.
drop function if exists public.my_friends();
create function public.my_friends() returns table (id uuid, prenom text, pseudo text, avatar jsonb, since timestamptz)
language sql stable security definer set search_path = public as $$
  select p.id, p.prenom, p.pseudo, p.avatar, f.created_at
  from public.friendships f
  join public.profiles p on p.id = case when f.user_id = auth.uid() then f.friend_id else f.user_id end
  where f.status = 'accepted'
    and auth.uid() in (f.user_id, f.friend_id)
    and not public.is_blocked(f.user_id, f.friend_id);
$$;
