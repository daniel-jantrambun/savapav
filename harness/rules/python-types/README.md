# python-types

**Vérifie** (mypy, configuration dans `mypy.toml`) les types de `apps/api/src/coach`, y compris le corps des fonctions
sans annotation. Pas de baseline : aucune erreur n'est admise.

**Pourquoi** : une faute dans un nom de champ, ou un `None` oublié, ne se voyait qu'à l'exécution
([ADR 0024](../../../docs/decisions/0024-sql-dans-repositories.md)).

**Comment corriger** : le code entre crochets donne la nature de l'erreur.

- `[index]`, `[union-attr]`, `[arg-type]` avec `None` : traiter le cas `None` (erreur 404, message de la CLI), pas
  d'`assert` pour le faire taire.
- `[arg-type]`, `[assignment]` : corriger le type annoncé s'il est faux, sinon le code. Un `dict` à clés connues se
  décrit avec un `TypedDict`.
- `[import-untyped]` : bibliothèque sans types, à ajouter à la liste de `mypy.toml`.
- `cast` ou `# type: ignore[code]` : seulement si une bibliothèque annonce un type faux, avec un commentaire qui le dit.

**Limite** : un `dict` sans type précis accepte n'importe quelle clé. Les lignes de la base seront typées par les étapes
suivantes du [plan](../../../docs/plans/active/2026-12-26-repositories.md).

**Lancement** : `harness/check.sh python-types`. Demande le paquet installé (`uv sync --project apps/api`).
Tests : `../../../apps/api/.venv/bin/python -m unittest` dans ce dossier.
