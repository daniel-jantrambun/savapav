# 0020 — Le front est découpé par domaines

- **Statut** : acceptée
- **Date** : 2026-12-25

## Contexte

Les 20 fichiers du front étaient à plat dans `src/` et `src/pages/`. `api.ts` et `format.ts` mélangeaient tous les
sujets, et des pages s'importaient entre elles : pour modifier une page, un agent devait tout lire.

## Décision

- `apps/web/src/` contient `app/` (démarrage, routes), `domains/` (`accounts`, `activities`, `performance`, `plan`) et
  `shared/` (code sans notion de domaine). Chaque domaine a ses pages, son `api.ts` et son `format.ts`.
- `shared/` n'importe ni `domains/` ni `app/` ; un domaine n'importe pas `app/`.
- Un domaine s'importe de l'extérieur uniquement par son `index.ts`. Pas d'import circulaire.
- Code partagé entre domaines, placé pour éviter les cycles :
  - la session (`auth.tsx`) est dans `accounts`, car des domaines s'en servent et ne peuvent pas importer `app/` ;
  - la connexion Garmin et la suppression des activités d'un compte sont dans `accounts`, la synchronisation Garmin
    dans `activities`.

## Conséquences

- Vérifié par `harness/rules/web-structure` (dependency-cruiser), en CI et à la fin de chaque tâche.
- dependency-cruiser ne gère pas TypeScript 7.0 : il lit le code avec swc, une dépendance de développement de plus, à
  retirer avec TypeScript 7.1. La règle échoue si un fichier n'a pas été analysé.
- Un nouveau domaine est un dossier avec son `index.ts` ; rien à déclarer ailleurs.
- `conventions.test.ts` (ADR 0016) est maintenant dans `src/app/`.
