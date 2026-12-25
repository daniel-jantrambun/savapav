# Dette technique

Problèmes connus, à traiter dans une PR dédiée. Retirer la ligne quand c'est corrigé.

- `web/` a deux fichiers de verrouillage (`package-lock.json` et `pnpm-lock.yaml`) ; la CI utilise npm.
- `web/tsconfig.tsbuildinfo` (artefact de build) est versionné.
- La CI et le Dockerfile utilisent Python 3.12, le README installe en 3.14 : aligner.
