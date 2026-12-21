-- Liberate : avatar de l'Atelier d'Anas. L'image (JPEG 512 px, composée dans l'appli) a son propre emplacement,
-- à côté de la photo : passer de l'une à l'autre ne perd rien. Comme la photo, elle est vérifiée par la fonction
-- profile-photo avant d'être montrée, et seuls les amis acceptés peuvent la lire.

alter table public.profiles add column if not exists avatar_path text;

-- Seule la fonction profile-photo (service_role) écrit photo_path et avatar_path.
create or replace function public.protect_photo_path() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if coalesce(auth.role(), '') <> 'service_role' then
    if tg_op = 'INSERT' then
      new.photo_path := null;
      new.avatar_path := null;
    else
      if new.photo_path is distinct from old.photo_path then new.photo_path := old.photo_path; end if;
      if new.avatar_path is distinct from old.avatar_path then new.avatar_path := old.avatar_path; end if;
    end if;
  end if;
  return new;
end $$;

-- Amis : on ajoute l'image d'avatar (en dernier : les anciennes versions lisent les colonnes par leur nom).
drop function if exists public.my_friends();
create function public.my_friends() returns table (id uuid, prenom text, pseudo text, photo_path text, color smallint, level smallint, avatar jsonb, since timestamptz, avatar_path text)
language sql stable security definer set search_path = public as $$
  select p.id, p.prenom, p.pseudo, p.photo_path, p.color, coalesce(g.level, 1)::smallint, p.avatar, f.created_at, p.avatar_path
  from public.friendships f
  join public.profiles p on p.id = case when f.user_id = auth.uid() then f.friend_id else f.user_id end
  left join public.progress g on g.user_id = p.id
  where f.status = 'accepted'
    and auth.uid() in (f.user_id, f.friend_id)
    and not public.is_blocked(f.user_id, f.friend_id);
$$;
revoke execute on function public.my_friends() from public, anon;
grant execute on function public.my_friends() to authenticated;

-- Fichiers : un ami peut lire la photo ou l'image d'avatar en cours, rien d'autre.
drop policy if exists "avatar files: read mine or my friends' current photo" on storage.objects;
create policy "avatar files: read mine or my friends' current photo" on storage.objects for select to authenticated using (
  bucket_id = 'avatars' and (
    (storage.foldername(name))[1] = auth.uid()::text
    or exists (
      select 1 from public.profiles p
      where (p.photo_path = name or p.avatar_path = name)
        and public.are_friends(auth.uid(), p.id)
        and not public.is_blocked(auth.uid(), p.id)
    )
  )
);
