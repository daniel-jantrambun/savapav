# 0022 — Les boutons gardent leur taille quand leur contenu change

- **Statut** : acceptée
- **Date** : 2026-12-26

## Contexte

Pendant une action, un bouton change de texte (« Synchroniser Garmin » → « Synchro… »). Il rétrécissait, et les boutons
voisins se déplaçaient sous le doigt.

## Décision

- Un bouton garde la même taille quel que soit son contenu : elle est fixée par le plus long de ses libellés.
- `StableLabel` (`shared/ui.tsx`) est le moyen de le faire : les libellés sont superposés dans une grille, un seul est
  visible et lu par les lecteurs d'écran. Pas de largeur en pixels, à revoir à chaque changement de texte.

## Conséquences

- Vérifié par `harness/rules/stable-buttons`, un plugin Biome : une condition dans le contenu d'un bouton est refusée,
  dans l'éditeur, par `npm run lint`, en CI et à la fin de chaque tâche.
- Les tests de `StableLabel` vérifient sa structure : jsdom ne calcule pas la mise en page, donc la taille réelle n'est
  pas mesurée en CI.
- Un bouton est aussi large que son plus long libellé, même quand il en affiche un court.
