#!/usr/bin/env bash
# Hook « Stop » de Claude Code (.claude/settings.json) : lance harness/check.sh à la fin de chaque tâche.
#
# - Règles OK : rien (sortie 0).
# - Règles en échec : sortie 2, le détail part sur stderr et Claude Code le renvoie à Claude, qui continue
#   pour corriger au lieu de s'arrêter.
# - Déjà relancé par ce hook (stop_hook_active) et toujours en échec : on prévient sans bloquer de nouveau,
#   pour ne pas boucler sur une règle qu'on ne peut pas corriger tout de suite (registre injoignable…).
set -uo pipefail

input=$(cat)
already_blocked=$(printf '%s' "$input" | jq -r '.stop_hook_active // false' 2>/dev/null || echo false)

# Le dossier où Claude travaille (son worktree), et non CLAUDE_PROJECT_DIR, qui peut rester le dépôt principal.
root=${CLAUDE_PROJECT_DIR:-$(cd "$(dirname "$0")/.." && pwd)}
cwd=$(printf '%s' "$input" | jq -r '.cwd // empty' 2>/dev/null || true)
worktree=$(git -C "${cwd:-$root}" rev-parse --show-toplevel 2>/dev/null || true)
if [ -x "$worktree/harness/check.sh" ]; then
  root=$worktree
fi
output=$("$root/harness/check.sh" 2>&1)
status=$?

if [ "$status" -eq 0 ]; then
  exit 0
fi

if [ "$already_blocked" = "true" ]; then
  jq -n --arg msg "Règles du dépôt toujours en échec après une relance (harness/check.sh) : à corriger avant le commit." \
    '{systemMessage: $msg}'
  exit 0
fi

{
  echo "Les règles du dépôt ne passent pas (harness/check.sh). Corrige avant de terminer :"
  echo
  printf '%s\n' "$output" | tail -n 60
} >&2
exit 2
