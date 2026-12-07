# Liberate

Coaching de vie gamifié : salle, calories, sommeil, apprentissage, moral, proches, sorties.
Application mobile iOS et Android construite avec Expo (React Native) et Supabase.

## État : socle (phase 1.1)

| Partie | État |
| --- | --- |
| Onboarding complet (questions conditionnelles, plan calculé, consentements, compte) | ✅ |
| Paywall honnête (prix réel en plus gros, frise de l'essai, version gratuite) | ✅ achats simulés |
| Écran Aujourd'hui (niveau, coach, quêtes, coffres, calories) | ✅ |
| Journal (ajout rapide de repas), Progrès, Profil (modifier, consentement santé, suppression du compte) | ✅ |
| Sorties IRL : événements par jour, recherche en langage courant, amis intéressés, plans, check-in sur place (+60 XP) | ✅ événements d'exemple |
| Supabase : schéma, RLS, connexion par code e-mail, synchro | ✅ (à brancher, voir plus bas) |
| Scan photo IA, code-barres, voix, coach IA, programmes de salle, HealthKit / Health Connect | Phase 1.2 et suivantes |
| RevenueCat (vrais achats), PostHog, Sentry | À brancher, interfaces prêtes |

## Lancer l'appli

```bash
npm install
npx expo start          # puis scanner le QR code avec Expo Go
npx expo start --web    # version navigateur
```

Sans fichier `.env`, l'appli tourne en **mode local** : tout reste sur l'appareil.

## Brancher Supabase

1. Dans le tableau de bord Supabase, créer un projet **en région UE** (Francfort ou Paris).
2. `SQL Editor` → exécuter dans l'ordre `supabase/migrations/20261207000000_init.sql` puis `20261207010000_irl.sql`.
3. `Authentication → Email Templates → Magic Link` : remplacer le contenu par un message qui affiche `{{ .Token }}` (le code à 6 chiffres que l'appli demande).
4. Déployer la fonction de suppression de compte :
   ```bash
   npx supabase functions deploy delete-account
   ```
5. Copier `.env.example` en `.env` et remplir `EXPO_PUBLIC_SUPABASE_URL` et `EXPO_PUBLIC_SUPABASE_ANON_KEY` (Project Settings → API). Ne jamais mettre la clé `service_role` dans l'appli.

Règles de sécurité :
- Row Level Security activée sur toutes les tables : chaque utilisateur ne voit que ses lignes.
- `health_profiles` (poids, taille, allergies, sommeil) n'accepte une écriture que si `profiles.consent_sante_at` est renseigné. Sans accord, ces données restent sur le téléphone.
- Sorties : un plan n'est visible que par son créateur et ses invités ; on ne peut inviter que des amis acceptés ; les intérêts ne sont visibles que par les amis acceptés.

## Vérifier

```bash
npx tsc --noEmit   # types
npx vitest run     # tests (plan, garde-fous caloriques, quêtes, progression)
```

## Organisation du code

```
src/app/                 écrans (Expo Router)
  onboarding.tsx         inscription
  paywall.tsx            abonnement
  (tabs)/                Aujourd'hui, Sorties, Journal, Progrès, Profil
  new-plan.tsx           créer un plan IRL avec des amis
src/features/onboarding  étapes, validation, écrans de l'inscription
src/features/today       quêtes et coffre de récompense
src/lib/plan.ts          calcul du plan (Mifflin-St Jeor, plafonds de sécurité)
src/lib/quests.ts        quêtes du jour (remplacées plus tard par le coach IA)
src/lib/progression.ts   XP, niveaux, séries, coffres
src/lib/irl.ts           sorties : événements, recherche, check-in
src/lib/supabase.ts      client et connexion
src/lib/sync.ts          synchronisation (respecte le consentement santé)
src/lib/purchases.ts     achats (simulés, même interface que RevenueCat)
src/lib/analytics.ts     événements produit (à brancher sur PostHog UE)
supabase/                migration SQL et fonction delete-account
```

## Garde-fous santé

- Rythme de perte plafonné à 1 % du poids par semaine.
- Plancher calorique par défaut : 1 200 kcal (femmes), 1 500 kcal (hommes), 1 350 kcal sinon. À valider avec un diététicien.
- Poids visé refusé s'il correspond à un IMC sous 18,5.
- 15 ans minimum.

## Prochaine étape (phase 1.2 : Nutrition)

Scan photo par IA via une Edge Function, code-barres (Open Food Facts), aliments Ciqual, saisie vocale, objectifs qui s'ajustent chaque semaine.
