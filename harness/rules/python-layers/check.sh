#!/usr/bin/env bash
# Contrats d'architecture du backend : couches, calcul pur, LLM isolé. Voir README.md.
set -euo pipefail
cd "$(dirname "$0")/../../.."
lint-imports harness/rules/python-layers/importlinter.toml
