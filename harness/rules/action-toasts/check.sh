#!/usr/bin/env bash
# Refuse d'afficher le résultat d'une action ailleurs que dans un toast (ADR 0023). Voir README.md.
set -euo pipefail
"$(dirname "$0")/../../biome-plugin.sh" action-toasts
echo "Résultats d'action affichés dans des toasts."
