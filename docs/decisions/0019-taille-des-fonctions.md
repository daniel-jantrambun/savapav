# 0019 — Taille et complexité maximales des fonctions

- **Statut** : acceptée
- **Date** : 2026-12-25

## Contexte

Le code est écrit par des agents, qui allongent volontiers une fonction existante. `create_app` fait 445 lignes et
plusieurs pages du front dépassent 180 lignes : elles sont difficiles à relire et à tester.

## Décision

- Deux limites cumulées : **50 lignes**, et la complexité par défaut des outils (10 en Python, 15 en TypeScript).
- Les lignes sont les lignes réelles, de la signature à la fin, dans les deux langages. Le compte de Biome n'est pas
  utilisé : il ignore une grande partie du JSX (157 lignes annoncées pour un composant de 294).
- Les 35 fonctions déjà hors limites sont dans une baseline, qui ne peut que rétrécir.
- Les tests du front sont exclus : un `describe` est une seule fonction qui contient tous les cas.

## Conséquences

- Modifier une fonction de la baseline sans l'allonger est possible ; l'allonger oblige à la découper.
- Vérifié par `harness/rules/function-size`, en CI et à la fin de chaque tâche. La règle a besoin des outils des deux
  applications (ruff, Biome) et lit le rapport JSON de Biome, encore expérimental : si son format change, elle échoue.
- Vider la baseline se fait à part, une PR par fonction ou par fichier, en commençant par `create_app` et `cli.main`.
