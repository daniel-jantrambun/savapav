# Planificateur course (objectif daté)

Décisions : [0002](../decisions/0002-planificateur-deterministe-sans-chat.md), [0009](../decisions/0009-garde-fous-du-plan.md). Code : `planner.py`. CLI : `coach plan`.

- Allures dérivées du temps visé par la formule de Riegel (exposant 1,06) : facile, sortie longue, seuil (~15 km),
  fractionné (~5 km), allure course.
- Phases : base (40 % des semaines de préparation, pas d'intensité lourde) → construction (fractionné + seuil)
  → affûtage (1 semaine, 2 pour le marathon) → semaine de course.
- Volume de départ = moyenne des 4 dernières semaines ; volume de pointe visé selon la distance
  (30 / 40 / 50 / 70 km pour 5 km / 10 km / semi / marathon), atteint seulement si la règle des +10 % le permet,
  sinon le plan l'indique dans `warnings`.
- `validate_plan` vérifie les garde-fous avant tout enregistrement.

