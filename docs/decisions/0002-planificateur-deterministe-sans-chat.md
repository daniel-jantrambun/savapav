# 0002 — Un outil de planification, pas un chat

- **Statut** : acceptée
- **Date** : 2026-10

## Contexte

Un LLM local de 3B est trop faible pour raisonner sur un plan d'entraînement, et un plan doit être explicable
et sûr.

## Décision

Le plan est calculé par du code déterministe. Le LLM ne fait que rédiger les séances et justifier les
ajustements, appelé à chaque recalcul de plan. Pas d'interface de chat.

## Conséquences

- Toute la logique d'entraînement est testable unitairement.
- Le LLM est isolé ([0003](0003-le-llm-ne-touche-pas-aux-chiffres.md)).
