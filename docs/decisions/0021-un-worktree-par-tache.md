# 0021 — Un worktree git par tâche

- **Statut** : acceptée
- **Date** : 2026-12-26

## Contexte

Les agents travaillaient dans le dépôt principal, en changeant de branche à chaque tâche. Deux tâches ne pouvaient pas
avancer en même temps, et un changement de branche touchait les fichiers ouverts dans l'éditeur.

## Décision

- Chaque tâche se fait dans son worktree, `.claude/worktrees/<branche>`, créé par `harness/worktree.sh <branche>` à
  partir d'`origin/main`.
- Le dépôt principal reste sur `main`, sans modification. Les humains peuvent y modifier `docs/decisions/` et
  `docs/product/` (ADR 0014).
- Chaque worktree a ses dépendances (`.venv`, `node_modules`) et ses données (`data/`), sans copie de `.env`.
- Le worktree est supprimé après le merge par `harness/worktree-close.sh <branche>`, qui met aussi à jour le dépôt
  principal et ses dépendances.

## Conséquences

- Vérifié par `harness/rules/worktree` à la fin de chaque tâche, et par un hook qui refuse à Claude Code d'écrire dans
  le dépôt principal. Rien à vérifier en CI, où le dépôt est toujours un simple clone.
- Créer un worktree installe toutes les dépendances : quelques secondes grâce aux caches, mais de la place sur le disque.
- Les autres agents (Codex, Cursor) n'ont pas le hook : seule la règle les arrête, quand ils lancent `harness/check.sh`.
