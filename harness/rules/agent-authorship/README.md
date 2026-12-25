# agent-authorship

**Vérifie** : chaque commit entre la base et la tête qui touche autre chose que `docs/decisions/` ou
`docs/product/` porte une ligne `Co-Authored-By: Claude …`. Les commits de GitHub (merge, squash) sont ignorés.

**Pourquoi** : le code est écrit uniquement par les agents ([ADR 0014](../../../docs/decisions/0014-code-ecrit-par-les-agents.md)).
C'est une discipline, pas une sécurité : la ligne se falsifie.

**Comment corriger** : faire écrire la modification par un agent. Un humain ne modifie que `docs/decisions/` et
`docs/product/`.

**Lancement** : `harness/check.sh agent-authorship` (compare la branche à `origin/main`), ou
`HARNESS_BASE=<sha> HARNESS_HEAD=<sha>`. En CI : `.github/workflows/agent-authorship.yml`.
