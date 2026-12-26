# worktree

**Vérifie**, sur le poste de travail, que le dépôt principal reste sur `main` et sans modification : chaque tâche se fait
dans un worktree git. Exceptions : les fichiers ignorés par git, et `docs/decisions/` et `docs/product/`, que les humains
modifient où ils veulent. Sans objet en CI.

**Pourquoi** : plusieurs tâches en parallèle sans se gêner
([ADR 0021](../../../docs/decisions/0021-un-worktree-par-tache.md)).

**Travailler dans un worktree** :

```bash
harness/worktree.sh feat/ma-tache                       # crée .claude/worktrees/feat-ma-tache, dépendances installées
git worktree list                                       # worktrees existants
harness/worktree-close.sh feat/ma-tache                 # après le merge, depuis le dépôt principal
```

- Claude Code : entrer ensuite dans le worktree avec `EnterWorktree` (`path`), pour que le hook de fin de tâche vérifie
  le bon dossier. Autres agents : s'y placer avec `cd`.
- `data/` et `.env` ne sont pas copiés : l'application lancée depuis un worktree démarre sur une base vide.
- `worktree-close.sh` supprime le worktree et sa branche, met `main` à jour et y réinstalle les dépendances
  (`uv sync --locked`, `npm ci`). Il refuse si la branche n'est pas mergée ou si le worktree contient des modifications.
  Claude Code : la skill [`/worktree-close`](../../../.claude/skills/worktree-close/SKILL.md) sort la session du worktree,
  puis lance le script.
- La fermeture efface aussi les fichiers ignorés, dont le `data/` du worktree.
- `npm ci` recrée `node_modules` : relancer ensuite le `npm run dev` du dépôt principal s'il tournait.

**Comment corriger** : créer un worktree et y refaire, ou y copier, les modifications. Ne rien effacer dans le dépôt
principal sans être certain d'en être l'auteur.

**Deux moments** : le hook [claude-edit-hook.sh](../../claude-edit-hook.sh) refuse à Claude Code toute écriture dans le
dépôt principal ; cette règle rattrape le reste (modifications par une commande, autres agents).

**Lancement** : `harness/check.sh worktree`. Tests : `python -m unittest` dans ce dossier.
