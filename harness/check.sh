#!/usr/bin/env bash
# Lance les règles du dépôt (harness/rules/*/check.sh) et résume. Voir harness/README.md.
#
#   harness/check.sh                    toutes les règles
#   harness/check.sh python-layers      seulement celles nommées
#   HARNESS_SKIP="a b" harness/check.sh toutes sauf celles-là
#
# Les règles qui comparent deux états du dépôt (agent-authorship) lisent HARNESS_BASE et HARNESS_HEAD ;
# par défaut, la branche courante comparée à origin/main.
# Toutes les règles sont lancées, même après un échec, pour tout voir d'un coup.
set -uo pipefail

root=$(cd "$(dirname "$0")/.." && pwd)
cd "$root"

# Outils Python du dépôt (lint-imports…) : ceux de apps/api/.venv (uv sync --project apps/api).
if [ -d "$root/apps/api/.venv/bin" ]; then
  export PATH="$root/apps/api/.venv/bin:$PATH"
fi

export HARNESS_HEAD=${HARNESS_HEAD:-HEAD}
if [ -z "${HARNESS_BASE:-}" ]; then
  HARNESS_BASE=$(git merge-base origin/main "$HARNESS_HEAD" 2>/dev/null || echo "")
fi
export HARNESS_BASE

if [ "$#" -gt 0 ]; then
  rules=("$@")
else
  rules=()
  for dir in harness/rules/*/; do
    rules+=("$(basename "$dir")")
  done
fi

failed=()
for rule in "${rules[@]}"; do
  if [[ " ${HARNESS_SKIP:-} " == *" $rule "* ]]; then
    echo "── $rule : ignorée (HARNESS_SKIP)"
    continue
  fi
  script="harness/rules/$rule/check.sh"
  if [ ! -x "$script" ]; then
    echo "── $rule : règle inconnue ($script absent ou non exécutable)"
    failed+=("$rule")
    continue
  fi
  echo "── $rule"
  if ! "$script"; then
    failed+=("$rule")
  fi
done

echo
if [ "${#failed[@]}" -gt 0 ]; then
  echo "Règles en échec : ${failed[*]}. Chaque règle explique comment corriger (harness/rules/<règle>/README.md)."
  exit 1
fi
echo "Toutes les règles passent."
