# Regrouper `src/` et `web/` sous `apps/`

- **Statut** : terminé, PR n°2 mergée le 2026-12-25. Le déploiement de ce merge a échoué à cause d'OpenTelemetry 1.46
  (sans lien avec le déplacement), corrigé par la PR n°3.
- **Demande** : regrouper le backend et le front sous un répertoire `apps/`.
- **Prérequis** : merger d'abord la PR du harnais (AGENTS.md, docs/, lint-imports, vérification d'auteur), pour
  ne pas mélanger les deux changements.

## Cible

Chaque app est autonome : sa config, ses tests, ses dépendances. La racine garde ce qui concerne le dépôt et le
déploiement.

```
apps/
  api/                    # backend Python (paquet savapav, module coach) : API, CLI, sert le front
    pyproject.toml        # ← racine (deps, ruff, pytest, contrats lint-imports)
    yoyo.ini              # ← racine
    src/coach/            # ← src/coach/
    tests/                # ← tests/
  web/                    # ← web/ (inchangé à l'intérieur)
docs/  .github/  Dockerfile  compose*.yaml  .env.example  AGENTS.md  CLAUDE.md  README.md
data/  .venv/             # restent à la racine (non versionnés)
```

Le conteneur garde ses chemins internes (`/app`, `/app/web/dist`, `/data`) : `compose.yaml` et le déploiement
sur le NAS ne changent pas.

## Points à valider

1. **Nom `apps/api`** pour le backend. Alternatives : `apps/coach` (nom du module), `apps/backend`.
2. **Apps autonomes** (`pyproject.toml` et `tests/` dans `apps/api/`) plutôt qu'un `pyproject.toml` à la
   racine qui pointerait vers `apps/api/src`. Plus propre, au prix de commandes un peu plus longues.
3. **Toujours lancer depuis la racine** : `COACH_DATA_DIR` vaut `data` par défaut, relatif au répertoire courant.
   Lancer l'API depuis `apps/api/` créerait une base vide dans `apps/api/data/` au lieu d'utiliser `data/`.

## Étapes

Une PR, deux commits, pour que git suive l'historique des fichiers (`git log --follow`, blame) :

### Commit 1 : déplacements seuls (`git mv`, aucun contenu modifié)

- `src/` → `apps/api/src/`, `tests/` → `apps/api/tests/`
- `pyproject.toml` → `apps/api/pyproject.toml`, `yoyo.ini` → `apps/api/yoyo.ini`
- `web/` → `apps/web/`

### Commit 2 : chemins

| Fichier | Changement |
|---|---|
| `apps/api/src/coach/config.py` | défaut `COACH_WEB_DIR` : `web/dist` → `apps/web/dist` |
| `Dockerfile` | `COPY apps/web/package.json apps/web/package-lock.json`, `COPY apps/web/ ./`, `COPY apps/api/pyproject.toml`, `COPY apps/api/src ./src` ; chemins dans l'image inchangés |
| `.dockerignore` | `tests` → `apps/api/tests`, `web/node_modules` → `apps/web/node_modules`, `web/dist` → `apps/web/dist` |
| `.gitignore` | `web/node_modules/`, `web/dist/` → `apps/web/…` |
| `.github/workflows/test-build-deploy.yml` | filtres `paths` : `apps/**` au lieu de `web/**`, `src/**`, `pyproject.toml` ; `pip install -e 'apps/api[dev]'` ; ruff, lint-imports et pytest avec `working-directory: apps/api` ; front : `working-directory: apps/web`, `cache-dependency-path: apps/web/package-lock.json` |
| `.vscode/settings.json` | `biome.lsp.bin` et `biome.configurationPath` → `apps/web/…` |
| `AGENTS.md` | commandes (voir ci-dessous) |
| `docs/ARCHITECTURE.md`, `docs/design/README.md` | `src/coach/` → `apps/api/src/coach/`, `web/` → `apps/web/` |
| `README.md` | sections « Interface web », « Développement local », « Migrations » |
| `docs/decisions/0013-migrations-yoyo.md` | chemin des migrations (correction de chemin, la décision ne change pas) |
| `docs/decisions/0015-monorepo-apps.md` | nouvel ADR : la structure `apps/` et la règle « lancer depuis la racine » |

Inchangés : `compose.yaml`, `compose-local.yaml`, `install-ollama.yml`, `agent-authorship.yml` (ne vérifie que
`docs/`), `db.py` (migrations trouvées via `__file__`), `web/vite.config.ts`, `web/tsconfig.json`, les imports
Python (`coach.*`).

Commandes après le déplacement :

```bash
.venv/bin/pip install -e 'apps/api[dev]'          # à refaire : l'install éditable pointe vers src/
(cd apps/api && ../../.venv/bin/ruff check src tests && ../../.venv/bin/lint-imports)
.venv/bin/pytest apps/api/tests                   # pytest trouve apps/api/pyproject.toml
.venv/bin/uvicorn coach.api:app --reload          # depuis la racine
(cd apps/api && ../../.venv/bin/yoyo new --sql -m "description" src/coach/migrations)
cd apps/web && npm install && npm run dev
```

## Vérification avant la PR

- [ ] `ruff`, `lint-imports` (3 contrats), `pytest` (97 tests) passent avec les nouvelles commandes.
- [ ] `npm run lint && npm run build` dans `apps/web`.
- [ ] `docker build .` passe, et l'image sert `/` et `/api/health`.
- [ ] `uvicorn` lancé depuis la racine sert le build de `apps/web/dist` et utilise `data/coach.sqlite` existant.
- [ ] `grep` sans résultat pour les anciens chemins (`src/coach`, `web/`, `'.[dev]'`) hors historique.
- [ ] CI verte sur la PR, y compris `agent-authorship`.

## Risques

- **Déploiement** : seul le Dockerfile change, et l'image garde ses chemins internes. En cas de souci après le
  merge, revert de la PR (le déploiement se relance sur `main`).
- **Environnement local** : `.venv` doit être réinstallé (`pip install -e 'apps/api[dev]'`), et
  `src/savapav.egg-info` (non versionné) peut être supprimé.
- **Ruleset GitHub** : si `test` est un check requis, son nom de job ne change pas.
