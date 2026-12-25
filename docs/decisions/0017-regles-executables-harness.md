# 0017 — Les règles du dépôt sont exécutables, dans `harness/`

- **Statut** : acceptée
- **Date** : 2026-12-25

## Contexte

Les règles vérifiées automatiquement étaient dispersées : contrats import-linter dans `apps/api/pyproject.toml`,
script d'auteur dans `.github/scripts/`. D'autres arrivent (âge des dépendances, taille des fonctions, structure
du front). Les agents doivent savoir où elles sont, et comment corriger quand l'une échoue.

## Décision

- `harness/` réunit les règles exécutables : une par dossier `rules/<règle>/` (`check.sh`, config, `README.md`).
- `harness/check.sh` les lance toutes, ou celles nommées ; il continue après un échec pour tout montrer.
- `docs/` garde le pourquoi (ADR) ; `harness/README.md` est l'index des règles.
- En CI, le job `harness` lance tout sauf `agent-authorship`, qui garde son workflow (nom du check requis).
- Dans Claude Code, un hook `Stop` versionné (`.claude/settings.json`) lance `check.sh` à la fin de chaque tâche
  et renvoie les échecs à l'agent, qui corrige avant de rendre la main.
- Une règle que le code actuel ne respecte pas démarre avec une baseline qui ne peut que rétrécir.

## Conséquences

- Ajouter une règle : un dossier, une ligne dans l'index, un ADR. Le message d'échec dit comment corriger.
- Plan de mise en place : `docs/plans/active/2026-12-25-dossier-harness.md`.
