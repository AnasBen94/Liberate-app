@AGENTS.md

# Liberate — règles du projet

Appli qui transforme les bonnes habitudes de la vraie vie en jeu (quêtes, XP, série, avatar chenille → papillon). Promesse : **moins d'écran, plus de vraie vie**. Fondateur et seul décideur : Anas (`AnasBen94`).

## Règles absolues
1. **Secrets** : jamais dans le code, un commit, un log ou un commentaire. Pas de `service_role` dans l'appli (`src/`). Seule la clé anon passe par `EXPO_PUBLIC_*`. L'API Claude n'est appelée que depuis `supabase/functions/`.
2. **Git** : toujours une branche, jamais `main`. On ne fusionne que quand Anas écrit « fusionne ». La PR #11 ne se fusionne que sur sa demande explicite.
3. **15-17 ans** : comptes privés par défaut. Séries entre amis, stories, « Lu », scroll et notifications sociales sont désactivés par défaut. Jamais de contact avec un adulte, jamais trouvables par défaut.
4. **Tout le monde** : un interrupteur pour couper séries et flammes.
5. **Social** : pas de likes publics, pas de fil sans fin, une fin claire (« Tu es à jour »). `EXPO_PUBLIC_SOCIAL` reste non défini dans les builds store.
6. Récompenser l'action, jamais le temps passé dans l'appli. Pas de culpabilisation, pas de récompense payante au hasard, pas de promesse chiffrée sur la dopamine. Ne jamais gonfler un chiffre.
7. Avant une nouvelle fonction : renforce-t-elle la boucle **quête → série → ami** et respecte-t-elle les règles mineurs et UE ? Sinon, le signaler au lieu de la construire.

## Conventions
- Tout texte affiché passe par `tr('texte français')` (`src/i18n/tr.ts`) ; le français sert de clé. Après un nouveau texte : `node scripts/i18n/wrap.mjs --write`, ajouter la traduction dans `scripts/i18n/en.json`, puis `node scripts/i18n/build.mjs` (sort en erreur s'il manque une traduction).
- Les valeurs enregistrées ou comparées (choix d'inscription, unités) restent en français et se traduisent à l'affichage.
- Avatar : style Notionists seulement. La barbe suit la bouche ; casquette seulement avec cheveux courts ; jamais hijab + casquette.
- `src/lib/osm.ts` et `supabase/functions/_shared/osm.ts` restent identiques.
- Supabase : une nouvelle migration = un nouveau fichier. Ne jamais modifier une migration existante.

## Vérifier avant de rendre
`bash scripts/agent/verify.sh` (typecheck, lint, tests, i18n, osm) doit finir en vert.

## S'arrêter et demander quand
- l'action est irréversible (suppression de données, migration destructive, clés) ;
- le changement touche les règles mineurs, la collecte de données ou le paywall ;
- il faut un secret ou un accès qu'on n'a pas ;
- la demande contredit une règle ci-dessus.
