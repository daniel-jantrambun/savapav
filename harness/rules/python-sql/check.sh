#!/usr/bin/env bash
# Range le SQL du backend dans coach/repositories/ (ADR 0024). Voir README.md.
#   check.sh             vérifie
#   check.sh --tighten   abaisse la baseline après avoir déplacé du SQL
set -euo pipefail
root=$(cd "$(dirname "$0")/../../.." && pwd)
export PATH="$root/apps/api/.venv/bin:$PATH"
if ! python3 -c 'import sys; sys.exit(sys.version_info < (3, 12))' 2>/dev/null; then
  echo "Python 3.12 ou plus requis : uv sync --project apps/api"
  exit 1
fi
exec python3 "$(dirname "$0")/check.py" "$@"
