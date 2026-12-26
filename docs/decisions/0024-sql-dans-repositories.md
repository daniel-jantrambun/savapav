# 0024 — Le SQL dans `repositories/`, écrit à la main, avec des lignes typées

- **Statut** : acceptée
- **Date** : 2026-12-26

## Contexte

Une cinquantaine d'appels SQL sont répartis dans 6 modules, en plus de `db.py`, y compris `cli.py`, qui devrait passer
par `service.py`. Chaque fonction fait son `commit`, et les lignes sont des `dict` sans type : une faute dans un nom de
colonne ne se voit qu'à l'exécution. Le filtre `category` de `service.activities()` vise ainsi une colonne qui n'existe
pas.

Le besoin de départ : un équivalent de Kysely (TypeScript), qui modélise la base et vérifie les requêtes.

## Décision

- Tout le SQL est dans `apps/api/src/coach/repositories/`, un module par sujet (`users`, `garmin`, `activities`,
  `plans`), lectures et écritures ensemble. Seules exceptions : `db.py` (connexion, migrations, transactions) et
  `migrations/`.
- Le SQL reste écrit à la main, avec `sqlite3`. Pas de nouvelle dépendance dans l'image.
- Un repository renvoie des lignes typées (`TypedDict` de `coach/rows.py`), ne contient aucune règle métier et ne fait
  jamais de `commit` : c'est l'appelant qui délimite la transaction.
- Toute fonction qui touche aux données d'un utilisateur reçoit `user_id` et filtre avec.
- mypy vérifie les types du backend.

## Options écartées

- **SQLAlchemy Core**, le plus proche de Kysely : le schéma serait décrit deux fois (migrations yoyo et Python), les
  colonnes d'une table n'y sont guère typées, et presque toutes nos requêtes sont fixes. À reconsidérer si les filtres
  dynamiques se multiplient : seul `repositories/` changerait.
- **ORM** (SQLAlchemy, SQLModel) : trop lourd pour 7 tables, et les requêtes réellement exécutées se voient moins.
- **Deux dossiers `queries/` et `repositories/`** (lectures et écritures) : chaque table serait répartie sur deux
  fichiers, sans gain à cette taille.

## Conséquences

- Vérifié par le harnais : une règle interdit le SQL hors de `repositories/` et le `commit` dedans, `python-layers`
  place la couche, une règle lance mypy.
- Moins sûr que Kysely : mypy vérifie l'usage des lignes, pas le SQL lui-même. Des tests comparent donc `rows.py` au
  schéma réel, et chaque fonction d'un repository est exécutée par au moins un test.
- Une nouvelle colonne se déclare à deux endroits : la migration et `rows.py`. Le test échoue en cas d'oubli.
- Mise en place progressive : [plan](../plans/active/2026-12-26-repositories.md).
