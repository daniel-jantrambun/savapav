#!/usr/bin/env bash
# Hook « PreToolUse » de Claude Code (.claude/settings.json) : refuse d'écrire dans le dépôt principal (ADR 0021).
# Laisse passer les worktrees, les fichiers ignorés par git (.env, data/…) et tout ce qui est hors du dépôt.
# Sortie 2 : l'écriture est refusée, et le message sur stderr est renvoyé à Claude.
set -uo pipefail

file=$(jq -r '.tool_input.file_path // .tool_input.notebook_path // empty')
[ -n "$file" ] || exit 0

# Le dossier peut ne pas exister encore : remonter au premier qui existe.
dir=$(dirname "$file")
while [ ! -d "$dir" ]; do dir=$(dirname "$dir"); done

common_dir() { git -C "$1" rev-parse --path-format=absolute --git-common-dir 2>/dev/null; }
common=$(common_dir "$dir") || exit 0
[ "$common" = "$(common_dir "$(dirname "$0")")" ] || exit 0
[ "$(git -C "$dir" rev-parse --absolute-git-dir)" = "$common" ] || exit 0
git -C "$dir" check-ignore --quiet "$file" && exit 0

cat >&2 <<'MSG'
Écriture refusée : ce fichier est dans le dépôt principal. Chaque tâche se fait dans un worktree (ADR 0021).
1. harness/worktree.sh <branche>      (ou reprendre un worktree existant : git worktree list)
2. EnterWorktree avec path = le chemin affiché
3. Refaire la modification dans ce worktree.
MSG
exit 2
