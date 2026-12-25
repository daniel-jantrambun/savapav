# 0003 — Le LLM ne touche jamais aux chiffres

- **Statut** : acceptée
- **Date** : 2026-10

## Contexte

Un petit modèle hallucine. S'il pouvait modifier volumes, allures ou dates, les garde-fous
([0009](0009-garde-fous-du-plan.md)) ne garantiraient plus rien.

## Décision

Par construction : le texte du LLM est stocké à part (table `plan_texts`) ; le plan JSON n'est jamais réécrit à
partir de sa sortie. `llm.py` reçoit une semaine et renvoie du texte.

## Conséquences

- Vérifié en CI : `llm.py` ne peut importer ni la base ni les planificateurs (contrat `lint-imports`).
- Une rédaction ratée ne casse pas le plan : il suffit de la relancer.
