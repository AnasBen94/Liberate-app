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
| Coach IA : chat, lecture d'une photo ou d'un PDF (programme de muscu, emploi du temps), semaine organisée, séance du jour | ✅ (réponses d'exemple tant que l'IA n'est pas branchée) |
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
2. `SQL Editor` → exécuter dans l'ordre tous les fichiers de `supabase/migrations/` (du plus ancien au plus récent).
3. `Authentication → Email Templates → Magic Link` : remplacer le contenu par un message qui affiche `{{ .Token }}` (le code à 6 chiffres que l'appli demande).
4. Déployer les fonctions serveur et ajouter la clé de l'API Claude (elle ne quitte jamais le serveur) :
   ```bash
   npx supabase functions deploy delete-account
   npx supabase functions deploy ai-import
   npx supabase functions deploy coach-chat
   npx supabase secrets set ANTHROPIC_API_KEY=ta_cle
   # facultatif : modèles utilisés (par défaut claude-sonnet-5-5 pour lire, claude-haiku-5-5 pour discuter)
   npx supabase secrets set AI_VISION_MODEL=claude-sonnet-5-5 AI_CHAT_MODEL=claude-haiku-5-5
   ```
5. Copier `.env.example` en `.env` et remplir `EXPO_PUBLIC_SUPABASE_URL` et `EXPO_PUBLIC_SUPABASE_ANON_KEY` (Project Settings → API). Ne jamais mettre la clé `service_role` dans l'appli.

Règles de sécurité :
- Row Level Security activée sur toutes les tables : chaque utilisateur ne voit que ses lignes.
- `health_profiles` (poids, taille, allergies, sommeil) n'accepte une écriture que si `profiles.consent_sante_at` est renseigné. Sans accord, ces données restent sur le téléphone.
- Sorties : un plan n'est visible que par son créateur et ses invités ; on ne peut inviter que des amis acceptés ; les intérêts ne sont visibles que par les amis acceptés.

## Publier sur les stores

Config EAS prête (`eas.json`, `.eas/workflows/publier.yml`). Étapes, comptes et exigences des stores : voir [PUBLIER.md](PUBLIER.md).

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
  coach.tsx              coach IA : chat et import de documents
src/features/onboarding  étapes, validation, écrans de l'inscription
src/features/today       quêtes et coffre de récompense
src/lib/plan.ts          calcul du plan (Mifflin-St Jeor, plafonds de sécurité)
src/lib/quests.ts        quêtes du jour (remplacées plus tard par le coach IA)
src/lib/progression.ts   XP, niveaux, séries, coffres
src/lib/irl.ts           sorties : événements, recherche, check-in
src/lib/organizer.ts     lecture des documents, créneaux libres, semaine organisée
src/lib/ai.ts            appels IA (Edge Functions) et coach local de secours
src/lib/supabase.ts      client et connexion
src/lib/sync.ts          synchronisation (respecte le consentement santé)
src/lib/purchases.ts     achats (simulés, même interface que RevenueCat)
src/lib/analytics.ts     événements produit (à brancher sur PostHog UE)
supabase/                migrations SQL, fonctions delete-account, ai-import, coach-chat
```

## IA intégrée

- **Lecture de documents** (`ai-import`) : photo ou PDF d'un programme de muscu ou d'un emploi du temps → JSON vérifié par `parseImport`, à valider par l'utilisateur avant d'être utilisé. Le fichier n'est pas conservé.
- **Organisation** : `weekPlan` cale les séances dans les créneaux libres (30 min de trajet autour des cours, 18 h en semaine, 10 h le week-end, pas de jours consécutifs, séances dans l'ordre A, B, C).
- **Coach** (`coach-chat`) : réponses courtes, contexte du profil, du plan et de la semaine. Règles de sécurité dans le prompt système (pas de diagnostic, pas de régime extrême, 3114 en cas de détresse).
- **Coûts** : compteur quotidien par utilisateur (`ai_usage`), 30 imports et 200 messages par jour au maximum côté serveur ; 5 messages par jour en gratuit côté appli.

## Garde-fous santé

- Rythme de perte plafonné à 1 % du poids par semaine.
- Plancher calorique par défaut : 1 200 kcal (femmes), 1 500 kcal (hommes), 1 350 kcal sinon. À valider avec un diététicien.
- Poids visé refusé s'il correspond à un IMC sous 18,5.
- 15 ans minimum.

## Prochaine étape (phase 1.2 : Nutrition)

Scan photo par IA via une Edge Function, code-barres (Open Food Facts), aliments Ciqual, saisie vocale, objectifs qui s'ajustent chaque semaine.

## Mode focus (« Ne pas déranger »)

Pendant une séance guidée ou un minuteur de quête, Liberate peut mettre le téléphone en « Ne pas déranger ».

- **Android** : module natif local `modules/liberate-focus` (Kotlin). La personne autorise une fois Liberate
  dans « Accès Ne pas déranger » (Liberate l'y emmène). Liberate active alors le mode Priorité au début,
  et le coupe à la fin, sans toucher à un « Ne pas déranger » que la personne avait déjà allumé.
  Les réveils et les contacts autorisés passent toujours.
- **iPhone** : Apple ne permet à aucune appli d'activer une Concentration. L'appli guide la personne pour
  programmer « Ne pas déranger » (ou une Concentration « Sport ») à l'ouverture de Liberate,
  dans Réglages › Concentration › Ajouter une programmation › App.
- Le module natif demande un build de développement (`npx expo run:android` ou EAS Build) ; dans Expo Go
  et sur le web, le mode focus affiche simplement une explication.

## Entraînement

`src/lib/exercises.ts` contient la bibliothèque (plus de 80 exercices, par muscle et matériel) et 7 splits :
Full body, Haut / Bas, Push / Pull / Legs, PPL + Haut / Bas, Arnold split, Un muscle par jour, Cardio + renfo.
Le split conseillé dépend du nombre de séances par semaine et du niveau ; les exercices suivent le matériel
déclaré (salle, haltères à la maison, poids du corps). Chaque exercice peut être remplacé, dans « Mon programme »
ou pendant la séance.

## Avatars

`src/lib/avatar.ts` décrit les avatars (peau, coiffure, couleur, yeux, sourcils, bouche, barbe, lunettes, tenue,
accessoire, fond) et les dessine en formes SVG ; `src/components/avatar.tsx` les affiche. Certains objets se
débloquent avec le niveau (couleurs de cheveux, lunettes de soleil, maillot, casque audio, fond or, couronne…).
L'avatar est enregistré avec le profil (colonne `avatar` en JSON, migration `20261208000000_avatar.sql`).
Les amis ont un avatar tiré de leur prénom, toujours le même.

## Connexions (agenda, santé, « Ne pas déranger », rappels)

Écran `src/app/connexions.tsx`, accessible depuis Profil et Réglages. Tout est coupé par défaut.

- **Agenda** (`expo-calendar`, `src/lib/integrations/calendar.native.ts`) :
  - « Trouver mes créneaux libres » lit les rendez-vous ; `src/lib/slots.ts` place les séances autour
    (marge de 30 minutes, jamais deux jours de suite si possible, 18 h en semaine, 10 h le week-end).
  - « Planifier ma semaine » (dans Mon programme) ajoute les séances, avec un rappel 30 minutes avant.
  - « Ajouter mes sorties » envoie chaque « J'y vais » dans l'agenda, avec un rappel une heure avant.
  - Ces événements vont dans un calendrier « Liberate » à part, facile à masquer ou à supprimer.
- **Santé** : Apple Santé et Forme sur iPhone (`@kingstinct/react-native-healthkit`, `health.ios.ts`),
  Health Connect sur Android (`react-native-health-connect`, `health.android.ts`).
  - Lecture du sommeil : la nuit est pré-remplie dans le journal.
  - Lecture des pas : un suivi « Pas » apparaît dans le journal.
  - Écriture : les séances guidées terminées sont enregistrées comme renforcement musculaire.
  - Les données lues restent sur le téléphone ; elles ne sont jamais envoyées à Supabase.
- **Configuration native** dans `app.json` :
  - plugins `expo-calendar`, `@kingstinct/react-native-healthkit`, `react-native-health-connect`
    et `expo-build-properties` (`minSdkVersion` 26) ;
  - permissions Android pour l'agenda et Health Connect.
- **Build** : aucun de ces modules n'est dans Expo Go ; il faut un build de développement
  (`npx expo run:ios|android` ou `eas build --profile development`). Sur le web et dans Expo Go,
  l'écran explique simplement que la fonction est disponible dans l'appli installée.
