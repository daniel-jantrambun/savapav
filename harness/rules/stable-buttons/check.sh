#!/usr/bin/env bash
# Refuse les boutons dont la taille change avec leur contenu (ADR 0022). Voir README.md.
set -euo pipefail
cd "$(dirname "$0")/../../../apps/web"
if [ ! -x node_modules/.bin/biome ]; then
  echo "Biome requis : (cd apps/web && npm ci)"
  exit 1
fi
if ! output=$(node_modules/.bin/biome lint --only=plugin --max-diagnostics=none --colors=off src 2>&1); then
  echo "$output"
  echo "Comment corriger : harness/rules/stable-buttons/README.md."
  exit 1
fi
echo "Aucun bouton dont la taille dépend du contenu."
