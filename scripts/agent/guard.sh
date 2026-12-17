#!/usr/bin/env bash
# Garde-fou du harness : refuse les commits qui contiennent un secret probable
# ou qui touchent une zone protégée. Usage : guard.sh [base]   (défaut : origin/main)
set -uo pipefail
cd "$(dirname "$0")/../.."

base="${1:-origin/main}"
range="$base...HEAD"
added="$(git diff "$range" --unified=0 -- . ':!package-lock.json' ':!scripts/agent/package-lock.json' | grep -E '^\+[^+]' || true)"
files="$(git diff "$range" --name-only)"
fail=0

bad() { echo "✗ $1" >&2; fail=1; }

secret() { # $1 description, $2 regex
  if printf '%s\n' "$added" | grep -qE "$2"; then
    bad "$1"
    printf '%s\n' "$added" | grep -E "$2" | cut -c1-100 | sed 's/^/    /' >&2
  fi
}

secret "Clé Anthropic probable"   'sk-ant-[A-Za-z0-9_-]{10,}'
secret "JWT écrit en dur (eyJ…)"  'eyJ[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{20,}\.'
secret "Clé privée"               'BEGIN (RSA |EC |OPENSSH )?PRIVATE KEY'
secret "Jeton GitHub"             'gh[pousr]_[A-Za-z0-9]{30,}'
secret "Mot de passe écrit en dur" '(password|passwd|mot_de_passe)["'\'']?[[:space:]]*[:=][[:space:]]*["'\''][^"'\'']{4,}'

if git diff "$range" -- src | grep -qE '^\+.*service_role'; then
  bad "service_role référencé dans l'appli (src/)"
fi

if printf '%s\n' "$added" | grep -qE 'EXPO_PUBLIC_SOCIAL[[:space:]]*[:=]'; then
  bad "EXPO_PUBLIC_SOCIAL défini : le social doit rester masqué dans les builds store"
fi

# Zones que l'agent ne doit jamais modifier
protected='^(\.github/|scripts/agent/|\.claude/settings\.json$|eas\.json$)'
if [ "${GUARD_ALLOW_HARNESS:-0}" != "1" ] && printf '%s\n' "$files" | grep -qE "$protected"; then
  bad "Fichier du harness ou de build modifié :"
  printf '%s\n' "$files" | grep -E "$protected" | sed 's/^/    /' >&2
fi

if printf '%s\n' "$files" | grep -qE '(^|/)\.env($|\.)|\.(p8|p12|pem|key|jks|mobileprovision)$'; then
  bad "Fichier sensible dans le diff (.env, clé, certificat…)"
fi

changed_migrations="$(git diff "$range" --name-only --diff-filter=MDR -- supabase/migrations)"
if [ -n "$changed_migrations" ]; then
  bad "Migration existante modifiée ou supprimée (créer un nouveau fichier à la place) :"
  printf '%s\n' "$changed_migrations" | sed 's/^/    /' >&2
fi

if [ "$fail" -eq 0 ]; then echo "✓ Garde-fous OK."; else exit 1; fi
