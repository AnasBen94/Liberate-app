-- Liberate : schéma initial.
-- Chaque table est protégée par Row Level Security : un utilisateur ne voit et ne modifie que ses lignes.
-- Les données santé sont isolées dans health_profiles et n'y sont écrites qu'avec le consentement explicite.


-- Profil (hors données santé)
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  prenom text not null default '',
  source text,
  age smallint check (age is null or age >= 15),
  genre text,
  activites text[] not null default '{}',
  metier text,
  ecole text,
  niveau_etudes text,
  goals text[] not null default '{}',
  blocages text[] not null default '{}',
  prefs jsonb not null default '{}'::jsonb,
  tel text,
  consent_cgu_at timestamptz,
  consent_sante_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Données santé : uniquement si consent_sante_at est renseigné
create table if not exists public.health_profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  taille_cm numeric(5, 1),
  poids_kg numeric(5, 1),
  poids_cible_kg numeric(5, 1),
  but text,
  rythme_kg numeric(4, 2),
  regime text,
  allergies text[] not null default '{}',
  sommeil jsonb,
  updated_at timestamptz not null default now()
);

-- Plan personnalisé (objectifs chiffrés)
create table if not exists public.plans (
  user_id uuid primary key references auth.users (id) on delete cascade,
  targets jsonb not null,
  updated_at timestamptz not null default now()
);

-- Progression
create table if not exists public.progress (
  user_id uuid primary key references auth.users (id) on delete cascade,
  xp integer not null default 0,
  level smallint not null default 1,
  streak integer not null default 0,
  last_quest_day date,
  badges text[] not null default '{}',
  updated_at timestamptz not null default now()
);

-- Historique des quêtes validées
create table if not exists public.quest_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  day date not null,
  quest_id text not null,
  xp integer not null default 0,
  created_at timestamptz not null default now(),
  unique (user_id, day, quest_id)
);
create index if not exists quest_logs_user_day on public.quest_logs (user_id, day desc);

-- Repas (prêt pour la phase Nutrition)
create table if not exists public.meals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  eaten_at timestamptz not null default now(),
  label text not null,
  kcal integer not null check (kcal >= 0),
  proteines_g numeric(6, 1) not null default 0,
  glucides_g numeric(6, 1) not null default 0,
  lipides_g numeric(6, 1) not null default 0,
  source text not null default 'manuel' -- manuel | photo | code-barres | voix
);
create index if not exists meals_user_time on public.meals (user_id, eaten_at desc);

-- updated_at automatique
create or replace function public.touch_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

do $$
declare t text;
begin
  foreach t in array array['profiles', 'health_profiles', 'plans', 'progress'] loop
    execute format('drop trigger if exists touch_%1$s on public.%1$s', t);
    execute format('create trigger touch_%1$s before update on public.%1$s for each row execute function public.touch_updated_at()', t);
  end loop;
end $$;

-- Row Level Security : chaque utilisateur ne touche qu'à ses propres lignes
alter table public.profiles enable row level security;
alter table public.health_profiles enable row level security;
alter table public.plans enable row level security;
alter table public.progress enable row level security;
alter table public.quest_logs enable row level security;
alter table public.meals enable row level security;

create policy "profiles: own" on public.profiles
  for all using (auth.uid() = id) with check (auth.uid() = id);

-- Écriture santé autorisée seulement si le consentement est enregistré dans le profil
create policy "health: own read" on public.health_profiles
  for select using (auth.uid() = user_id);
create policy "health: own delete" on public.health_profiles
  for delete using (auth.uid() = user_id);
create policy "health: insert with consent" on public.health_profiles
  for insert with check (
    auth.uid() = user_id
    and exists (select 1 from public.profiles p where p.id = auth.uid() and p.consent_sante_at is not null)
  );
create policy "health: update with consent" on public.health_profiles
  for update using (auth.uid() = user_id)
  with check (
    auth.uid() = user_id
    and exists (select 1 from public.profiles p where p.id = auth.uid() and p.consent_sante_at is not null)
  );

create policy "plans: own" on public.plans
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "progress: own" on public.progress
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "quest_logs: own" on public.quest_logs
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "meals: own" on public.meals
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
