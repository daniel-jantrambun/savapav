#!/usr/bin/env bash
# Refuse les fonctions trop longues ou trop complexes (ADR 0019). Voir README.md.
#   check.sh             vérifie
#   check.sh --tighten   retire de la baseline ce qui est corrigé et abaisse ce qui a diminué
set -euo pipefail
root=$(cd "$(dirname "$0")/../../.." && pwd)
export PATH="$root/apps/api/.venv/bin:$PATH"
if ! command -v ruff >/dev/null || ! python3 -c 'import sys; sys.exit(sys.version_info < (3, 11))' 2>/dev/null; then
  echo "ruff et Python 3.11 ou plus requis : uv sync --project apps/api"
  exit 1
fi
if [ ! -x "$root/apps/web/node_modules/.bin/biome" ]; then
  echo "Biome requis : (cd apps/web && npm ci)"
  exit 1
fi
exec python3 "$(dirname "$0")/check.py" "$@"
