#!/usr/bin/env bash
# Refuse le travail fait dans le dépôt principal au lieu d'un worktree (ADR 0021). Voir README.md.
set -euo pipefail
cd "$(dirname "$0")/../../.."

if [ -n "${CI:-}" ]; then
  echo "En CI : sans objet, la règle porte sur le poste de travail."
  exit 0
fi
if [ "$(git rev-parse --absolute-git-dir)" != "$(git rev-parse --path-format=absolute --git-common-dir)" ]; then
  echo "Travail dans un worktree."
  exit 0
fi

failed=0
branch=$(git branch --show-current)
if [ "$branch" != "main" ]; then
  echo "Le dépôt principal est sur « ${branch:-un commit détaché} » au lieu de main."
  failed=1
fi
# docs/decisions/ et docs/product/ : réservés aux humains (ADR 0014), qui peuvent les modifier ici.
changes=$(git status --porcelain --untracked-files=all -- . ':!docs/decisions' ':!docs/product')
if [ -n "$changes" ]; then
  echo "Modifications dans le dépôt principal :"
  echo "$changes"
  failed=1
fi

if [ "$failed" -ne 0 ]; then
  cat <<'MSG'

Chaque tâche se fait dans un worktree : harness/worktree.sh <branche>, puis y refaire ou y copier ces modifications.
Ne rien effacer ici sans être certain d'en être l'auteur : sinon, demander à l'utilisateur.
MSG
  exit 1
fi
echo "Dépôt principal propre, sur main."
