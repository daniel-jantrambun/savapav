---
name: etape-plan
description: Réalise la prochaine étape d'un plan de docs/plans/active dans un nouveau worktree, et tient le plan à jour. À utiliser quand l'utilisateur demande de lancer, continuer ou passer à une étape d'un plan.
argument-hint: "[numéro d'étape ou nom du plan]"
---

# Étape suivante d'un plan

Demande : `$ARGUMENTS`

1. **Fermer la tâche précédente** : si l'utilisateur dit que c'est mergé et qu'un worktree de ce plan existe encore,
   appliquer la skill `worktree-close`. Si elle refuse, le dire et s'arrêter.
2. **Choisir l'étape** : lire tout le plan dans `docs/plans/active/`, et l'ADR qu'il cite. Sans précision, prendre la
   première étape non faite. Plusieurs plans actifs et aucun indice : demander lequel. Aucun plan actif : le dire.
   Vérifier que les étapes dont elle dépend sont dans `origin/main`.
3. **Créer le worktree** : `harness/worktree.sh <type>/<sujet-de-l-étape>`, puis `EnterWorktree` avec son `path`.
4. **Réaliser cette étape seulement.** Vérifier d'abord que l'état des lieux du plan est encore vrai. Une décision que le
   plan laisse à l'utilisateur se demande ; un détail se tranche et se note dans le plan. Pour un découpage sans
   changement de comportement, suivre la skill `refactor`.
5. **Tenir le plan à jour**, dans la même PR : étape marquée comme faite, écarts, décisions, et corrections des étapes
   suivantes si le travail les a changées. Une décision d'architecture, de fonctionnalité ou de design devient un ADR.
6. **Vérifier** les critères de fin de l'étape, les tests et `harness/check.sh`, puis commiter.
7. **Rendre compte** : ce qui est fait, ce qui diffère du plan, ce qui n'est pas testé, et l'étape suivante. Demander
   s'il faut pousser et ouvrir la PR (skill `pr`) ; ne pas le faire sans réponse.

## Dernière étape

Un plan passe dans `docs/plans/done/` une fois sa dernière PR mergée ([règle](../../../docs/plans/README.md)). À ce
moment-là, dans un worktree : `git mv`, statut « terminé le … » avec les numéros des PR, et liens relatifs corrigés
(`grep -rn <nom-du-fichier> --include="*.md" .`).
