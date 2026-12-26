# function-size

**Vérifie**, pour chaque fonction, deux limites cumulées :

| | Lignes (de la signature à la fin, tout compris) | Complexité |
|---|---|---|
| Python (`apps/api/src`, `apps/api/tests`, `harness`) | 50 | 10 (ruff `C901`) |
| TypeScript (`apps/web/src`, sauf `*.test.ts(x)`) | 50 | 15 (Biome, complexité cognitive) |

Une fonction imbriquée compte pour elle-même et dans celle qui la contient.

**Pourquoi** : une fonction courte se lit, se teste et se modifie sans tout relire
([ADR 0019](../../../docs/decisions/0019-taille-des-fonctions.md)).

**Comment corriger** : découper la fonction. Python : sous-fonctions, une route par fonction dans `api/<domaine>.py`.
React : sous-composants, hooks pour l'état et les appels. Ne pas compacter le code pour gagner des lignes, ni utiliser
`noqa` (ignoré) ou `biome-ignore` (refusé).

**Baseline** : vide depuis le 26 décembre 2026, donc les limites valent pour toutes les fonctions. `baseline.toml` listait
les fonctions déjà hors limites à l'arrivée de la règle, avec leur maximum
toléré. Elle ne peut que rétrécir : tout ajout ou toute hausse par rapport à la base est refusé.

- Fonction corrigée, réduite, supprimée ou déplacée dans un autre fichier :
  `harness/rules/function-size/check.sh --tighten` met la liste à jour.
- Fonction de la baseline renommée : elle compte comme nouvelle, donc la découper à cette occasion.

**Lancement** : `harness/check.sh function-size`. Demande `uv sync --project apps/api` et `npm ci` dans `apps/web`.
Tests : `python -m unittest` dans ce dossier.
