# 0006 — Une seule base SQLite, pas de PostgreSQL

- **Statut** : acceptée
- **Date** : 2026-10

## Contexte

Quelques utilisateurs (famille), quelques milliers de lignes, très peu d'écritures concurrentes.

## Décision

Un fichier SQLite (sur le volume NVMe si possible), en WAL avec `busy_timeout`. Deux conteneurs (app + LLM) au
lieu de trois.

## Conséquences

- PostgreSQL ne deviendrait utile que pour une app publique, exclue par [0001](0001-hebergement-nas-prive.md).
