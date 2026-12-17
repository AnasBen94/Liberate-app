#!/usr/bin/env bash
# Vérifications obligatoires avant chaque PR. S'arrête à la première erreur.
set -euo pipefail
cd "$(dirname "$0")/../.."

step() { printf '\n\033[1m▶ %s\033[0m\n' "$1"; }

step "TypeScript"
npx tsc --noEmit

step "Lint"
npx expo lint

step "Tests"
npx vitest run

step "i18n (catalogues + textes sans traduction)"
node scripts/i18n/build.mjs

step "Copies osm.ts identiques"
diff -q src/lib/osm.ts supabase/functions/_shared/osm.ts

printf '\n\033[32m✓ Tout est vert.\033[0m\n'
