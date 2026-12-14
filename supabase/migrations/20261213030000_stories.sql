-- Liberate : stories entre amis, 24 heures.
-- Deux sortes : « quête » (une quête validée, mise en avant et qui rapporte plus d'XP) et « libre ».
-- Mêmes règles que le reste du social : visible par ses amis seulement (jamais public), pas de lien
-- adulte / 15-17 ans (assuré par les amitiés), rien pour quelqu'un qui nous a bloqués, et signalable.

create table if not exists public.stories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null check (kind in ('quest', 'free')),
  media_path text not null,
  caption text check (caption is null or char_length(caption) <= 140),
  quest_id text check (quest_id is null or char_length(quest_id) <= 80),
  quest_title text check (quest_title is null or char_length(quest_title) <= 80),
  xp integer check (xp is null or xp between 0 and 500),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '24 hours',
  check (kind = 'free' or quest_title is not null)
);
create index if not exists stories_user on public.stories (user_id, created_at desc);
create index if not exists stories_live on public.stories (expires_at);
alter table public.stories enable row level security;

create policy "stories: read mine or friends' live ones" on public.stories for select using (
  auth.uid() = user_id
  or (expires_at > now() and public.are_friends(auth.uid(), user_id) and not public.is_blocked(auth.uid(), user_id))
);
create policy "stories: post mine" on public.stories for insert with check (
  auth.uid() = user_id
  and split_part(media_path, '/', 1) = auth.uid()::text
  and expires_at <= now() + interval '24 hours 1 minute'
);
create policy "stories: delete mine" on public.stories for delete using (auth.uid() = user_id);

-- Répondre à une story arrive dans la discussion ; une story se signale comme un message.
alter table public.messages add column if not exists story_id uuid references public.stories (id) on delete set null;
alter table public.reports add column if not exists story_id uuid references public.stories (id) on delete set null;

-- Fichiers : privés, rangés par personne.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('stories', 'stories', false, 10485760, array['image/jpeg', 'image/png'])
on conflict (id) do nothing;

create policy "story files: upload mine" on storage.objects for insert to authenticated
  with check (bucket_id = 'stories' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "story files: read mine or friends' live ones" on storage.objects for select to authenticated using (
  bucket_id = 'stories' and (
    (storage.foldername(name))[1] = auth.uid()::text
    or exists (
      select 1 from public.stories s
      where s.media_path = name
        and s.expires_at > now()
        and public.are_friends(auth.uid(), s.user_id)
        and not public.is_blocked(auth.uid(), s.user_id)
    )
  )
);
create policy "story files: delete mine" on storage.objects for delete to authenticated
  using (bucket_id = 'stories' and (storage.foldername(name))[1] = auth.uid()::text);

-- Ménage : les stories de plus de 7 jours sont effacées. L'appli de l'auteur retire la photo et la ligne dès
-- sa prochaine ouverture après 24 h ; la ligne n'est plus lisible par personne d'autre après 24 h.
create or replace function public.purge_old_stories() returns void
language sql volatile security definer set search_path = public as $$
  delete from public.stories where expires_at < now() - interval '6 days';
$$;
revoke execute on function public.purge_old_stories() from public, anon, authenticated;

-- Toutes les heures : effacer les lignes de plus de 7 jours (les photos sont retirées par l'appli de l'auteur).
create extension if not exists pg_cron;
select cron.schedule('purge-old-stories', '17 * * * *', $$select public.purge_old_stories()$$);
