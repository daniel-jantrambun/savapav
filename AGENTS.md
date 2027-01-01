# AGENTS.md

Savapav : planificateur d'entraînement personnel (famille), auto-hébergé sur un NAS Synology, y compris
sans AVX. Code, commentaires, messages et docs en français.

Le code est écrit uniquement par les agents ([ADR 0014](docs/decisions/0014-code-ecrit-par-les-agents.md)) :
chaque commit porte la ligne `Co-Authored-By: Claude …`, sinon la CI refuse la PR. Quand une erreur se répète,
corriger le harnais ([harness/](harness/README.md), docs, tests), pas seulement le code.

## Commandes

**Avant toute modification** : créer un worktree avec `harness/worktree.sh <branche>` et y travailler (Claude Code :
`EnterWorktree` avec son `path`). Après le merge : `harness/worktree-close.sh <branche>` (Claude Code : skill
`/worktree-close`). Le dépôt principal reste sur `main`, intact ([worktree](harness/rules/worktree/README.md)).

Backend dans `apps/api/`, front dans `apps/web/`. Depuis la racine (sinon `data/` n'est pas trouvé) :

```bash
uv sync --project apps/api                                              # crée apps/api/.venv ; macOS : brew install libomp (XGBoost)
harness/check.sh                                                        # règles du dépôt (harness/README.md)
(cd apps/api && .venv/bin/ruff check src tests)
apps/api/.venv/bin/pytest apps/api/tests
apps/api/.venv/bin/pytest apps/api/tests/test_planner.py -k nom_du_test # un seul test
apps/api/.venv/bin/uvicorn coach.api:app --reload                       # API :8000, docs /api/docs
cd apps/web && npm install && npm run dev                               # front :5173 (npm, pas pnpm)
cd apps/web && npm run lint && npm test && npm run build   # tests : src/**/*.test.ts(x), Vitest
cd apps/web && npx vitest run src/shared/format.test.ts -t "parseTime"   # un seul test
```

## Règles d'or

1. Le LLM ne touche jamais aux chiffres : son texte va dans `plan_texts`, le plan JSON n'est jamais réécrit.
2. Aucun plan sans `validate_plan` / `validate_block` ; on ne contourne pas un garde-fou, on le signale.
3. Le SQL s'écrit dans `coach/repositories/`, filtré par `user_id` et sans `commit`
   ([python-sql](harness/rules/python-sql/README.md)).
4. `api/` et `cli.py` passent par `service.py` ; les modules de calcul ne touchent ni base, ni config, ni réseau.
5. Schéma : nouvelle migration yoyo, jamais de modification d'une migration existante.
6. Tests sur base temporaire (fixtures de `apps/api/tests/test_api.py`), jamais dans `data/`.
7. Dépendances : `npm install` ou `uv add --project apps/api` ; jamais une version publiée depuis moins de 10 jours
   ([deps-age](harness/rules/deps-age/README.md)).
8. Fonctions de 50 lignes au plus ([function-size](harness/rules/function-size/README.md)) : découper, ne pas toucher à la baseline.
9. Front : un domaine s'importe par son `index.ts`, `shared/` n'importe aucun domaine
   ([web-structure](harness/rules/web-structure/README.md)).
10. Pas de modèle LLM au-delà de 3B, pas de dépendance qui exige AVX, pas de Strava.
11. L'app peut être exposée sur Internet ([ADR 0025](docs/decisions/0025-acces-internet.md)) : toute nouvelle route de
    l'API exige un compte.
12. Dépôt public : code, docs, commits et PR restent généraux. Rien sur une installation réelle (modèle du NAS, domaine,
    adresses, mode d'accès, prénoms) ; utiliser des exemples neutres (`alice`, `savapav.my-domain.com`, `<ip-du-nas>`).

## Où chercher

| Besoin | Fichier |
|---|---|
| Règles du dépôt vérifiées automatiquement | [harness/README.md](harness/README.md) |
| Étapes d'une PR, d'un plan, d'un découpage | [.claude/skills/](.claude/skills/) (skills de Claude Code, lisibles par tous) |
| Organisation du code, couches, flux | [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) |
| Pourquoi un choix a été fait | [docs/decisions/](docs/decisions/) (ADR, index dans le README) |
| Règles d'une fonctionnalité | [docs/product/](docs/product/) |
| Conventions du front | [docs/design/](docs/design/) |
| Tâche longue : écrire puis suivre un plan | [docs/plans/](docs/plans/) |
| Problèmes connus | [docs/tech-debt.md](docs/tech-debt.md) |
| Installation, déploiement, observabilité | [README.md](README.md) |

Une nouvelle décision d'architecture, de fonctionnalité ou de design devient un ADR
([modèle](docs/decisions/_modele.md)), ajouté à l'index.
