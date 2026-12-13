# Traductions

Tout le texte de l'appli passe par `tr('Texte en français')` (src/i18n/tr.ts). Le français sert de clé.

- `node scripts/i18n/wrap.mjs --write` : entoure de `tr()` les nouveaux textes français du code
  (relis le diff : les valeurs enregistrées ou comparées, comme les choix de l'inscription, restent en français
  et se traduisent à l'affichage avec `tr(valeur)`).
- Ajoute les traductions dans `scripts/i18n/<langue>.json` (texte français → traduction, `{0}` gardés).
- `node scripts/i18n/build.mjs` : génère `src/i18n/catalog/<langue>.ts` et liste les textes sans traduction.

Une langue sans catalogue retombe sur l'anglais. Changer de langue redémarre l'appli.
