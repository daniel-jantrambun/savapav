# Dette technique

Problèmes connus, à traiter dans une PR dédiée. Retirer la ligne quand c'est corrigé.

- `apps/web/tsconfig.tsbuildinfo` (artefact de build) est versionné.
- `@swc/core` ne sert qu'à `harness/rules/web-structure`, car dependency-cruiser ne gère pas TypeScript 7.0 : le retirer
  (et `parser: "swc"`) en passant à TypeScript 7.1 ou plus.
- 35 fonctions dépassent les limites de taille ou de complexité (`harness/rules/function-size/baseline.toml`) : les
  découper, une PR par fonction ou par fichier, en commençant par `create_app` et `cli.main`.
