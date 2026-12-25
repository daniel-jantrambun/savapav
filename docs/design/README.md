# Conventions du front

- Pensé pour le téléphone d'abord, clair/sombre selon le réglage de l'appareil.
- React + Vite + TypeScript + Tailwind ; lint et format par Biome (`npm run lint`).
- Interface en français.
- Tests : Vitest, fichiers `*.test.ts(x)` à côté du fichier testé (`format.test.ts` pour `format.ts`), jamais
  `*.spec.*` (refusé par `src/app/conventions.test.ts`). Commencer par les fonctions pures ; les composants React
  demanderont `jsdom` et Testing Library.
- Les appels à l'API passent par l'`api.ts` du domaine, qui utilise le client de `apps/web/src/shared/api.ts`.
  Composants partagés dans `shared/ui.tsx`, graphes dans `shared/charts.tsx`.
- Où ranger un fichier : [web-structure](../../harness/rules/web-structure/README.md).
- Les tâches longues (import, synchro, rédaction LLM) affichent une progression en interrogeant leur endpoint de
  statut.
