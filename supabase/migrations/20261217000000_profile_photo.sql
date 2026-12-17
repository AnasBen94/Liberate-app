-- Liberate : photo de profil à la place de l'avatar personnalisable.
-- La photo est vérifiée par la fonction profile-photo (modération automatique) avant d'être affichée ;
-- seule cette fonction (service_role) peut fixer photo_path. Elle n'est visible que par soi et ses amis
-- acceptés (jamais dans la recherche), pour tout le monde, donc aussi pour les 15-17 ans.

alter table public.profiles add column if not exists photo_path text;
alter table public.profiles add column if not exists color smallint not null default 0 check (color between 0 and 15);

-- photo_path : modifiable seulement par le serveur.
create or replace function public.protect_photo_path() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if coalesce(auth.role(), '') <> 'service_role' then
    if tg_op = 'INSERT' then
      new.photo_path := null;
    elsif new.photo_path is distinct from old.photo_path then
      new.photo_path := old.photo_path;
    end if;
  end if;
  return new;
end $$;
drop trigger if exists profiles_protect_photo on public.profiles;
create trigger profiles_protect_photo before insert or update on public.profiles
  for each row execute function public.protect_photo_path();

-- Amis : prénom, pseudo, photo, couleur et niveau (pour le cadre de niveau).
drop function if exists public.my_friends();
create function public.my_friends() returns table (id uuid, prenom text, pseudo text, photo_path text, color smallint, level smallint, since timestamptz)
language sql stable security definer set search_path = public as $$
  select p.id, p.prenom, p.pseudo, p.photo_path, p.color, coalesce(g.level, 1)::smallint, f.created_at
  from public.friendships f
  join public.profiles p on p.id = case when f.user_id = auth.uid() then f.friend_id else f.user_id end
  left join public.progress g on g.user_id = p.id
  where f.status = 'accepted'
    and auth.uid() in (f.user_id, f.friend_id)
    and not public.is_blocked(f.user_id, f.friend_id);
$$;
revoke execute on function public.my_friends() from public, anon;
grant execute on function public.my_friends() to authenticated;

-- Fichiers : privés, 2 Mo, JPEG, rangés par personne.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', false, 2097152, array['image/jpeg'])
on conflict (id) do nothing;

create policy "avatar files: upload mine" on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "avatar files: read mine or my friends' current photo" on storage.objects for select to authenticated using (
  bucket_id = 'avatars' and (
    (storage.foldername(name))[1] = auth.uid()::text
    or exists (
      select 1 from public.profiles p
      where p.photo_path = name
        and public.are_friends(auth.uid(), p.id)
        and not public.is_blocked(auth.uid(), p.id)
    )
  )
);
create policy "avatar files: delete mine" on storage.objects for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

-- Modération : un quota à part pour les photos.
alter table public.ai_usage drop constraint if exists ai_usage_kind_check;
alter table public.ai_usage add constraint ai_usage_kind_check check (kind in ('import', 'chat', 'photo'));

-- L'ancien avatar n'est plus utilisé : il est effacé (la colonne reste pour les anciennes versions).
update public.profiles set avatar = null where avatar is not null;
