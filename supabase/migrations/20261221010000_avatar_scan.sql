-- Compteur quotidien des scans d'avatar (fonction avatar-scan), séparé de celui des photos :
-- scanner son visage ne doit pas empêcher d'enregistrer l'avatar ensuite.
alter table public.ai_usage drop constraint if exists ai_usage_kind_check;
alter table public.ai_usage add constraint ai_usage_kind_check check (kind in ('import', 'chat', 'photo', 'scan'));
