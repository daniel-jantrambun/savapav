#!/usr/bin/env bash
# Refuse les boutons dont la taille change avec leur contenu (ADR 0022). Voir README.md.
set -euo pipefail
"$(dirname "$0")/../../biome-plugin.sh" stable-buttons
echo "Aucun bouton dont la taille dépend du contenu."
