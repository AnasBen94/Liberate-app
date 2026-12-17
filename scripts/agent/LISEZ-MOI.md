# Agent Liberate

Un agent Claude qui code à partir d'une issue GitHub, vérifie son travail et ouvre une PR. Il ne fusionne jamais.

## Utilisation
1. Crée une issue qui décrit le changement, depuis ton téléphone si tu veux.
2. Ajoute-lui l'étiquette **`agent`**.
3. L'agent répond sur l'issue et suit le run. Il finit par un compte rendu et une PR :
   - PR normale si les vérifications sont vertes ;
   - PR en brouillon si elles échouent ;
   - rien n'est poussé si un garde-fou bloque.
4. Pour corriger ou relancer, commente sur l'issue ou la PR avec **`/agent ta consigne`**.
5. Relis la PR et écris « fusionne » quand c'est bon.

Seul le compte `AnasBen94` peut déclencher l'agent.

## Mise en place (une fois, par Anas)
1. **Secret** : Settings → Secrets and variables → Actions → *New repository secret* `ANTHROPIC_API_KEY`. Crée une clé dédiée à l'agent dans la console Anthropic et mets-lui un plafond de dépense.
2. **Droits des Actions** : Settings → Actions → General → *Workflow permissions* : « Read and write » et cocher « Allow GitHub Actions to create and approve pull requests ».
3. **Étiquette** : crée l'étiquette `agent` dans Issues → Labels.
4. Optionnel, dans les *Variables* (pas les secrets) : `AGENT_MODEL` (sinon le modèle par défaut du SDK), `AGENT_MAX_BUDGET_USD` (défaut 5), `AGENT_MAX_TURNS` (défaut 80).

## Les 5 briques

| Brique | Fichier | Rôle |
|---|---|---|
| Orchestration | `.github/workflows/agent.yml` | Déclenche, choisit la branche, commit, pousse, ouvre la PR, commente |
| Harness | `scripts/agent/run.mjs` | Boucle Claude Agent SDK, budget et nombre de tours limités, rapport final |
| Sandbox | runner GitHub | Dépôt cloné **sans identifiants** : l'agent ne peut ni pousser ni appeler GitHub |
| Outils | `.claude/settings.json` | Lire, écrire, tests et i18n autorisés ; git push, gh, curl, EAS, Supabase, `.env` et fichiers du harness refusés |
| Session | fil de l'issue / PR | L'historique d'Anas et des runs précédents est relu à chaque run. Les commentaires des autres sont ignorés. |

## Garde-fous rejoués hors de l'agent
- `scripts/agent/guard.sh` bloque le push en cas de clé ou de JWT en dur, de `service_role` dans `src/`, de `EXPO_PUBLIC_SOCIAL` défini, de fichier `.env` ou de certificat, de modification du harness, de `eas.json` ou d'une migration existante.
- `scripts/agent/verify.sh` lance typecheck, lint, vitest, le build i18n et la comparaison des deux `osm.ts`.

L'agent ne peut pas contourner ces garde-fous : le workflow les relance après lui. Pour modifier le harness lui-même, fais-le à la main ou sur une branche à toi.

## Tester sans API
```bash
AGENT_DRY_RUN=1 node scripts/agent/run.mjs context.json /tmp/summary.md   # affiche le prompt construit
bash scripts/agent/guard.sh origin/main
bash scripts/agent/verify.sh
```
