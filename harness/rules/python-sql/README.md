# python-sql

**Vérifie** (script sur l'arbre syntaxique de `apps/api/src/coach`) :

1. Pas de `execute`, `executemany` ni `executescript` hors de `repositories/`, `db.py` et `migrations/`.
2. Pas de `commit`, de `rollback` ni de `with conn:` dans `repositories/`.
3. Chaque fonction d'un repository reçoit `user_id` et s'en sert, sauf dans `users.py` (comptes et sessions).

**Pourquoi** : retrouver toutes les requêtes au même endroit, typées, et ne jamais oublier le filtre par utilisateur
([ADR 0024](../../../docs/decisions/0024-sql-dans-repositories.md)).

**Comment corriger** :

- Requête mal placée : l'écrire dans le module de `repositories/` qui correspond au sujet, sur le modèle de `plans.py`,
  avec un type de ligne dans `coach/rows.py`. L'appelant fait le `commit`.
- `user_id` manquant : l'ajouter à la clause `WHERE`. Une table sans `user_id` se filtre par une jointure (voir
  `plans.texts`). Pour une fonction qui concerne vraiment tous les comptes : `exceptions.toml`, avec la raison.

**Baseline** : `baseline.toml` compte les appels restant à déplacer, par module. Elle ne peut que rétrécir :
`harness/rules/python-sql/check.sh --tighten` après un déplacement. Elle disparaîtra à la fin du
[plan](../../../docs/plans/active/2026-12-26-repositories.md).

**Limite** : la règle voit que `user_id` est utilisé, pas que le SQL filtre bien. Les tests d'isolation le vérifient.

**Lancement** : `harness/check.sh python-sql`. Tests : `python -m unittest` dans ce dossier (Python 3.12 ou plus).
