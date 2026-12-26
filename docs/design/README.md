# Conventions du front

- Pensé pour le téléphone d'abord, clair/sombre selon le réglage de l'appareil.
- React + Vite + TypeScript + Tailwind ; lint et format par Biome (`npm run lint`).
- Interface en français.
- Tests : Vitest, fichiers `*.test.ts(x)` à côté du fichier testé (`format.test.ts` pour `format.ts`), jamais
  `*.spec.*` (refusé par `src/app/conventions.test.ts`). Une page ou un composant se teste avec Testing Library et
  `// @vitest-environment jsdom` en première ligne (exemple : `domains/activities/ActivityDetail.test.tsx`) : ce que
  l'utilisateur voit et fait, pas le détail du HTML. Écrire ces tests avant de découper une page.
- Une page longue se découpe dans un sous-dossier de son domaine (exemple : `domains/activities/detail/`).
- Les appels à l'API passent par l'`api.ts` du domaine, qui utilise le client de `apps/web/src/shared/api.ts`.
  Composants partagés dans `shared/ui.tsx` (un choix parmi plusieurs : `Chip`), graphes dans `shared/charts/`.
- Où ranger un fichier : [web-structure](../../harness/rules/web-structure/README.md).
- Un bouton garde sa taille quand son texte change : `StableLabel`
  ([stable-buttons](../../harness/rules/stable-buttons/README.md)).
- Résultat d'une action : `toast` ; état de la page : `Alert`
  ([action-toasts](../../harness/rules/action-toasts/README.md)).
- Les tâches longues (import, synchro, rédaction LLM) affichent une progression en interrogeant leur endpoint de
  statut.
