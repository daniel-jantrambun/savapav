# Dossier `harness/` : les règles du dépôt, exécutables

- **Statut** : validé, décisions prises le 2026-12-25 dans la PR n°6 (voir « Décisions »).
  Étape 1 : faite (PR n°7). Étape 2 : faite (PR n°8).
  Étape 3 : faite (PR n°10) ; lignes réelles au lieu du compte de Biome (ADR 0019).
  Étape 4 : faite (branche `feat/web-domains`) ; écarts avec le plan (ADR 0020) : `auth.tsx` dans `domains/accounts`,
  appels Garmin répartis entre `accounts` et `activities`, swc comme parseur de dependency-cruiser.
- **Demande** : un dossier `harness/` qui définit les règles du dépôt : pas de dépendance publiée depuis moins de
  10 jours, taille maximale des fonctions, découpage de `apps/web/src/` en dossiers (`domains`, …).

## Principe

- `docs/` dit **pourquoi** une règle existe (ADR). `harness/` contient la règle **exécutable** : configuration,
  vérification, et un message d'échec qui dit comment corriger, puisque c'est un agent qui le lit.
- Configurer un outil existant avant d'écrire un script ; un script seulement là où aucun outil ne suffit.
- Une seule commande lance tout : `harness/check.sh`. Un seul job CI `harness` l'appelle, et un hook Claude Code
  peut la lancer en fin de tâche.
- Une règle qui ne passe pas sur le code existant démarre avec une **baseline** : aucun nouveau dépassement,
  et la baseline ne fait que rétrécir.

## Cible

```
harness/
  README.md              # index : règle → ce qu'elle vérifie, outil, ADR, comment corriger
  check.sh               # lance toutes les règles, même après un échec ; code de sortie non nul si une échoue
  rules/
    agent-authorship/    # script actuel (.github/scripts/check_agent_authorship.sh)
    python-layers/       # contrats lint-imports (sortis de apps/api/pyproject.toml)
    deps-age/            # dépendances publiées depuis au moins 10 jours
    function-size/       # taille maximale des fonctions + baseline
    web-structure/       # découpage de apps/web/src + règles d'import (dependency-cruiser)
```

Chaque dossier de règle contient un `README.md` court (quoi, pourquoi → ADR, comment corriger), sa config et,
si besoin, son script.

## État des lieux (mesuré le 2026-12-25)

- **Fonctions de plus de 50 lignes** : 25.
  - Python (7) : `create_app` (445 lignes, routes imbriquées), `cli.main` (156), `build_block` (65),
    `category_stats` (57), `_apply_migrations` (57), `build_plan` (55), `analyze` (52).
  - TypeScript (18), dont 9 au-delà de 100 lignes : `ActivityDetailPage` (294), `ActivitiesPage` (268),
    `GraphsPage` (246), `NewBlockPage` (187), `PlanPage` (186), `LoadChart` (173), `GarminCard` (146),
    `NewPlanPage` (128), `PerformanceBody` (123).
- **Front** : 20 fichiers, tous à plat dans `src/` et `src/pages/`. La page Activités assemble plusieurs domaines :
  elle importe `PerformanceCard`, `LoadChart` et `ActivityList` (défini dans `pages/Graphs.tsx`).
- **Outils disponibles** :
  - npm 11 : option `min-release-age` (en jours) ;
  - uv : `exclude-newer = "10 days"` ;
  - Biome 2.5 : `noExcessiveLinesPerFunction` (50 par défaut) et `noExcessiveCognitiveComplexity` ;
  - ruff : `PLR0915` (nombre d'instructions) et `C901` (complexité), mais pas de limite en lignes.

## Étapes

Une PR par étape, dans cet ordre. Chaque étape ajoute son ADR et met à jour `harness/README.md` et `AGENTS.md`.

### 1. Le cadre, sans changer de comportement

- Créer `harness/`, `harness/check.sh`, `harness/README.md`.
- Déplacer les deux règles existantes :
  - `.github/scripts/check_agent_authorship.sh` → `harness/rules/agent-authorship/` ;
  - les contrats lint-imports → `harness/rules/python-layers/importlinter.toml`, lancés avec `--config`.
- **CI** : un job `harness` qui appelle `check.sh`.
  - Le workflow `agent-authorship.yml` appelle le script à son nouvel emplacement et garde son nom de job :
    c'est le check requis du futur ruleset.
- **AGENTS.md** : une ligne « Règles du dépôt : `harness/README.md`, à lancer avec `harness/check.sh` ».
- **Fini quand** : la CI est verte, le comportement est identique, et `lint-imports` a disparu de
  `pyproject.toml`.

### 2. Âge minimal des dépendances : 10 jours

- **Prérequis, verrouillage Python** : passer le backend à uv (`uv.lock` dans `apps/api/`). Le Dockerfile et la
  CI installent depuis le fichier de verrouillage (`uv sync --frozen`). Cela règle aussi la dette technique
  relevée après la panne OpenTelemetry.
- **À l'installation** :
  - `apps/web/.npmrc` : `min-release-age=10` ;
  - `apps/api/pyproject.toml` : `[tool.uv] exclude-newer = "10 days"`.
- **Vérification** : `harness/rules/deps-age/check.py`.
  - Il compare les fichiers de verrouillage (`package-lock.json`, `uv.lock`) entre la base de la PR et la tête,
    et seulement les versions **ajoutées ou modifiées**.
  - Il interroge la date de publication sur les registres npm et PyPI, et échoue sous 10 jours en donnant
    le paquet, la version, sa date de publication et la date à partir de laquelle elle sera acceptée.
- **Exception de sécurité** : une liste `harness/rules/deps-age/exceptions.toml` (paquet, version, raison, date
  d'expiration), pour un correctif de CVE urgent. Elle est aussi reportée dans `min-release-age-exclude`.
- **Mises à jour** : Dependabot pour npm et uv, avec un délai d'attente de 10 jours. Le réglage exact est à
  vérifier au moment de la mise en place.
- **Fini quand** : une PR qui ajoute une version publiée la veille échoue avec un message clair. Test à faire
  sur une branche jetable.

### 3. Taille et complexité maximales des fonctions

Deux limites, cumulées (décision 1) :

- **Lignes** : 50 lignes de corps de fonction.
  - TypeScript : Biome `noExcessiveLinesPerFunction` ;
  - Python : `harness/rules/function-size/check.py` (via `ast`, même façon de compter : le corps de la fonction).
- **Complexité** : les seuils par défaut des outils, à confirmer en mesurant.
  - TypeScript : Biome `noExcessiveCognitiveComplexity` ;
  - Python : ruff `C901`. Aujourd'hui, 6 fonctions dépassent 10 : `create_app`, `cli.main`, `best_efforts`,
    `_session`, `_assign_days`, `build_block`.
- **Baseline** : `harness/rules/function-size/baseline.toml` liste les dépassements actuels des deux limites
  (fichier, fonction, mesure, valeur). Le script échoue si :
  - une fonction hors baseline dépasse une limite ;
  - une fonction de la baseline grossit (lignes) ou se complique (complexité) ;
  - une fonction de la baseline est repassée sous la limite sans être retirée de la liste (pour que la baseline
    rétrécisse vraiment).
- **Message d'échec** : découper la fonction ; pour `create_app`, sortir les routes en `APIRouter` par domaine.
- **Fini quand** : la CI échoue sur une nouvelle fonction de 60 lignes, et sur une nouvelle fonction trop
  complexe, et passe sur le code actuel.
- **Suite, hors de ce plan** : vider la baseline, une PR par fonction ou par fichier, en commençant par
  `create_app` et `cli.main`.

### 4. Découpage de `apps/web/src/`

Comme pour `apps/` : un commit de déplacements seuls (`git mv`), puis un commit pour les imports.

```
src/
  app/            main.tsx, App.tsx (routes), auth.tsx (session)
  domains/
    activities/   Activities, ActivityDetail, Graphs, ActivityList (sorti de Graphs), LoadChart
    plan/         Plan, NewPlan, NewBlock
    performance/  Performance
    accounts/     Login, Setup, Profile, Accounts
  shared/         ui.tsx, charts.tsx, Markdown.tsx, api/client (fetch, erreurs), format générique
```

- `api.ts` (381 lignes) est découpé : le client commun dans `shared/`, les types et appels de chaque domaine dans
  son dossier. Même chose pour `format.ts`.
- **Règles d'import** (dependency-cruiser, config dans `harness/rules/web-structure/`) :
  - `shared/` n'importe ni `domains/` ni `app/` ;
  - un domaine n'importe pas `app/` ;
  - un domaine n'importe un autre domaine que par son `index.ts` (sa vitrine) : la page Activités importe
    `PerformanceCard` depuis `domains/performance`, jamais un fichier interne ;
  - pas de cycle.
- Les tests suivent leur fichier (`format.test.ts`) ; `conventions.test.ts` va dans `shared/` ou `app/`.
- **Fini quand** : lint, tests et build verts, dependency-cruiser vert, l'image sert toutes les pages.

## Décisions

Prises le 2026-12-25 dans la PR n°6.

1. **Taille des fonctions** : en lignes **et** en complexité, les deux limites cumulées (étape 3).
2. **Domaines du front** : la liste proposée ; `performance` reste séparé d'`activities`.
3. **Imports entre domaines** : uniquement par l'`index.ts` de chaque domaine.
4. **uv** : le backend passe à uv (étape 2), qui remplace `pip install -e` dans le Dockerfile, la CI et les
   commandes d'AGENTS.md.

## Risques

- **Étape 2** : changer d'installateur touche le Dockerfile et le déploiement. À vérifier comme pour `apps/` :
  build de l'image et démarrage avec la télémétrie active.
- **Étape 4** : beaucoup d'imports à réécrire ; à faire quand aucune autre PR ne touche `apps/web/src`.
- **Interrogation des registres en CI** (étape 2) : un registre indisponible fait échouer le job. Le script
  réessaie, puis échoue avec un message qui le dit (pas de succès silencieux).
