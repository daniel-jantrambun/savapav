# Dette technique

Problèmes connus, à traiter dans une PR dédiée. Retirer la ligne quand c'est corrigé.

- `apps/web/tsconfig.tsbuildinfo` (artefact de build) est versionné.
- `@swc/core` ne sert qu'à `harness/rules/web-structure`, car dependency-cruiser ne gère pas TypeScript 7.0 : le retirer
  (et `parser: "swc"`) en passant à TypeScript 7.1 ou plus.
- 22 fonctions dépassent les limites de taille ou de complexité (`harness/rules/function-size/baseline.toml`) : les
  découper, une PR par fonction ou par fichier, en commençant par les pages du front.
- `niceTicks` (`apps/web/src/shared/charts/scale.ts`) boucle sans fin si `DotChart` ne reçoit aucune valeur et un
  `ySteps`. Impossible aujourd'hui : le graphe d'allure ne s'affiche que s'il y a une vitesse moyenne.
- Page du plan : après « Recalculer dès lundi » ou « Préparer le bloc suivant », la liste « Choisir un plan » n'est pas
  rechargée (`usePlan.ts`). Le nouveau bloc s'affiche, mais la liste ne le contient pas et montre un autre plan.
