# Le SQL dans `repositories/`, avec des lignes typées

- **Statut** : terminé le 2026-12-26 (PR n°24 à 27, et celle qui déplace ce plan).
- **Décision** : [ADR 0024](../../decisions/0024-sql-dans-repositories.md)
- **Objectif** : tout le SQL du backend dans `coach/repositories/`, typé et vérifié, sans changer le comportement de
  l'API ni de la CLI (sauf la correction de l'étape 3).

## État des lieux (mesuré le 2026-12-26)

7 tables : `users`, `sessions`, `garmin_accounts`, `activities`, `best_efforts`, `plans`, `plan_texts`.

| Module | Appels SQL | `commit` / `rollback` |
|---|---|---|
| `auth.py` | 17 | 7 |
| `service.py` | 17 | 8 |
| `ingest/garmin.py` | 7 | 5 |
| `efforts.py` | 6 | 3 |
| `cli.py` | 3 | 0 |
| `ingest/fit_files.py` | 1 | 2 |
| **Total à déplacer** | **51** | |

`db.py` en a 10 : migrations et réglages de la connexion, qui y restent, et `upsert_activity`, à déplacer.

mypy 2.4.1, essayé sur le code actuel : 35 erreurs dans 18 fichiers. Beaucoup viennent de `dict | None` passé là où un
`dict` est attendu.

Deux défauts trouvés en lisant les requêtes :
- `service.activities(category=…)` filtre sur une colonne `category` qui n'existe pas. Aucun appelant ne s'en sert.
- `GET /activities/category` applique `limit` en SQL **avant** de filtrer par catégorie : avec la limite par défaut (50),
  on obtient les vélos parmi les 50 dernières activités, pas les 50 derniers vélos. Le front demande 5 000 lignes, donc
  cela ne se voit pas dans l'app.

## Cible

```
coach/
  service.py         règles métier ; ouvre et valide les transactions
  auth.py, efforts.py, ingest/    logique inchangée, SQL remplacé par des appels aux repositories
  repositories/
    users.py         comptes et sessions
    garmin.py        comptes Garmin
    activities.py    activités et meilleurs efforts
    plans.py         plans et textes
  rows.py            types des lignes (UserRow, ActivityRow, PlanRow…), sans aucun import du projet
  db.py              connexion, migrations, transaction exclusive
```

Couches : `repositories` se place entre `sports` et le socle ; `rows` est dans le socle. `rows.py` est hors de
`repositories/` pour que le calcul pur puisse typer ses entrées sans dépendre de l'accès à la base (ADR 0004).

### Conventions d'un repository

```python
def get(conn: Connection, user_id: int, plan_id: int) -> PlanRow | None:
    row = conn.execute("SELECT * FROM plans WHERE id = ? AND user_id = ?", (plan_id, user_id)).fetchone()
    return cast(PlanRow, dict(row)) if row else None
```

- Des fonctions, pas de classes : `conn` d'abord, puis `user_id`.
- Entrées et sorties proches de la base. Conversions admises : `0`/`1` en `bool`. Le JSON des plans, les catégories de
  sport et le chiffrement des jetons restent chez l'appelant.
- Pas de `commit`. L'appelant garde les points de validation actuels, notamment ceux des tâches longues : par lots pour
  l'import et le calcul des efforts, après chaque semaine pour la rédaction.
- `SELECT *` seulement si le type décrit toute la table.

## Étapes

Une PR par étape, dans cet ordre. À chaque étape : tests écrits avant le déplacement sur le code actuel quand une
fonction n'est pas couverte, puis déplacement sans changer le SQL.

### 1. mypy

- Ajouter mypy au groupe `dev` (version d'au moins 10 jours) et une règle `harness/rules/python-types`.
- Corriger les 35 erreurs, sans baseline ; `ignore_missing_imports` seulement pour les paquets sans types (`fitdecode`).
- `check_untyped_defs` partout ; `disallow_untyped_defs` pour `repositories/` et `rows.py` dès leur création.
- **Fini quand** : la règle passe en local et en CI, et échoue sur une erreur de type introduite exprès.

### 2. Le cadre, et `plans` comme exemple

- Créer `rows.py`, `repositories/plans.py` (`plans`, `plan_texts`) ; `service.py` les utilise.
- `plan_texts` n'a pas de `user_id` : ses fonctions le reçoivent quand même et filtrent par le plan.
- Règle `harness/rules/python-sql` (script Python sur l'arbre syntaxique), avec tests :
  - pas de `execute`, `executemany`, `executescript` hors de `repositories/`, `db.py` et `migrations/` ;
  - pas de `commit` ni de `rollback` dans `repositories/` ;
  - `user_id` en paramètre de chaque fonction des repositories, sauf `users.py` et une liste d'exceptions justifiées ;
  - une baseline par module (tableau ci-dessus), qui ne peut que rétrécir.
- `python-layers` : ajouter la couche, et interdire `coach.repositories` au calcul pur et à `llm.py`.
- Test qui compare chaque type de `rows.py` qui décrit une table au schéma obtenu après migrations.
- Mettre à jour `docs/ARCHITECTURE.md`, `harness/README.md` et les règles d'or 3 et 4 d'`AGENTS.md`.
- **Fini quand** : aucun SQL sur les plans dans `service.py`, et la règle échoue sur chacun des trois cas interdits.

### 3. Activités et meilleurs efforts

- `repositories/activities.py` : SQL de `service.py`, `efforts.py`, `fit_files.py`, et `db.upsert_activity`.
- `GET /activities/category` sans `category` renvoyait toujours une liste vide : le paramètre devient obligatoire (422).
- Supprimer le paramètre `category` inutilisable de `service.activities()`.
- Corriger `limit` dans `GET /activities/category` : l'appliquer après le filtre par catégorie. Avec le point
  précédent, seuls changements de comportement du plan, chacun avec un test qui échoue avant.
- **Fini quand** : plus aucun SQL dans `service.py` (hors clé d'API et profil, étape 4), `efforts.py` et `fit_files.py`.

### 4. Comptes et sessions

- `repositories/users.py` : SQL d'`auth.py`, profil et clé d'API de `service.py`.
- `create_first_admin` garde son verrou `BEGIN IMMEDIATE`, fourni par `db.py` : deux créations simultanées ne doivent
  toujours donner qu'un seul administrateur. Écrire ce test d'abord s'il manque.
- `create_user` perd son paramètre `commit`, devenu inutile.
- **Fini quand** : plus aucun SQL dans `auth.py` ni `service.py`.

### 5. Garmin et CLI

- `repositories/garmin.py` : SQL d'`ingest/garmin.py`. La liste des comptes à synchroniser (`sync-garmin --all`) est une
  exception déclarée à `user_id`.
- `cli.py` passe par `service.py` ou `auth.py` pour ses 3 requêtes.
- Supprimer la baseline de `python-sql`, devenue vide.
- **Fini quand** : la règle passe sans baseline, et ce plan est déplacé dans `done/` (corriger le lien de l'ADR 0024).

## Vérification à chaque étape

- `pytest`, `ruff` et `harness/check.sh` passent ; les tests existants de l'API ne sont pas modifiés, sauf leurs imports.
- Isolation : un test par sujet vérifie qu'un utilisateur ne lit ni ne modifie les données d'un autre.
- Aucun changement de schéma, donc aucune migration, et chaque PR peut être annulée seule.

## Risques

- **Un `commit` oublié** en le remontant chez l'appelant : l'écriture serait perdue sans erreur. Les tests relisent donc
  la base avec une **autre connexion** après chaque écriture.
- **Une ligne typée à tort** : `cast` n'est pas vérifié. D'où le test de `rows.py` contre le schéma, et un test qui
  exécute chaque requête à colonnes choisies et compare ses clés au type.

## Décisions prises en cours de route

- 2026-12-26 : `coach list-users` lit la même liste que la page d'administration (`auth.list_users`).
- 2026-12-26 : la liste des comptes à synchroniser passe par `ingest/garmin.connected_users`, car la CLI n'importe pas de
  repository.
- 2026-12-26 : le verrou du premier admin est `db.exclusive_transaction(conn)`, qui valide ou annule en sortant. Le test
  des deux créations simultanées manquait : il est écrit, et échoue si l'on retire `BEGIN IMMEDIATE`.
- 2026-12-26 : la mise à jour du profil est une requête fixe (`COALESCE`), sans nom de colonne assemblé à l'exécution.
- 2026-12-26 : l'utilisateur connecté est un `UserRow` partout (API, `service.py`, CLI), et non plus un `dict`.
- 2026-12-26 : `category` est obligatoire dans `GET /activities/category` ; le front l'envoyait déjà toujours.
- 2026-12-26 : `service.activities()` perd aussi son paramètre `limit` : appliqué en SQL avant le calcul de la
  catégorie, il était la cause du défaut, et plus personne ne s'en sert.
- 2026-12-26 : `upsert` reçoit `user_id` à part, comme les autres fonctions, et non plus dans le dictionnaire.
- 2026-12-26 : `plan_texts` est lu et écrit à travers `plans`, pour filtrer par utilisateur. Si le plan est supprimé
  pendant la rédaction, elle s'arrête avec une `KeyError` (avant : une erreur de clé étrangère).
- 2026-12-26 : `python-layers` interdit aussi à `api/` et `cli.py` d'importer un repository.
- 2026-12-26 : mypy plutôt que pyright, car il s'installe avec uv sans dépendre de Node.
- 2026-12-26 : mypy a sa propre étape, car ses 35 erreurs touchent 18 fichiers.
- 2026-12-26 : la configuration de mypy est dans `harness/rules/python-types/`, comme celle d'import-linter.
- 2026-12-26 : `rows.py` est dans le socle plutôt que dans `repositories/`, à cause de l'ADR 0004.
