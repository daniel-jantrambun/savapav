#!/usr/bin/env bash
# Types du backend vérifiés par mypy. Voir README.md. Un chemin en argument remplace le backend (tests).
set -euo pipefail
cd "$(dirname "$0")/../../.."
mypy --config-file harness/rules/python-types/mypy.toml "${@:-apps/api/src/coach}"
