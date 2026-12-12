-- Liberate : amis, discussions (texte, notes vocales, photos) et moment photo du jour (façon BeReal).
-- Règles de sécurité, appliquées ici et pas seulement dans l'appli :
--   * on devient amis avec un code d'invitation partagé, ou par recherche de pseudo (voir 20261212020000_friend_search.sql) ;
--   * pas de lien entre un adulte et un 15-17 ans ;
--   * on n'écrit qu'à un ami, jamais à quelqu'un qui nous a bloqués ;
--   * on ne voit les moments de ses amis qu'après avoir posté le sien, le même jour ;
--   * chaque message et chaque moment peut être signalé ; bloquer supprime l'amitié.

-- Âge : date de naissance (prefs.naissance) si connue, sinon l'âge enregistré. Inconnu = null.
create or replace function public.minor_status(u uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select case
    when p.prefs ? 'naissance' and (p.prefs ->> 'naissance') ~ '^\d{4}-\d{2}-\d{2}$'
      then age((p.prefs ->> 'naissance')::date) < interval '18 years'
    when p.age is not null then p.age < 18
    else null
  end
  from public.profiles p where p.id = u;
$$;

-- Blocages
create table if not exists public.blocks (
  blocker_id uuid not null references auth.users (id) on delete cascade,
  blocked_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);
alter table public.blocks enable row level security;
create policy "blocks: read mine" on public.blocks for select using (auth.uid() = blocker_id);
create policy "blocks: unblock" on public.blocks for delete using (auth.uid() = blocker_id);

create or replace function public.is_blocked(a uuid, b uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.blocks
    where (blocker_id = a and blocked_id = b) or (blocker_id = b and blocked_id = a)
  );
$$;

-- Codes d'invitation : un seul actif par personne, valable 7 jours.
create table if not exists public.friend_invites (
  code text primary key check (code ~ '^[A-HJ-NP-Z2-9]{8}$'),
  user_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '7 days'
);
create index if not exists friend_invites_user on public.friend_invites (user_id);
alter table public.friend_invites enable row level security;
create policy "invites: read mine" on public.friend_invites for select using (auth.uid() = user_id);

create or replace function public.create_invite() returns text
language plpgsql volatile security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  alphabet text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  c text;
begin
  if me is null then raise exception 'auth_required'; end if;
  delete from public.friend_invites where user_id = me;
  loop
    c := '';
    for i in 1..8 loop
      c := c || substr(alphabet, 1 + floor(random() * length(alphabet))::int, 1);
    end loop;
    begin
      insert into public.friend_invites (code, user_id) values (c, me);
      return c;
    exception when unique_violation then
      -- très rare : on retire un autre code
    end;
  end loop;
end;
$$;

create or replace function public.accept_invite(invite_code text) returns json
language plpgsql volatile security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  inviter uuid;
  me_minor boolean;
  them_minor boolean;
  name text;
begin
  if me is null then raise exception 'auth_required'; end if;
  select user_id into inviter from public.friend_invites
    where code = upper(trim(invite_code)) and expires_at > now();
  if inviter is null then return json_build_object('ok', false, 'error', 'invalid'); end if;
  if inviter = me then return json_build_object('ok', false, 'error', 'self'); end if;
  if public.is_blocked(me, inviter) then return json_build_object('ok', false, 'error', 'blocked'); end if;
  me_minor := public.minor_status(me);
  them_minor := public.minor_status(inviter);
  if me_minor is null or them_minor is null then return json_build_object('ok', false, 'error', 'age_unknown'); end if;
  if me_minor <> them_minor then return json_build_object('ok', false, 'error', 'age_mismatch'); end if;
  delete from public.friendships where (user_id = me and friend_id = inviter) or (user_id = inviter and friend_id = me);
  insert into public.friendships (user_id, friend_id, status) values (inviter, me, 'accepted');
  select prenom into name from public.profiles where id = inviter;
  return json_build_object('ok', true, 'friend_id', inviter, 'prenom', coalesce(name, ''));
end;
$$;

-- Mes amis (prénom et avatar seulement : rien d'autre du profil n'est partagé).
create or replace function public.my_friends() returns table (id uuid, prenom text, avatar jsonb, since timestamptz)
language sql stable security definer set search_path = public as $$
  select p.id, p.prenom, p.avatar, f.created_at
  from public.friendships f
  join public.profiles p on p.id = case when f.user_id = auth.uid() then f.friend_id else f.user_id end
  where f.status = 'accepted'
    and auth.uid() in (f.user_id, f.friend_id)
    and not public.is_blocked(f.user_id, f.friend_id);
$$;

-- Bloquer : enregistre le blocage et supprime l'amitié dans les deux sens.
create or replace function public.block_user(target uuid) returns void
language plpgsql volatile security definer set search_path = public as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'auth_required'; end if;
  if target = me then return; end if;
  insert into public.blocks (blocker_id, blocked_id) values (me, target) on conflict do nothing;
  delete from public.friendships where (user_id = me and friend_id = target) or (user_id = target and friend_id = me);
end;
$$;

-- Moment photo du jour : une photo de dos et un selfie, une fois par jour.
create table if not exists public.moments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  day date not null,
  back_path text not null,
  front_path text not null,
  caption text check (caption is null or char_length(caption) <= 140),
  created_at timestamptz not null default now(),
  unique (user_id, day)
);
create index if not exists moments_day on public.moments (day, user_id);
alter table public.moments enable row level security;

create or replace function public.has_posted(u uuid, d date) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.moments where user_id = u and day = d);
$$;

create policy "moments: read mine or friends after posting" on public.moments for select using (
  auth.uid() = user_id
  or (public.are_friends(auth.uid(), user_id) and not public.is_blocked(auth.uid(), user_id) and public.has_posted(auth.uid(), day))
);
create policy "moments: post mine" on public.moments for insert with check (
  auth.uid() = user_id
  and split_part(back_path, '/', 1) = auth.uid()::text
  and split_part(front_path, '/', 1) = auth.uid()::text
);
create policy "moments: delete mine" on public.moments for delete using (auth.uid() = user_id);

-- Discussions entre amis
create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references auth.users (id) on delete cascade,
  recipient_id uuid not null references auth.users (id) on delete cascade,
  kind text not null check (kind in ('text', 'voice', 'photo')),
  body text check (body is null or char_length(body) <= 2000),
  media_path text,
  duration_ms integer check (duration_ms is null or duration_ms between 0 and 120000),
  moment_id uuid references public.moments (id) on delete set null,
  created_at timestamptz not null default now(),
  read_at timestamptz,
  check ((kind = 'text' and body is not null) or (kind <> 'text' and media_path is not null))
);
create index if not exists messages_pair on public.messages (sender_id, recipient_id, created_at desc);
create index if not exists messages_inbox on public.messages (recipient_id, created_at desc);
alter table public.messages enable row level security;

create policy "messages: read mine" on public.messages for select using (auth.uid() in (sender_id, recipient_id));
create policy "messages: send to a friend" on public.messages for insert with check (
  auth.uid() = sender_id
  and public.are_friends(sender_id, recipient_id)
  and not public.is_blocked(sender_id, recipient_id)
  and (media_path is null or split_part(media_path, '/', 1) = auth.uid()::text)
);
-- Seul le destinataire marque un message comme lu, et seule cette colonne peut changer.
create policy "messages: mark read" on public.messages for update using (auth.uid() = recipient_id) with check (auth.uid() = recipient_id);
revoke update on public.messages from authenticated;
grant update (read_at) on public.messages to authenticated;
create policy "messages: delete mine" on public.messages for delete using (auth.uid() = sender_id);

-- Signalements : écrits par l'appli, lus seulement par l'équipe (clé de service).
create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  target_id uuid references auth.users (id) on delete set null,
  message_id uuid references public.messages (id) on delete set null,
  moment_id uuid references public.moments (id) on delete set null,
  reason text not null check (reason in ('harcelement', 'contenu_sexuel', 'violence', 'spam', 'autre')),
  created_at timestamptz not null default now()
);
alter table public.reports enable row level security;
create policy "reports: send" on public.reports for insert with check (auth.uid() = reporter_id);

-- Temps réel pour les nouveaux messages
do $$
begin
  alter publication supabase_realtime add table public.messages;
exception when duplicate_object or undefined_object then null;
end $$;

-- Fichiers : privés, rangés par personne (« <id>/<fichier> »).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('chat', 'chat', false, 10485760, array['image/jpeg', 'image/png', 'audio/mp4', 'audio/m4a', 'audio/x-m4a', 'audio/aac', 'audio/webm', 'audio/mpeg']),
  ('moments', 'moments', false, 10485760, array['image/jpeg', 'image/png'])
on conflict (id) do nothing;

create policy "chat files: upload mine" on storage.objects for insert to authenticated
  with check (bucket_id = 'chat' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "chat files: read sent or received" on storage.objects for select to authenticated using (
  bucket_id = 'chat' and (
    (storage.foldername(name))[1] = auth.uid()::text
    or exists (select 1 from public.messages m where m.media_path = name and auth.uid() in (m.sender_id, m.recipient_id))
  )
);
create policy "chat files: delete mine" on storage.objects for delete to authenticated
  using (bucket_id = 'chat' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "moment files: upload mine" on storage.objects for insert to authenticated
  with check (bucket_id = 'moments' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "moment files: read mine or friends after posting" on storage.objects for select to authenticated using (
  bucket_id = 'moments' and (
    (storage.foldername(name))[1] = auth.uid()::text
    or exists (
      select 1 from public.moments mo
      where (mo.back_path = name or mo.front_path = name)
        and public.are_friends(auth.uid(), mo.user_id)
        and not public.is_blocked(auth.uid(), mo.user_id)
        and public.has_posted(auth.uid(), mo.day)
    )
  )
);
create policy "moment files: delete mine" on storage.objects for delete to authenticated
  using (bucket_id = 'moments' and (storage.foldername(name))[1] = auth.uid()::text);
