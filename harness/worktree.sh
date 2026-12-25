#!/usr/bin/env bash
# Crée un worktree prêt à l'emploi pour une tâche (ADR 0021), sur une nouvelle branche partie d'origin/main.
#
#   harness/worktree.sh feat/ma-tache   → .claude/worktrees/feat-ma-tache, dépendances installées
#
# Après le merge : git worktree remove .claude/worktrees/feat-ma-tache
set -euo pipefail

branch=${1:-}
if [ "$#" -ne 1 ] || ! git check-ref-format --branch "$branch" >/dev/null 2>&1; then
  echo "Usage : harness/worktree.sh <branche>, par exemple feat/ma-tache" >&2
  exit 2
fi

# Dépôt principal, même si le script est lancé depuis un autre worktree.
main=$(dirname "$(git -C "$(dirname "$0")" rev-parse --path-format=absolute --git-common-dir)")
path="$main/.claude/worktrees/${branch//\//-}"

git -C "$main" fetch --quiet origin main
git -C "$main" worktree add --no-track -b "$branch" "$path" origin/main

# Chaque worktree a ses propres dépendances : une branche peut en changer sans toucher aux autres.
uv sync --quiet --locked --project "$path/apps/api"
(cd "$path/apps/web" && npm ci --silent)

echo
echo "Worktree prêt : $path (branche $branch)"
