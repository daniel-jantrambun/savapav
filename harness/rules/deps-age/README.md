# deps-age

**Vérifie** : aucune version ajoutée à `apps/web/package-lock.json` ou `apps/api/uv.lock`, par rapport à la base,
n'a été publiée depuis moins de 10 jours. La date vient de npm et de PyPI, pas du fichier de verrouillage.
Échouent aussi : une source hors npm/PyPI (git, URL), une version introuvable, un registre injoignable après 3 essais.

**Pourquoi** : une version piégée ou cassée est en général repérée dans les premiers jours
([ADR 0018](../../../docs/decisions/0018-age-minimal-dependances.md)).

**Comment corriger** : revenir à une version plus ancienne, ou attendre la date indiquée. `npm install`
(`apps/web/.npmrc`, npm 11 ou plus) et `uv lock` (`[tool.uv] exclude-newer`) appliquent déjà la limite : un échec
veut souvent dire qu'elle a été contournée, ou que npm est trop ancien.

**Exception** : seulement un correctif de sécurité urgent.

1. Ajouter la version exacte dans `exceptions.toml`, avec la raison et une date d'expiration.
2. Lever la limite à l'installation, pour ce paquet seulement :
   - npm : `npm install <paquet>@<version> --min-release-age-exclude=<paquet>` ;
   - uv : sous `[tool.uv]` de `apps/api/pyproject.toml`, `exclude-newer-package = { <paquet> = "<lendemain>" }`, puis
     `uv lock --project apps/api -P <paquet>==<version>`. Pas l'option en ligne de commande : `uv sync --locked`
     refuserait ensuite le verrouillage en CI.
3. Retirer l'entrée (et `exclude-newer-package`) une fois les 10 jours passés (le script signale les exceptions expirées quand il lit la liste).

**Lancement** : `harness/check.sh deps-age` (compare les fichiers du disque à `origin/main` ; sans changement de
verrouillage, aucun appel réseau). Tests : `python -m unittest` dans ce dossier.
