---
name: refactor
description: Découpe ou réorganise du code sans changer son comportement, avec des tests écrits d'abord sur l'ancien code et une comparaison avant/après. À utiliser quand l'utilisateur demande de découper, refactoriser ou réorganiser une fonction, une page ou un module.
argument-hint: "<fonction, page ou fichier>"
---

# Découper sans changer le comportement

À découper : `$ARGUMENTS`

Travailler dans un worktree (`harness/worktree.sh refactor/<sujet>`), sauf si l'utilisateur demande de continuer dans
celui en cours.

1. **Lire** le code, ses appelants et ses tests. Noter les cas protégés qui se perdent facilement : valeur absente, liste
   vide, données qui changent pendant une interaction, ordre des messages, erreurs.
2. **Tester l'ancien code d'abord.** Compléter les tests jusqu'à couvrir chaque état et chacun des cas notés, et les voir
   passer **avant** de toucher au code.
3. **Garder une référence de l'ancien comportement**, dans le dossier temporaire de la session :
   - Front : HTML de chaque état, écrit par une fonction provisoire appelée dans les tests.
   - Backend : ancienne source, `git archive origin/main apps/api/src | tar x -C <dossier>`.
4. **Découper.**
   - Front : une page longue garde son fichier, ses pièces vont dans un sous-dossier du domaine ; l'état et les appels
     vont dans un hook. Voir [web-structure](../../../harness/rules/web-structure/README.md).
   - Backend : sous-fonctions nommées d'après ce qu'elles calculent ; couches et calcul pur inchangés.
   - Découper selon le sens, pas pour gagner des lignes ([function-size](../../../harness/rules/function-size/README.md)).
5. **Comparer.**
   - Front : HTML identique état par état ; expliquer chaque différence.
   - Backend : mêmes entrées aléatoires, graine fixe, sur l'ancien et le nouveau code, erreurs comprises. Vérifier que
     chaque exécution importe bien la bonne source, et que les entrées atteignent les cas rares.
   - Relire ensuite le diff avec la liste de l'étape 1 : la comparaison ne voit que les états testés.
6. **Nettoyer** : retirer toute fonction provisoire des tests, `git restore apps/web/tsconfig.tsbuildinfo`.
7. **Vérifier** : tests, lint, build, `harness/check.sh`. Commiter, un commit par domaine s'il y en a plusieurs.

## Défaut trouvé en route

Ne pas le corriger dans le découpage : la comparaison n'aurait plus de sens. Le noter dans `docs/tech-debt.md`, le
signaler et proposer une PR à part. Une régression causée par le découpage, elle, se corrige tout de suite, avec un test.

## Compte rendu

Dire ce qui est identique, ce qui diffère, les régressions trouvées et corrigées, et ce qui n'a pas été testé (vrai
navigateur, Garmin, fichiers FIT). Demander s'il faut pousser ; ne pas le faire sans réponse.
