-- Liberate : avatar façon Memoji, au choix avec la photo ou l'initiale.
-- profiles.avatar (jsonb, déjà là) contient { v: 2, mode: 'avatar' | 'photo' | 'initial', memoji: {...} | null }.
-- Ce n'est qu'un dessin (aucune photo, aucune donnée de santé) : chacun n'écrit que le sien, et seuls
-- ses amis acceptés le reçoivent, par my_friends().

-- Taille raisonnable et forme attendue (le contenu est relu et nettoyé par l'appli).
alter table public.profiles drop constraint if exists profiles_avatar_shape;
alter table public.profiles add constraint profiles_avatar_shape check (
  avatar is null or (jsonb_typeof(avatar) = 'object' and pg_column_size(avatar) < 2048)
);

-- Amis : on ajoute l'avatar et le mode choisi.
drop function if exists public.my_friends();
create function public.my_friends() returns table (id uuid, prenom text, pseudo text, photo_path text, color smallint, level smallint, avatar jsonb, since timestamptz)
language sql stable security definer set search_path = public as $$
  select p.id, p.prenom, p.pseudo, p.photo_path, p.color, coalesce(g.level, 1)::smallint, p.avatar, f.created_at
  from public.friendships f
  join public.profiles p on p.id = case when f.user_id = auth.uid() then f.friend_id else f.user_id end
  left join public.progress g on g.user_id = p.id
  where f.status = 'accepted'
    and auth.uid() in (f.user_id, f.friend_id)
    and not public.is_blocked(f.user_id, f.friend_id);
$$;
revoke execute on function public.my_friends() from public, anon;
grant execute on function public.my_friends() to authenticated;
