#!/usr/bin/env bash
# Refuse les dépendances publiées depuis moins de 10 jours (ADR 0018). Voir README.md.
set -euo pipefail
if ! python3 -c 'import sys; sys.exit(sys.version_info < (3, 11))' 2>/dev/null; then
  echo "Python 3.11 ou plus requis : uv sync --project apps/api"
  exit 1
fi
exec python3 "$(dirname "$0")/check.py"
