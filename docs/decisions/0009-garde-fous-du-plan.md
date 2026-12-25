# 0009 — Garde-fous du plan

- **Statut** : acceptée
- **Date** : 2026-10

## Décision

Aucun plan ni bloc n'est enregistré sans passer `validate_plan` / `validate_block` :

- +10 % de volume par semaine au plus (par sport, donc au total) ;
- une semaine de décharge toutes les 4 ;
- plafonds d'intensité : 2 séances intenses max par semaine tous sports confondus, jamais à moins de 48 h,
  2 séances max par jour.

## Conséquences

- Si un objectif demande plus que ce que les garde-fous autorisent, le plan le signale dans `warnings` au lieu
  de les contourner.
- Détail des règles : [product/](../product/).
