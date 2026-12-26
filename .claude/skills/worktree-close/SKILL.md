---
name: worktree-close
description: Ferme le worktree d'une tâche dont la PR est mergée, puis met à jour le dépôt principal et ses dépendances (uv sync, npm ci). À utiliser quand l'utilisateur dit que c'est mergé et demande de fermer, arrêter ou supprimer le worktree.
argument-hint: "[branche]"
---

# Fermer un worktree

Branche demandée : `$ARGUMENTS`. Si rien n'est indiqué, prendre celle du worktree de la session
(`git branch --show-current`). Si la session est dans le dépôt principal, regarder `git worktree list` : un seul
worktree de tâche, le prendre ; plusieurs, demander lequel.

1. Noter la branche et le chemin du dépôt principal (première ligne de `git worktree list`).
2. Arrêter les programmes lancés par cette session depuis le worktree (serveur de dev…), et eux seulement.
3. Si la session est dans ce worktree, en sortir avec `ExitWorktree` et `action: "keep"`. Ne pas utiliser `remove` :
   c'est le script qui supprime, après ses vérifications.
4. Depuis le dépôt principal : `harness/worktree-close.sh <branche>`.
5. Dire en une ou deux phrases ce qui a été supprimé et que `main` est à jour. Si `npm run dev` tournait dans le dépôt
   principal, rappeler qu'il faut le relancer.

## Si le script refuse

Rapporter son message et s'arrêter là. Ne jamais contourner un refus avec `git worktree remove --force`,
`git branch -D` ou `git stash` : il protège un travail qui n'existe peut-être nulle part ailleurs.

- **Branche non mergée** : regarder l'état de la PR (`gh pr view <branche>`) et le dire. Ne pas merger.
- **Modifications non commitées** : les lister et demander quoi en faire.
- **Échec de `uv sync` ou `npm ci`** : rien n'a été supprimé ; corriger la cause, puis relancer le script.
