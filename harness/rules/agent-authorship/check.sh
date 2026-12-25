#!/usr/bin/env bash
# Vérifie que chaque commit qui touche du code a été écrit par un agent (ADR 0014).
# Usage : check.sh [<base> <head>] ; sans argument, HARNESS_BASE et HARNESS_HEAD (posés par harness/check.sh).
# Un commit passe s'il porte une ligne « Co-Authored-By: Claude », ou s'il ne touche que les chemins
# réservés aux humains. Les commits faits par GitHub (merge ou squash d'une PR déjà vérifiée) sont ignorés.
set -euo pipefail

base=${1:-${HARNESS_BASE:-}}
head=${2:-${HARNESS_HEAD:-HEAD}}
if [ -z "$base" ]; then
  echo "Pas de base de comparaison (HARNESS_BASE vide, origin/main introuvable) : rien à vérifier."
  exit 0
fi

# Chemins que les humains peuvent modifier.
human_paths='^(docs/decisions/|docs/product/)'
trailer='^Co-Authored-By: Claude'

failed=0
for commit in $(git rev-list --no-merges "$base..$head"); do
  if [ "$(git log -1 --format=%ce "$commit")" = "noreply@github.com" ]; then
    continue
  fi
  if git log -1 --format=%B "$commit" | grep -qiE "$trailer"; then
    continue
  fi
  code_files=$(git diff-tree --no-commit-id --name-only -r "$commit" | grep -vE "$human_paths" || true)
  if [ -n "$code_files" ]; then
    echo "::error::$(git log -1 --format='%h %s' "$commit") : modifie du code sans la ligne « Co-Authored-By: Claude »."
    echo "$code_files" | sed 's/^/    /'
    failed=1
  fi
done

if [ "$failed" -ne 0 ]; then
  cat <<'MSG'

Le code de ce dépôt est écrit par les agents (docs/decisions/0014-code-ecrit-par-les-agents.md).
Les humains peuvent modifier docs/decisions/ et docs/product/. Pour le reste, demander la modification à un
agent et corriger le harnais (docs, contrats, tests) plutôt que le code.
MSG
  exit 1
fi
echo "Tous les commits qui touchent du code viennent d'un agent."
