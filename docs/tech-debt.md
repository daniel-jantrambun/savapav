# Dette technique

Problèmes connus, à traiter dans une PR dédiée. Retirer la ligne quand c'est corrigé.

- `apps/web/tsconfig.tsbuildinfo` (artefact de build) est versionné.
- `npm audit` signale `vite` (critique, serveur de dev exposé au réseau) et `react-router` (élevée, rendu côté serveur,
  non utilisé ici) : mettre à jour les deux.
