# 0013 — Migrations de schéma avec yoyo

- **Statut** : acceptée
- **Date** : 2026-11

## Décision

Le schéma est géré par yoyo-migrations dans `apps/api/src/coach/migrations/`. Les migrations en attente sont appliquées
automatiquement à la première ouverture de la base par le processus (`db.connect()`).

- Nouvelle migration, depuis `apps/api/` : `../../.venv/bin/yoyo new --sql -m "description" src/coach/migrations`.
- Une migration déjà appliquée n'est jamais modifiée.

## Conséquences

- Les bases créées avant yoyo sont reconnues (`db.py`) et leur historique est enregistré sans rejouer les
  changements : ne pas casser cette logique.
