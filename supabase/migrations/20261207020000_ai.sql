-- Liberate : IA intégrée (compteur d'usage pour maîtriser les coûts, documents importés).

-- Compteur quotidien des appels IA, écrit uniquement par les Edge Functions (service_role).
create table if not exists public.ai_usage (
  user_id uuid not null references auth.users (id) on delete cascade,
  day date not null default current_date,
  kind text not null check (kind in ('import', 'chat')),
  count integer not null default 0,
  primary key (user_id, day, kind)
);
alter table public.ai_usage enable row level security;
create policy "ai_usage: read mine" on public.ai_usage for select using (auth.uid() = user_id);

-- Incrémente et dit si l'appel est autorisé. Appelée par les Edge Functions avec la clé service_role.
create or replace function public.ai_consume(p_user uuid, p_kind text, p_limit integer) returns boolean
language plpgsql security definer set search_path = public as $$
declare n integer;
begin
  insert into public.ai_usage (user_id, day, kind, count) values (p_user, current_date, p_kind, 1)
  on conflict (user_id, day, kind) do update set count = public.ai_usage.count + 1
  returning count into n;
  return n <= p_limit;
end $$;
revoke all on function public.ai_consume(uuid, text, integer) from public, anon, authenticated;

-- Documents importés, une fois validés par l'utilisateur (le fichier d'origine n'est jamais conservé).
create table if not exists public.user_documents (
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null check (kind in ('programme', 'emploi-du-temps')),
  data jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, kind)
);
alter table public.user_documents enable row level security;
create policy "documents: own" on public.user_documents
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
