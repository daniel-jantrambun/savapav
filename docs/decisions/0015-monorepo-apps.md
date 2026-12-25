# 0015 — Les applications regroupées sous `apps/`

- **Statut** : acceptée
- **Date** : 2026-12-25

## Contexte

Le backend (`src/`, `tests/`, `pyproject.toml`, `yoyo.ini` à la racine) et le front (`web/`) étaient mêlés à la
config du dépôt, de la CI et du déploiement.

## Décision

- `apps/api/` : le backend Python, autonome (`pyproject.toml`, `yoyo.ini`, `src/coach/`, `tests/`).
- `apps/web/` : le front, inchangé à l'intérieur.
- À la racine : docs, CI, Dockerfile, compose et `data/` (non versionné) ; l'environnement Python est dans `apps/api/.venv/`.
- Les commandes de l'app (`uvicorn`, `coach`) se lancent depuis la racine : `COACH_DATA_DIR` (`data`) et
  `COACH_WEB_DIR` (`apps/web/dist`) sont relatifs au répertoire courant. Ruff et yoyo se lancent depuis
  `apps/api/`, où est leur config ; les règles du dépôt (`harness/check.sh`) depuis la racine.
- L'image Docker garde ses chemins internes (`/app`, `/app/web/dist`, `/data`) : le déploiement ne change pas.

## Conséquences

- Lancer l'API depuis `apps/api/` créerait une base vide dans `apps/api/data/`.
- Une nouvelle app (ex. un worker) prend sa place dans `apps/` avec sa propre config.
