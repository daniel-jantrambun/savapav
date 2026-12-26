# Architecture

Le pourquoi de chaque choix est dans [decisions/](decisions/). Ce document dit seulement comment le code est
organisé. Les règles de couches sont vérifiées en CI par la règle
[python-layers](../harness/rules/python-layers/) du harnais.

## Structure du dépôt

`apps/api/` (backend Python : API, CLI ; sa config, ses tests) et `apps/web/` (front). Docs, CI, Dockerfile et
compose à la racine. Les commandes de l'app se lancent depuis la racine ([ADR 0015](decisions/0015-monorepo-apps.md)).

## Flux

```
FIT Garmin (export zip / sync garminconnect) ─▶ SQLite ─▶ charge (TRIMP, CTL/ATL/TSB)
   ─▶ planificateur déterministe + garde-fous ─▶ plan JSON ─▶ LLM 3B local ─▶ texte des séances (plan_texts)
```

## Couches du backend (`apps/api/src/coach/`)

De haut en bas. Un module n'importe que des couches inférieures.

| Couche | Modules | Rôle |
|---|---|---|
| Façades | `api/`, `cli.py` | FastAPI (`create_app(settings)`) et CLI `coach`. Minces : déléguer à `service.py`. |
| Service | `service.py` | Opérations partagées API/CLI. Lit la base par les repositories, passe les données au calcul, valide les transactions (`commit`). |
| Métier | `planner.py`, `multisport.py`, `performance.py`, `efforts.py`, `llm.py`, `auth.py`, `ingest/` | Planificateurs et garde-fous, prédiction, meilleurs efforts, rédaction LLM, comptes, import. |
| Calcul de base | `load.py`, `activity.py` | TRIMP / Banister ; lecture des courbes dans les FIT. |
| Classement | `sports.py` | Catégorie d'une activité (course, vélo, natation, salle, autre), analyse sur 8 semaines. |
| Accès aux données | `repositories/` | Le SQL, un module par sujet. **Toute requête est filtrée par `user_id`.** Mise en place en cours ([plan](plans/active/2026-12-26-repositories.md)). |
| Socle | `db.py`, `rows.py`, `config.py`, `telemetry.py` | Connexion SQLite, migrations et transaction exclusive, types des lignes, variables d'environnement, OpenTelemetry. |

`api/` contient un routeur par domaine (`accounts`, `admin`, `garmin`, `activities`, `performance`, `plans`), assemblés
par `create_app`. `api/deps.py` fournit ce qu'ils partagent : base, utilisateur connecté et `Context` (configuration,
suivi des tâches de fond), propre à chaque application. Une nouvelle route va dans le routeur de son domaine.

Les modules de calcul (`load`, `planner`, `multisport`, `sports`, `performance`) ne touchent ni la base ni la
config ni le réseau ([ADR 0004](decisions/0004-calcul-pur-separe-de-la-base.md)) : ils se testent sans base.

## Points transverses

- **Garde-fous** : un plan ou un bloc n'est enregistré qu'après `validate_plan` / `validate_block`, sinon
  `service.InvalidPlan` ([ADR 0009](decisions/0009-garde-fous-du-plan.md)).
- **LLM** : `llm.py` reçoit une semaine en JSON compact et renvoie du texte, stocké dans `plan_texts`
  ([ADR 0003](decisions/0003-le-llm-ne-touche-pas-aux-chiffres.md)).
- **Fichiers FIT** : conservés sous `data/fit`, relus à la demande (détail d'une activité, meilleurs efforts,
  `coach reimport`). Incrémenter `EFFORTS_VERSION` (`efforts.py`) relance le calcul des meilleurs efforts.
- **Tâches longues** (import, sync complète, scan des efforts, rédaction LLM) : `BackgroundTasks` FastAPI et un
  endpoint de statut que le front interroge pour la progression.
- **Auth** : sessions côté serveur (cookie `coach_session`) ou `Authorization: Bearer <api_key>`
  ([ADR 0012](decisions/0012-multi-utilisateurs.md)).
- **Base** : `db.connect()` applique les migrations yoyo en attente
  ([ADR 0013](decisions/0013-migrations-yoyo.md)).
- **Configuration** : `config.py` (`COACH_DATA_DIR`, `COACH_DB_PATH`, `COACH_SECRET_KEY`, `COACH_LLM_*`,
  `COACH_COOKIE_SECURE`), voir [.env.example](../.env.example).
- **Télémétrie** : inactive sans `OTEL_EXPORTER_OTLP_ENDPOINT`. Spans métier via `coach.telemetry.tracer`.

## Front (`apps/web/`)

React 19 + Vite + TypeScript + Tailwind, lint Biome, tests Vitest (`*.test.ts` à côté du code). Dans `apps/web/src/`
([ADR 0020](decisions/0020-front-par-domaines.md)) :

- `app/` : démarrage et routes ;
- `domains/` : `accounts`, `activities`, `performance`, `plan`, chacun avec ses pages, son `api.ts` et son `index.ts`
  (seul point d'entrée pour les autres) ;
- `shared/` : client HTTP, composants, graphes et formats communs.

`activities` utilise `accounts` et `performance` ; `plan` utilise `performance`.

FastAPI sert le build (`apps/web/dist` en local, `/app/web/dist` dans l'image ; fallback SPA vers `index.html`).
Conventions : [design/](design/).

## Tests

`apps/api/tests/test_api.py` crée une base temporaire (`dataclasses.replace(load_settings(), …)` avec `tmp_path`) et
appelle `TestClient(create_app(settings))`. Fixtures communes dans `conftest.py` (`conn`, `alice`, `bob`, et `other`, une
deuxième connexion pour vérifier qu'une écriture est validée). Ne jamais écrire dans `data/`.
