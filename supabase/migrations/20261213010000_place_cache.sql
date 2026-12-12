-- Cache partagé des lieux OpenStreetMap (une ligne par case de carte de 0,02°).
-- Lu et écrit uniquement par la fonction « places » (clé de service) : aucun accès depuis l'appli.
create table if not exists public.place_cache (
  key text primary key,
  places jsonb not null default '[]'::jsonb,
  fetched_at timestamptz not null default now()
);
alter table public.place_cache enable row level security;
revoke all on public.place_cache from anon, authenticated;
