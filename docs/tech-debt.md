# Dette technique

Problèmes connus, à traiter dans une PR dédiée. Retirer la ligne quand c'est corrigé.

- `apps/web/` a deux fichiers de verrouillage (`package-lock.json` et `pnpm-lock.yaml`) ; la CI utilise npm.
- `apps/web/tsconfig.tsbuildinfo` (artefact de build) est versionné.
- La CI et le Dockerfile utilisent Python 3.12, le README installe en 3.14 : aligner.
- Dépendances Python sans verrouillage : chaque build de l'image installe les dernières versions (OpenTelemetry
  1.46 a cassé le démarrage en production, déc. 2026). Ajouter un fichier de verrouillage (ex. `uv lock` ou
  `pip-compile`) utilisé par le Dockerfile et la CI, mis à jour par une PR dédiée.
