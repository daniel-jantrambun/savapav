#!/usr/bin/env bash
# Lance sur le front le plugin Biome d'une seule règle : harness/biome-plugin.sh <règle>
# (Biome ne sait pas choisir un plugin parmi ceux de apps/web/biome.json, d'où cette configuration temporaire.)
set -euo pipefail
rule=$1
harness=$(cd "$(dirname "$0")" && pwd)
cd "$harness/../apps/web"
if [ ! -x node_modules/.bin/biome ]; then
  echo "Biome requis : (cd apps/web && npm ci)"
  exit 1
fi
config=$(mktemp -d)
trap 'rm -rf "${config:?}"' EXIT
cat > "$config/biome.json" <<JSON
{
  "root": true,
  "linter": { "rules": { "preset": "none" } },
  "plugins": ["$harness/rules/$rule/$rule.grit"]
}
JSON
if ! output=$(find src -name '*.ts' -print0 -o -name '*.tsx' -print0 | xargs -0 node_modules/.bin/biome lint \
  --config-path="$config" --diagnostic-level=error --max-diagnostics=none --colors=off 2>&1); then
  echo "$output"
  echo "Comment corriger : harness/rules/$rule/README.md."
  exit 1
fi
