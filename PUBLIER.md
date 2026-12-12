# Publier Liberate sur l'App Store et Google Play

La config est prête (`eas.json`, `.eas/workflows/publier.yml`, `app.json`). Il reste ce qui demande tes comptes.

## 1. Les comptes (une seule fois)

| Compte | Prix | À savoir |
| --- | --- | --- |
| [Expo](https://expo.dev/signup) | gratuit | Sert à construire et envoyer l'appli. |
| [Apple Developer Program](https://developer.apple.com/programs/enroll/) | 99 $ / an | En individuel (ton nom s'affiche) ou au nom de Bridge (demande un numéro D-U-N-S). La validation peut prendre quelques jours. |
| [Google Play Console](https://play.google.com/console/signup) | 25 $, une fois | Compte **personnel** : avant la mise en ligne, test fermé avec au moins 12 testeurs pendant 14 jours d'affilée. Compte **organisation** (Bridge, D-U-N-S) : pas cette étape. |

## 2. Le premier build, depuis un ordinateur

Windows, Mac ou Linux : pas besoin de Mac. Depuis la branche qui contient tout (`main` une fois les PR fusionnées) :

```bash
npm install
npx eas-cli@latest login
npx eas-cli@latest init          # crée le projet Expo et ajoute son identifiant dans app.json
git commit -am "Projet EAS" && git push
npx eas-cli@latest build --platform all --profile production
```

- **iOS** : connecte-toi avec ton Apple ID quand c'est demandé et laisse EAS créer le certificat et le profil.
- **Android** : laisse EAS générer la clé de signature. Elle reste sur les serveurs Expo ; ne la supprime jamais.

Sans fichier `.env` ni variables d'environnement EAS, l'appli tourne en **mode local** (tout reste sur le téléphone).
Pour brancher Supabase dans les builds de production : expo.dev → projet → **Environment variables** → environnement
`production` → `EXPO_PUBLIC_SUPABASE_URL` et `EXPO_PUBLIC_SUPABASE_ANON_KEY`.

## 3. Le premier envoi

- **iOS** : `npx eas-cli@latest submit --platform ios --latest`. Le build arrive dans TestFlight après 10 à 15 minutes.
- **Android** : la toute première version s'envoie **à la main**. Télécharge le fichier `.aab` depuis la page du build
  sur expo.dev, puis Play Console → ton appli → Tests → Test interne → Créer une version.
  Pour les suivantes, crée une clé de compte de service Google et donne-la à EAS :
  `npx eas-cli@latest credentials --platform android`.

## 4. Ensuite, sans ordinateur

1. expo.dev → projet → **GitHub** : installe l'appli Expo GitHub et relie le dépôt `Liberate-app`.
2. Sur GitHub, crée une **release** avec un tag `v…` (ex. `v1.0.1`) : le workflow `publier.yml` construit iOS et
   Android puis les envoie (TestFlight, et test interne en brouillon sur Google Play).
3. Le numéro de build augmente tout seul. Pour changer la version affichée (`1.0.1`…), modifie `version` dans `app.json`.

## 5. Ce que les stores demandent avant la mise en ligne

- **Une politique de confidentialité en ligne** (une adresse web) : l'appli touche à la santé, l'agenda, l'appareil
  photo et le micro.
- **La fiche** : nom, sous-titre, description, mots-clés, captures d'écran (iPhone 6,9" ; téléphone Android), icône.
- **Les questionnaires** :
  - Apple : confidentialité des données (App Privacy), classification par âge, accès à Santé (HealthKit).
  - Google : sécurité des données, classification du contenu, public cible, déclaration Health Connect
    (pas, sommeil, exercice).
- **Quand le social sera activé** (`EXPO_PUBLIC_SOCIAL=1`) : refaire la classification par âge (échanges entre
  utilisateurs, photos, notes vocales). Le signalement et le blocage sont déjà en place.
- La suppression du compte depuis l'appli (exigée par Apple) existe déjà dans les Réglages.
