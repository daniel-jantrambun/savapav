# Dette technique

Problèmes connus, à traiter dans une PR dédiée. Retirer la ligne quand c'est corrigé.

- `apps/web/tsconfig.tsbuildinfo` (artefact de build) est versionné.
- `npm audit` signale `vite` (critique, serveur de dev exposé au réseau) et `react-router` (élevée, rendu côté serveur,
  non utilisé ici) : mettre à jour les deux.
- 35 fonctions dépassent les limites de taille ou de complexité (`harness/rules/function-size/baseline.toml`) : les
  découper, une PR par fonction ou par fichier, en commençant par `create_app` et `cli.main`.
