# Décisions (ADR)

Une décision par fichier, numérotée. Une décision acceptée n'est pas modifiée : si elle change, écrire un nouvel
ADR et passer l'ancien au statut « remplacée par NNNN ». Modèle : [_modele.md](_modele.md).

| N° | Décision | Statut |
|---|---|---|
| [0001](0001-hebergement-nas-prive.md) | Hébergement sur le NAS, accès privé uniquement | remplacée par 0025 |
| [0002](0002-planificateur-deterministe-sans-chat.md) | Un outil de planification, pas un chat | acceptée |
| [0003](0003-le-llm-ne-touche-pas-aux-chiffres.md) | Le LLM ne touche jamais aux chiffres | acceptée |
| [0004](0004-calcul-pur-separe-de-la-base.md) | Calcul pur séparé de la base | acceptée |
| [0005](0005-llm-3b-local.md) | LLM 3B local, un appel par semaine | acceptée |
| [0006](0006-sqlite-plutot-que-postgresql.md) | Une seule base SQLite | acceptée |
| [0007](0007-charge-banister-avant-xgboost.md) | Charge CTL/ATL/TSB avant XGBoost | acceptée |
| [0008](0008-import-garmin-sans-strava.md) | Import Garmin, Strava exclu | acceptée |
| [0009](0009-garde-fous-du-plan.md) | Garde-fous du plan | acceptée |
| [0010](0010-multisport-sans-objectif-chiffre.md) | Multisport sans objectif chiffré | acceptée |
| [0011](0011-prediction-de-performance.md) | Prédiction : XGBoost seulement s'il fait mieux | acceptée |
| [0012](0012-multi-utilisateurs.md) | Multi-utilisateurs (famille) | acceptée |
| [0013](0013-migrations-yoyo.md) | Migrations de schéma avec yoyo | acceptée |
| [0014](0014-code-ecrit-par-les-agents.md) | Le code est écrit uniquement par les agents | acceptée |
| [0015](0015-monorepo-apps.md) | Les applications regroupées sous `apps/` | acceptée |
| [0016](0016-tests-front-vitest.md) | Tests du front avec Vitest | acceptée |
| [0017](0017-regles-executables-harness.md) | Les règles du dépôt sont exécutables, dans `harness/` | acceptée |
| [0018](0018-age-minimal-dependances.md) | Dépendances verrouillées, publiées depuis au moins 10 jours | acceptée |
| [0019](0019-taille-des-fonctions.md) | Taille et complexité maximales des fonctions | acceptée |
| [0020](0020-front-par-domaines.md) | Le front est découpé par domaines | acceptée |
| [0021](0021-un-worktree-par-tache.md) | Un worktree git par tâche | acceptée |
| [0022](0022-boutons-de-taille-stable.md) | Les boutons gardent leur taille quand leur contenu change | acceptée |
| [0023](0023-toasts-pour-les-actions.md) | Le résultat d'une action s'affiche dans un toast | acceptée |
| [0024](0024-sql-dans-repositories.md) | Le SQL dans `repositories/`, écrit à la main, avec des lignes typées | acceptée |
| [0025](0025-acces-internet.md) | Accès local, par VPN ou depuis Internet, au choix de l'installation | acceptée |
