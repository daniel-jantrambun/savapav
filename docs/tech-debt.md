# Dette technique

Problèmes connus, à traiter dans une PR dédiée. Retirer la ligne quand c'est corrigé.

- `apps/web/tsconfig.tsbuildinfo` (artefact de build) est versionné.
- `@swc/core` ne sert qu'à `harness/rules/web-structure`, car dependency-cruiser ne gère pas TypeScript 7.0 : le retirer
  (et `parser: "swc"`) en passant à TypeScript 7.1 ou plus.
- `niceTicks` (`apps/web/src/shared/charts/scale.ts`) boucle sans fin si `DotChart` ne reçoit aucune valeur et un
  `ySteps`. Impossible aujourd'hui : le graphe d'allure ne s'affiche que s'il y a une vitesse moyenne.
- Connexion, quand l'app est exposée sur Internet ([0025](decisions/0025-acces-internet.md)) : le blocage après 5 échecs vise
  le nom d'utilisateur, pas l'adresse du visiteur. Un inconnu peut donc bloquer le compte de quelqu'un, ou essayer
  beaucoup de noms. Pas de double authentification.
- `/api/docs` et `/api/openapi.json` sont lisibles sans compte : ils décrivent l'API, sans donner accès aux données.
