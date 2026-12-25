# 0004 — Calcul pur séparé de la base

- **Statut** : acceptée
- **Date** : 2026-12-25

## Contexte

Le code respecte déjà une séparation : `service.py` lit la base et passe les données aux modules de calcul. La
formaliser permet aux agents de la respecter et à la CI de la vérifier.

## Décision

`load`, `planner`, `multisport`, `sports` et `performance` reçoivent leurs données en paramètres. Ils n'importent
ni `coach.db`, ni `coach.config`, ni `sqlite3`, `fastapi`, `httpx` ou `yoyo`. Les façades (`api`, `cli`) passent
par `service`, et un module n'importe jamais une couche supérieure (voir [ARCHITECTURE.md](../ARCHITECTURE.md)).

## Conséquences

- Contrats `lint-imports` dans `harness/rules/python-layers/importlinter.toml`, exécutés en CI.
- Les modules de calcul se testent sans base ni réseau.
