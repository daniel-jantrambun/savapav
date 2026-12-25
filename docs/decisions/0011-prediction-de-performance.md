# 0011 — Prédiction de performance : XGBoost seulement s'il fait mieux

- **Statut** : acceptée
- **Date** : 2026-10

## Contexte

Peu de courses officielles dans l'historique ; un modèle complexe risque de faire moins bien qu'une formule.

## Décision

- Méthode simple par défaut (Riegel sur le meilleur effort récent). XGBoost (API native, sans scikit-learn)
  apprend l'écart à cette méthode.
- Choix honnête : validation chronologique. XGBoost n'est retenu que s'il réduit l'erreur moyenne d'au moins 3 %,
  avec au moins 60 efforts cibles. L'écran affiche la méthode retenue et son erreur mesurée.
- `xgboost-cpu` sous Linux (~6 Mo, OpenMP inclus, sans AVX). Sous macOS, `xgboost` demande `brew install libomp`,
  sans quoi l'app garde la méthode simple.

## Conséquences

- Sur l'historique de départ (950 courses, 74 efforts cibles) : 3,5 % d'erreur pour la méthode simple, 3,6 % pour
  XGBoost → méthode simple.
- Spec : [product/prediction-performance.md](../product/prediction-performance.md).
