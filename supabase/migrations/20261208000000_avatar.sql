-- Avatar personnalisé (coiffure, tenue, accessoires…). Pas une donnée de santé :
-- il suit les mêmes règles d'accès que le reste du profil (chacun ne lit et n'écrit que le sien).
alter table public.profiles add column if not exists avatar jsonb;
