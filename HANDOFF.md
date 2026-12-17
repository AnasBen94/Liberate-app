# Liberate — Handoff

_État au 17 décembre 2026. Ce document résume le projet pour la personne (ou l'agent) qui reprend._

## 1. Le produit en une phrase

Liberate est une appli mobile qui transforme les bonnes habitudes de la vraie vie en jeu : des quêtes chaque jour, de l'XP, une série, et un avatar qui évolue de chenille à papillon. Promesse : **moins d'écran, plus de vraie vie**.

Fondateur : Anas Ben Abdallah. Public visé au lancement : 18-25 ans en Île-de-France (étudiants), puis Belgique, Suisse, Québec, Royaume-Uni et États-Unis. Comptes autorisés dès 15 ans.

## 2. Stack et accès

| Élément | Valeur |
|---|---|
| App | Expo SDK 58, React Native 0.88, Expo Router, zustand, react-native-svg |
| Dépôt | `AnasBen94/Liberate-app` (branche `main`) |
| Backend | Supabase, projet **liberate**, ref `pwlqrwzelnmetmwantcr`, région eu-west-3 |
| URL Supabase | `https://pwlqrwzelnmetmwantcr.supabase.co` |
| EAS | projet `@anas948/liberate`, projectId `a8c698ec-c69c-4a18-817a-57d92399a7ce` |
| Apple | équipe « Anas Ben Abdallah (Individual) » `HCRMQQ66Q7`, App Store Connect app id `6846339988` |
| Carte | MapLibre RN 11 + tuiles OpenFreeMap ; lieux OpenStreetMap via Overpass |
| IA | API Claude, appelée seulement côté serveur (fonctions Supabase) |

**Secrets : jamais dans le code ni dans une conversation.**
- `ANTHROPIC_API_KEY` est dans les secrets des fonctions Supabase, saisie par Anas lui-même.
- Le `service_role` ne va jamais dans l'appli.
- L'appli utilise la clé anon (JWT « legacy ») : elle est publique, mais passe par les variables EAS.
- Les mots de passe et codes Apple ou Expo sont tapés par Anas lui-même.

## 3. Ce que fait l'appli (sur `main`)

- **Quêtes quotidiennes** dans 4 domaines : Corps (salle, calories, sommeil), Esprit (apprentissage, moral), Liens (famille, amis, couple), Fun (sorties, déconnexion). Elles donnent de l'XP, des coffres et des badges, et font avancer les niveaux.
- **Série** avec gels de série et paliers. Un mineur reçoit 2 gels par semaine.
- **Photo de profil** (l'avatar Notionists a été retiré, PR #17) : photo prise ou choisie, recadrée, compressée en 512 px, vérifiée par IA côté serveur (fonction `profile-photo`), visible des amis seulement. Sans photo : initiale sur une couleur. Le cadre autour montre l'étape (œuf, chenille, cocon, papillon, légendaire). Couleurs et titres se débloquent par niveau.
- **Journal** : sommeil, pas, eau, calories, humeur, temps d'écran et suivis perso. Apple Santé et Health Connect sont optionnels.
- **Plan perso** à l'inscription : calories, macros, coucher, séances par semaine.
- **Salle** : splits (Full body, Upper/Lower, PPL, Arnold…), séances guidées avec charges et repos, plus de 100 exercices, et « Ne pas déranger » pendant les séances.
- **Coach IA** (fonction `coach-chat`) : il lit le programme ou l'emploi du temps (fonction `ai-import`, photo ou PDF) et place les séances. Il répond dans la langue de l'appli. 5 messages par jour en gratuit.
- **Carte** : restos, terrains de sport, salles, piscines, parcs et lieux culturels, partout dans le monde.
- **Sorties** : des événements avec check-in sur place. Les données sont encore fictives.
- **Social** : pseudo, ajout par recherche ou code, moment du jour façon BeReal, discussions avec texte, photos et notes vocales, signalement et blocage. Adultes et 15-17 ans sont séparés. Un mineur n'est pas trouvable par défaut.
- **Rappels** : 3 par jour au maximum, avec des heures calmes.
- **Premium** (paywall caché dans les builds store pour l'instant) : coach illimité, scan des repas, programmes complets.
- **Langues** : français et anglais complets. Les 8 autres (es, ar, it, de, pt, zh, ru, nl) retombent sur l'anglais.

## 4. Pull requests

| PR | Statut | Contenu |
|---|---|---|
| #12, #13, #14, #15 | fusionnées | carte, avatars Notionists, catégorie Sport, traduction anglaise |
| **#16** `stories` | **ouverte** | stories de 24 h, série masquable, réglages 15-17 ans (détails §6) |
| **#17** `profile-photo` | **ouverte** (sur #16) | photo de profil à la place des avatars |
| **#11** `supabase-hardening` | **ouverte** | fonctions réservées aux utilisateurs connectés. À fusionner seulement sur demande explicite d'Anas. |

Règles de travail :
- Toujours travailler sur une branche.
- Fusionner seulement quand Anas dit « fusionne ».
- PR créée avec `gh api repos/AnasBen94/Liberate-app/pulls --input pr.json`, fusionnée avec `gh api -X PUT .../pulls/N/merge -f merge_method=squash`.

## 5. Supabase

**Migrations** (toutes appliquées sur le projet distant, celle des stories comprise) :
`init`, `irl`, `ai`, `avatar`, `social`, `friend_search`, `place_cache`, `stories`, `profile_photo`.

Les stories utilisent aussi `pg_cron` : la tâche `purge-old-stories`, lancée toutes les heures, supprime les lignes de plus de 7 jours.

**Fonctions déployées :**

| Fonction | Rôle |
|---|---|
| `coach-chat` | Coach IA. Prend en compte `lang`. |
| `ai-import` | Lit un PDF ou une photo (programme, emploi du temps). |
| `delete-account` | Supprime le compte. |
| `profile-photo` | Vérifie (modération IA) et enregistre la photo de profil, ou la retire. |
| `places` | Proxy Overpass avec cache. **Ne marche plus** : Overpass bannit les adresses Supabase. Gardée seulement pour les anciens builds. |

## 6. Détails des dernières fonctions

**Carte**
- Les lieux sont demandés depuis le téléphone (`src/lib/places.ts`). Deux serveurs Overpass sont interrogés en même temps (overpass-api.de et maps.mail.ru), avec un cache de 7 jours sur l'appareil.
- Le premier chargement d'une zone peut prendre 40 à 60 s : les serveurs publics sont lents.
- Si c'est trop lent, l'option fiable est Geoapify (gratuit jusqu'à 3 000 requêtes par jour, avec une clé).
- `src/lib/osm.ts` est copié à l'identique dans `supabase/functions/_shared/osm.ts`, et un test vérifie que les deux copies sont égales.

**Traduction**
- Tout le texte passe par `tr('texte français')` (`src/i18n/tr.ts`). Le français sert de clé.
- Le catalogue anglais est `src/i18n/catalog/en.ts`, généré depuis `scripts/i18n/en.json`.
- La langue est lue au démarrage depuis un fichier sur le téléphone. Changer de langue redémarre l'appli (`reloadAppAsync`).
- Outils : `node scripts/i18n/wrap.mjs --write` (entoure les nouveaux textes), puis `node scripts/i18n/build.mjs` (génère les catalogues et liste les textes manquants).
- Les valeurs enregistrées ou comparées (choix de l'inscription, unités) restent en français et sont traduites à l'affichage.

**Stories (PR #16)**
- Table `stories` et bucket privé `stories`. Lisibles par les amis seulement, non bloqués, pendant moins de 24 h.
- Deux types : `quest` (+15 XP, 3 par jour) et `free` (+5 XP, 1 par jour).
- Les réactions arrivent dans la discussion privée (`messages.story_id`). Pas de likes publics. Le lecteur se termine sur « Tu es à jour ».
- Après 24 h, l'appli de l'auteur efface sa photo et sa ligne.
- Limite connue : si l'auteur ne rouvre pas l'appli pendant 7 jours, la photo reste dans le stockage, invisible pour les autres. Il faudra ajouter un nettoyage côté serveur.

**Réglages « Amis et séries »**
- « Afficher ma série » (pour tout le monde).
- Stories et « Lu » sont désactivés par défaut chez les 15-17 ans (`socialPrefs` dans `src/store/app.ts`).

## 7. Build et publication

Sur le PC Windows d'Anas (`C:\Users\anasb\Documents\Liberate-app`), dans PowerShell. Utiliser `npm.cmd` et `npx.cmd`, car l'exécution des scripts `.ps1` est bloquée.

```powershell
cd C:\Users\anasb\Documents\Liberate-app; git pull; npm.cmd ci
$env:EXPO_APPLE_ID="anas.benabdallah01@gmail.com"; npx.cmd eas-cli@latest build --platform ios --profile production --auto-submit
```

- Variables EAS de production : `EXPO_PUBLIC_SUPABASE_URL` et `EXPO_PUBLIC_SUPABASE_ANON_KEY` (le JWT anon legacy).
- `EXPO_PUBLIC_SOCIAL` n'est **pas** défini, donc **le social est masqué dans les builds store** en attendant un avis juridique.
- Pour donner l'appli à des testeurs : TestFlight, en interne (jusqu'à 100 personnes, sans vérification Apple) ou en externe avec un lien public (vérification Apple au premier build).

Vérifications avant chaque PR :
```bash
npx tsc --noEmit && npx expo lint && npx vitest run && node scripts/i18n/build.mjs
```

Limites de l'environnement cloud : pas d'accès à supabase.co, expo.dev, Figma ni Overpass. `npx expo install` échoue, mais `npm install` marche.

## 8. Reste à faire (technique)

1. Fusionner la PR #16, puis faire un build iOS.
2. **Emails de connexion** : brancher un SMTP personnalisé (Resend), un modèle de code à usage unique avec `{{ .Token }}` et un domaine d'envoi. Une proposition attend l'accord d'Anas : utiliser **bridge-agency.eu**. C'est indispensable pour le coach, qui demande un compte connecté.
3. Fusionner la PR #11 quand Anas le demande.
4. Mettre un e-mail de contact dans `CONFIDENTIALITE.md`.
5. Préparer le nom et la fiche App Store. Créer le compte Google Play et faire un build Android.
6. Traduire les 8 autres langues : ajouter `scripts/i18n/<lang>.json` puis lancer `build.mjs`.
7. Ajouter un nettoyage serveur des photos de stories orphelines.

## 9. Feuille de route produit (décidée en discussion, pas encore construite)

Par ordre de priorité :
1. **Flammes entre amis** : une série partagée avec chaque ami, qui évolue à 7, 30 et 100 jours, avec un rappel envoyé par l'ami et un sauvetage par gel. Ensuite, les flammes de groupe.
2. **Ligues hebdomadaires** façon Duolingo : 30 personnes de niveau proche, jamais de classement mondial.
3. **Coffre du soir** et **récap du dimanche** à partager, en format vertical.
4. **Scroll limité** : un fil de vidéos de la vraie vie, environ 20 min par jour. Chaque quête validée rend 5 min (10 min de plus au maximum), avec un bonus si on s'arrête avant la fin. Les 15-17 ans ne voient que leurs amis et le contenu officiel.
5. **« Pour toi »** inspiré de TikTok : quêtes, sorties et lieux qui s'adaptent à ce que la personne fait vraiment, avec environ 20 % de découverte. Il optimise le temps passé dans la vraie vie, pas le temps d'écran.
6. **Musique** :
   - les sons de récompense et un jingle Liberate libres de droits ;
   - l'avatar avec un casque pendant les séances ;
   - le bouton « Ma playlist » vers Spotify ou Apple Music ;
   - un autocollant « En écoute » en lien dans les stories (jamais de musique sous licence intégrée).
7. **Croissance** : bouton de partage TikTok (série, niveau, récap) avec un code d'invitation, et des micro-influenceurs payés pour 2 à 4 posts par mois.

## 10. Règles produit à respecter

- Le social sert la vraie vie : pas de likes publics, pas de fil sans fin, une fin claire (« Tu es à jour »).
- Récompenser l'action, jamais le temps passé dans l'appli.
- Pas de culpabilisation, pas de récompense payante au hasard, pas de promesses chiffrées sur la dopamine.
- **15-17 ans** : comptes privés par défaut. Désactivés par défaut : séries entre amis, contenus éphémères, « Lu », scroll et notifications sociales (lignes directrices DSA article 28). Jamais de contact avec un adulte.
- **Pour tout le monde** : un interrupteur pour couper séries et flammes. La proposition de Digital Fairness Act du 11/11/2026 n'est pas encore une loi, mais elle va dans ce sens.
- Ne jamais gonfler les chiffres. Mesurer la rétention à J1, J7 et J30 avant de pousser l'acquisition.
- Lancer en grappes denses (une fac, une ville) pour éviter un réseau vide. La modération doit grandir avec les utilisateurs.

## 11. Erreurs à éviter (retours d'expérience)

- **BeReal** : trop de fonctions boguées, des notifications qui punissent, pas de modèle économique.
- **Pokémon GO** : tout reposait sur la nouveauté, sans progression structurée.
- **Yik Yak** : la modération n'a pas suivi la croissance.
- **Noom** : un coaching qui coûtait plus qu'il ne rapportait, d'où la limite au coach IA en gratuit.
- **IRL** : des chiffres d'utilisateurs gonflés.

Avant chaque nouvelle fonction, vérifier qu'elle renforce la boucle **quête → série → ami** et qu'elle respecte les règles mineurs et UE.
