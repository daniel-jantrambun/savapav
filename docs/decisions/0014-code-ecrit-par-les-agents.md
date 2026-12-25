# 0014 — Le code est écrit uniquement par les agents

- **Statut** : acceptée
- **Date** : 2026-12-25

## Contexte

Le projet passe au harness engineering : les humains fixent l'intention et les décisions, les agents écrivent le
code. Quand un agent se trompe, on corrige le harnais (docs, contrats, tests, CI), pas le code à la main.

## Décision

- Humains : `docs/decisions/` et `docs/product/`, plus la relecture et le merge des PR.
- Agents : tout le reste. Chaque commit d'agent porte une ligne `Co-Authored-By: Claude …`.
- Vérifié en CI par `.github/workflows/agent-authorship.yml` : un commit qui touche un autre chemin sans cette
  ligne fait échouer la PR.
- `main` est protégée par un ruleset GitHub : PR obligatoire, checks requis, aucun contournement.

## Conséquences

- La ligne `Co-Authored-By` se falsifie : c'est une discipline, pas une sécurité. Pour aller plus loin, donner à
  l'agent sa propre identité (GitHub App, commits signés) et vérifier l'auteur.
- Une règle qui compte doit devenir une vérification automatique (contrat, test, lint), pas seulement de la prose.
