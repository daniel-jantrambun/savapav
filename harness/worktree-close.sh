#!/usr/bin/env bash
# Ferme le worktree d'une branche mergée (ADR 0021) et remet le dépôt principal à jour, dépendances comprises.
#
#   harness/worktree-close.sh feat/ma-tache   → à lancer hors du worktree, une fois la PR mergée
#
# S'arrête sans rien supprimer si la branche n'est pas mergée, si le worktree contient des modifications, ou si la mise
# à jour échoue : corriger, puis relancer.
set -euo pipefail

fail() {
  echo "$1" >&2
  exit 1
}

# Dans une fonction : bash lit tout le script avant de l'exécuter, car le « git merge » peut le modifier.
close() {
  local branch=${1:-} main path
  if [ "$#" -ne 1 ] || [ "$branch" = main ] || ! git check-ref-format --branch "$branch" >/dev/null 2>&1; then
    echo "Usage : harness/worktree-close.sh <branche>, par exemple feat/ma-tache" >&2
    exit 2
  fi

  main=$(dirname "$(git -C "$(dirname "$0")" rev-parse --path-format=absolute --git-common-dir)")
  path="$main/.claude/worktrees/${branch//\//-}"
  [ -d "$path" ] || fail "Pas de worktree : $path"
  [ "$(git -C "$path" branch --show-current)" = "$branch" ] || fail "$path n'est pas sur la branche $branch."
  case "$(pwd -P)/" in "$(cd "$path" && pwd -P)"/*) fail "Sortir d'abord du worktree : cd $main" ;; esac
  [ "$(git -C "$main" branch --show-current)" = main ] || fail "Le dépôt principal n'est pas sur main."
  [ -z "$(git -C "$path" status --porcelain)" ] || fail "Modifications non commitées dans $path."

  git -C "$main" fetch --quiet origin main
  git -C "$main" merge-base --is-ancestor "$branch" origin/main || fail "$branch n'est pas mergée dans origin/main."

  # La mise à jour passe avant la suppression : si elle échoue, le script peut être relancé.
  git -C "$main" merge --quiet --ff-only origin/main
  uv sync --quiet --locked --project "$main/apps/api"
  (cd "$main/apps/web" && npm ci --silent)

  git -C "$main" worktree remove "$path"
  git -C "$main" branch --quiet -D "$branch" # sans risque : tous ses commits sont dans origin/main
  echo "Worktree et branche $branch supprimés, main à jour avec ses dépendances."
}

close "$@"
exit
