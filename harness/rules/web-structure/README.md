# web-structure

**Vérifie** le découpage de `apps/web/src/` et le sens des imports :

| Dossier | Contenu | Peut importer |
|---|---|---|
| `app/` | Démarrage, routes, styles globaux | `shared/`, la vitrine des domaines |
| `domains/<domaine>/` | Pages, composants, appels API et formats d'un domaine | `shared/`, la vitrine des autres domaines |
| `shared/` | Code sans notion de domaine | `shared/` seulement |

- La vitrine d'un domaine est son `index.ts`, obligatoire : elle n'exporte que ce que les autres utilisent.
- Aucun fichier ailleurs dans `src/`, aucun import circulaire, aucun import introuvable. Les `import type` comptent.

**Pourquoi** : modifier un domaine sans lire les autres
([ADR 0020](../../../docs/decisions/0020-front-par-domaines.md)).

**Comment corriger** : le message de chaque règle le dit. En cas de cycle entre deux domaines, déplacer le code dans
celui qui s'en sert, ou dans `shared/` s'il n'appartient à aucun.

**« dependency-cruiser n'a pas analysé N fichier(s) »** : le parseur manque ou ne lit pas ce TypeScript.
Relancer `npm ci` dans `apps/web`. Le parseur est swc, car dependency-cruiser ne gère pas TypeScript 7.0 et, sans
parseur, ignore les fichiers sans le signaler.

**Lancement** : `harness/check.sh web-structure`. Demande `npm ci` dans `apps/web`.
Tests : `python -m unittest` dans ce dossier.
