# 0007 — Charge d'entraînement (CTL/ATL/TSB) avant XGBoost

- **Statut** : acceptée
- **Date** : 2026-10

## Contexte

Il faut mesurer forme et fatigue pour planifier, avant de prédire des performances.

## Décision

Modèle fitness/fatigue de Banister (TRIMP à partir de la FC) : standard du domaine, déterministe, explicable. Il
sert directement au planificateur (forme du jour, détection de surcharge) et couvre tous les sports. XGBoost vient
ensuite pour la prédiction ([0011](0011-prediction-de-performance.md)).

## Conséquences

- FC de repos et FC max sont des réglages par utilisateur (`PATCH /me`).
- Faute de courses officielles, la cible de prédiction vient des meilleurs efforts relus dans les sorties.
