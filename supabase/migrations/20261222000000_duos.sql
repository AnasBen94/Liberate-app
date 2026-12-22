-- Liberate : la quête à deux. Deux amis, une petite quête par jour, une série commune.
-- Règles appliquées ici et pas seulement dans l'appli :
--   * seulement entre amis (donc jamais entre un adulte et un 15-17 ans, voir 20261212000000_social.sql) ;
--   * un seul duo par paire d'amis, trois au plus par personne ;
--   * la personne invitée doit accepter ; refuser ou arrêter efface le duo, sans prévenir l'autre ;
--   * après un refus, une nouvelle proposition du même ami est ignorée en silence pendant 30 jours ;
--   * on valide le jour même (à un jour près, pour les fuseaux horaires) ;
--   * le mot de l'autre n'est lisible qu'après avoir fait sa propre quête ;
--   * les mots sont choisis dans une liste : aucun texte libre à modérer.
-- Aucune lecture directe : tout passe par les fonctions ci-dessous.

create table if not exists public.duos (
  id uuid primary key default gen_random_uuid(),
  proposer_id uuid not null references auth.users (id) on delete cascade,
  invited_id uuid not null references auth.users (id) on delete cascade,
  quest text not null check (quest in ('marche', 'bouger', 'lire', 'appel', 'dehors', 'sans-tel')),
  status text not null default 'pending' check (status in ('pending', 'active')),
  created_at timestamptz not null default now(),
  check (proposer_id <> invited_id)
);
create unique index if not exists duos_pair on public.duos (least(proposer_id, invited_id), greatest(proposer_id, invited_id));
create index if not exists duos_invited on public.duos (invited_id);
alter table public.duos enable row level security;

create table if not exists public.duo_checks (
  duo_id uuid not null references public.duos (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  day date not null,
  word text check (word is null or word in ('bravo', 'equipe', 'force', 'demain', 'merci', 'voir')),
  created_at timestamptz not null default now(),
  primary key (duo_id, user_id, day)
);
create index if not exists duo_checks_user on public.duo_checks (user_id);
alter table public.duo_checks enable row level security;

-- Refus : lisible par personne depuis l'appli, seules les fonctions s'en servent (comme friend_declines).
create table if not exists public.duo_declines (
  proposer_id uuid not null references auth.users (id) on delete cascade,
  invited_id uuid not null references auth.users (id) on delete cascade,
  declined_at timestamptz not null default now(),
  primary key (proposer_id, invited_id)
);
alter table public.duo_declines enable row level security;

revoke all on public.duos, public.duo_checks, public.duo_declines from anon, authenticated;

create or replace function public.my_duos(today date)
returns table (id uuid, friend_id uuid, quest text, status text, mine boolean, days date[], me_today boolean, friend_today boolean, word text)
language sql stable security definer set search_path = public as $$
  with d as (
    select x.*, case when x.proposer_id = auth.uid() then x.invited_id else x.proposer_id end as other
    from public.duos x
    where auth.uid() in (x.proposer_id, x.invited_id)
  )
  select
    d.id, d.other, d.quest, d.status, d.proposer_id = auth.uid(),
    coalesce((
      select array_agg(a.day order by a.day)
      from public.duo_checks a
      join public.duo_checks b on b.duo_id = a.duo_id and b.day = a.day and b.user_id = d.other
      where a.duo_id = d.id and a.user_id = auth.uid() and a.day > today - 120
    ), '{}'::date[]),
    exists (select 1 from public.duo_checks c where c.duo_id = d.id and c.user_id = auth.uid() and c.day = today),
    exists (select 1 from public.duo_checks c where c.duo_id = d.id and c.user_id = d.other and c.day = today),
    -- Le mot reste caché tant que je n'ai pas fait la mienne.
    (select c.word from public.duo_checks c
      where c.duo_id = d.id and c.user_id = d.other and c.day = today
        and exists (select 1 from public.duo_checks m where m.duo_id = d.id and m.user_id = auth.uid() and m.day = today))
  from d
  where public.are_friends(auth.uid(), d.other) and not public.is_blocked(auth.uid(), d.other)
  order by d.created_at;
$$;

create or replace function public.propose_duo(target uuid, quest text) returns json
language plpgsql volatile security definer set search_path = public as $$
declare
  me uuid := auth.uid();
begin
  if me is null then raise exception 'auth_required'; end if;
  if target is null or target = me or not public.are_friends(me, target) or public.is_blocked(me, target) then
    return json_build_object('ok', false, 'error', 'not_friend');
  end if;
  if propose_duo.quest is null or propose_duo.quest not in ('marche', 'bouger', 'lire', 'appel', 'dehors', 'sans-tel') then
    return json_build_object('ok', false, 'error', 'invalid');
  end if;
  if exists (select 1 from public.duos d where least(d.proposer_id, d.invited_id) = least(me, target) and greatest(d.proposer_id, d.invited_id) = greatest(me, target)) then
    return json_build_object('ok', false, 'error', 'exists');
  end if;
  if exists (select 1 from public.duo_declines x where x.proposer_id = me and x.invited_id = target and x.declined_at > now() - interval '30 days') then
    return json_build_object('ok', true);
  end if;
  if (select count(*) from public.duos d where me in (d.proposer_id, d.invited_id) and (d.status = 'active' or d.proposer_id = me)) >= 3 then
    return json_build_object('ok', false, 'error', 'limit');
  end if;
  begin
    insert into public.duos (proposer_id, invited_id, quest) values (me, target, propose_duo.quest);
  exception when unique_violation then
    return json_build_object('ok', false, 'error', 'exists');
  end;
  return json_build_object('ok', true);
end;
$$;

create or replace function public.answer_duo(duo uuid, accept boolean) returns boolean
language plpgsql volatile security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  proposer uuid;
begin
  if me is null then raise exception 'auth_required'; end if;
  if accept then
    if (select count(*) from public.duos d where me in (d.proposer_id, d.invited_id) and d.status = 'active') >= 3 then return false; end if;
    update public.duos d set status = 'active'
      where d.id = duo and d.invited_id = me and d.status = 'pending'
        and public.are_friends(me, d.proposer_id) and not public.is_blocked(me, d.proposer_id);
  else
    delete from public.duos d where d.id = duo and d.invited_id = me and d.status = 'pending' returning d.proposer_id into proposer;
    if proposer is null then return false; end if;
    insert into public.duo_declines (proposer_id, invited_id) values (proposer, me)
      on conflict (proposer_id, invited_id) do update set declined_at = now();
    return true;
  end if;
  return found;
end;
$$;

create or replace function public.check_duo(duo uuid, day date, word text default null) returns boolean
language plpgsql volatile security definer set search_path = public as $$
#variable_conflict use_column
declare
  me uuid := auth.uid();
  other uuid;
begin
  if me is null then raise exception 'auth_required'; end if;
  select case when d.proposer_id = me then d.invited_id else d.proposer_id end into other
    from public.duos d where d.id = duo and d.status = 'active' and me in (d.proposer_id, d.invited_id);
  if other is null or not public.are_friends(me, other) or public.is_blocked(me, other) then return false; end if;
  if check_duo.day is null or abs(check_duo.day - (now() at time zone 'utc')::date) > 1 then return false; end if;
  insert into public.duo_checks as c (duo_id, user_id, day, word) values (duo, me, check_duo.day, check_duo.word)
    on conflict (duo_id, user_id, day) do update set word = coalesce(excluded.word, c.word);
  return true;
end;
$$;

create or replace function public.leave_duo(duo uuid) returns void
language sql volatile security definer set search_path = public as $$
  delete from public.duos d where d.id = duo and auth.uid() in (d.proposer_id, d.invited_id);
$$;

-- Bloquer quelqu'un efface aussi le duo.
create or replace function public.drop_duo_on_block() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  delete from public.duos d
    where least(d.proposer_id, d.invited_id) = least(new.blocker_id, new.blocked_id)
      and greatest(d.proposer_id, d.invited_id) = greatest(new.blocker_id, new.blocked_id);
  return new;
end;
$$;
drop trigger if exists blocks_drop_duo on public.blocks;
create trigger blocks_drop_duo after insert on public.blocks for each row execute function public.drop_duo_on_block();

revoke all on function public.my_duos(date), public.propose_duo(uuid, text), public.answer_duo(uuid, boolean), public.check_duo(uuid, date, text), public.leave_duo(uuid), public.drop_duo_on_block() from public, anon;
grant execute on function public.my_duos(date), public.propose_duo(uuid, text), public.answer_duo(uuid, boolean), public.check_duo(uuid, date, text), public.leave_duo(uuid) to authenticated;
