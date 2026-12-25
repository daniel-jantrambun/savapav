# 0016 — Tests du front avec Vitest

- **Statut** : acceptée
- **Date** : 2026-12-25

## Contexte

`apps/web` n'avait aucun test : la logique de formatage (allures, durées, dates du plan) n'était vérifiée que
par `tsc`. Les agents écrivent le front ([0014](0014-code-ecrit-par-les-agents.md)) : il leur faut un retour
automatique sur son comportement.

## Décision

- Vitest, qui réutilise `vite.config.ts` (mêmes plugins, même TypeScript) : presque rien à configurer.
- Fichiers `*.test.ts(x)` à côté du fichier testé. `*.spec.*` est refusé : « spec » désigne déjà les specs
  fonctionnelles de `docs/product/`, et un nom unique évite les fichiers ignorés.
- `npm test` (`vitest run`) en CI, entre le lint et le build.
- Environnement Node par défaut ; `jsdom` et Testing Library seulement quand on testera des composants.

## Conséquences

- La convention est vérifiée par `src/conventions.test.ts`, pas seulement par la doc.
- `tsc` (dans `npm run build`) vérifie aussi les types des tests.
