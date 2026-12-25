# 0010 — Multisport sans objectif chiffré

- **Statut** : acceptée
- **Date** : 2026-10

## Contexte

La plupart des utilisateurs n'ont pas de course datée en vue, mais pratiquent plusieurs sports.

## Décision

Plutôt que de fixer une course, l'app analyse ce que la personne fait sur 8 semaines et lui demande quoi
améliorer, sport par sport (maintenir, endurance, vitesse, technique, force). Elle en tire un bloc de 4 semaines
(3 de charge + 1 de décharge) ; le bloc suivant repart des activités réelles. Le plan « course à une date » reste
disponible.

## Conséquences

- Spec : [product/planificateur-multisport.md](../product/planificateur-multisport.md).
