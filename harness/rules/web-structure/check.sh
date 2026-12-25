#!/usr/bin/env bash
# Vérifie le découpage du front et le sens des imports (ADR 0020). Voir README.md.
set -euo pipefail
root=$(cd "$(dirname "$0")/../../.." && pwd)
if [ ! -x "$root/apps/web/node_modules/.bin/depcruise" ]; then
  echo "dependency-cruiser requis : (cd apps/web && npm ci)"
  exit 1
fi
exec python3 "$(dirname "$0")/check.py"
