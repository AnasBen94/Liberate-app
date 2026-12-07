-- Liberate : sorties IRL (amis, événements, intérêts, plans).
-- Règle de confidentialité : un plan n'est visible que par son créateur et les personnes invitées ;
-- un ami ne voit tes intérêts que si l'amitié est acceptée des deux côtés.

-- Amitiés (demande puis acceptation)
create table if not exists public.friendships (
  user_id uuid not null references auth.users (id) on delete cascade,
  friend_id uuid not null references auth.users (id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted')),
  created_at timestamptz not null default now(),
  primary key (user_id, friend_id),
  check (user_id <> friend_id)
);

create or replace function public.are_friends(a uuid, b uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.friendships f
    where f.status = 'accepted'
      and ((f.user_id = a and f.friend_id = b) or (f.user_id = b and f.friend_id = a))
  );
$$;

-- Événements : importés (source externe) ou créés par un utilisateur
create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  category text not null check (category in ('sport', 'culture', 'food', 'soiree', 'nature', 'atelier')),
  venue text not null,
  address text,
  lat double precision,
  lng double precision,
  starts_at timestamptz not null,
  price_eur numeric(7, 2) not null default 0,
  description text,
  source text not null default 'utilisateur', -- utilisateur | agenda ouvert | partenaire
  source_url text,
  created_by uuid references auth.users (id) on delete set null,
  is_public boolean not null default true,
  created_at timestamptz not null default now()
);
create index if not exists events_starts_at on public.events (starts_at);

-- Intérêts (« Intéressé ») pour un événement
create table if not exists public.event_interests (
  user_id uuid not null references auth.users (id) on delete cascade,
  event_id uuid not null references public.events (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, event_id)
);

-- Plans entre amis
create table if not exists public.irl_plans (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  event_id uuid references public.events (id) on delete set null,
  title text not null,
  venue text not null,
  starts_at timestamptz not null,
  created_at timestamptz not null default now()
);

create table if not exists public.irl_plan_members (
  plan_id uuid not null references public.irl_plans (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  rsvp text not null default 'invited' check (rsvp in ('invited', 'going', 'declined')),
  checked_in_at timestamptz,
  primary key (plan_id, user_id)
);

create or replace function public.is_plan_member(p uuid, u uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.irl_plans pl where pl.id = p and pl.owner_id = u)
      or exists (select 1 from public.irl_plan_members m where m.plan_id = p and m.user_id = u);
$$;

alter table public.friendships enable row level security;
alter table public.events enable row level security;
alter table public.event_interests enable row level security;
alter table public.irl_plans enable row level security;
alter table public.irl_plan_members enable row level security;

-- Amitiés : je vois les liens qui me concernent ; je crée une demande en mon nom ;
-- seul le destinataire peut l'accepter ; chacun peut supprimer le lien.
create policy "friendships: read mine" on public.friendships
  for select using (auth.uid() in (user_id, friend_id));
create policy "friendships: request" on public.friendships
  for insert with check (auth.uid() = user_id and status = 'pending');
create policy "friendships: accept" on public.friendships
  for update using (auth.uid() = friend_id) with check (auth.uid() = friend_id);
create policy "friendships: remove" on public.friendships
  for delete using (auth.uid() in (user_id, friend_id));

-- Événements : publics lisibles par tous les connectés ; privés par leur créateur.
create policy "events: read" on public.events
  for select using (is_public or created_by = auth.uid());
create policy "events: create" on public.events
  for insert with check (created_by = auth.uid() and source = 'utilisateur');
create policy "events: edit own" on public.events
  for update using (created_by = auth.uid()) with check (created_by = auth.uid());
create policy "events: delete own" on public.events
  for delete using (created_by = auth.uid());

-- Intérêts : les miens, et ceux de mes amis acceptés (pour « Karim est intéressé »).
create policy "interests: read mine and friends" on public.event_interests
  for select using (user_id = auth.uid() or public.are_friends(auth.uid(), user_id));
create policy "interests: write mine" on public.event_interests
  for insert with check (user_id = auth.uid());
create policy "interests: delete mine" on public.event_interests
  for delete using (user_id = auth.uid());

-- Plans : visibles par le créateur et les invités ; modifiables par le créateur.
create policy "plans: read members" on public.irl_plans
  for select using (owner_id = auth.uid() or public.is_plan_member(id, auth.uid()));
create policy "plans: create" on public.irl_plans
  for insert with check (owner_id = auth.uid());
create policy "plans: edit own" on public.irl_plans
  for update using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy "plans: delete own" on public.irl_plans
  for delete using (owner_id = auth.uid());

-- Participants : le créateur invite seulement des amis acceptés ; chacun gère sa réponse et son check-in.
create policy "members: read" on public.irl_plan_members
  for select using (public.is_plan_member(plan_id, auth.uid()));
create policy "members: invite friends" on public.irl_plan_members
  for insert with check (
    exists (select 1 from public.irl_plans pl where pl.id = plan_id and pl.owner_id = auth.uid())
    and (user_id = auth.uid() or public.are_friends(auth.uid(), user_id))
  );
create policy "members: answer" on public.irl_plan_members
  for update using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "members: leave or remove" on public.irl_plan_members
  for delete using (
    user_id = auth.uid()
    or exists (select 1 from public.irl_plans pl where pl.id = plan_id and pl.owner_id = auth.uid())
  );
