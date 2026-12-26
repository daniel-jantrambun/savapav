---
name: pr
description: Pousse la branche du worktree et ouvre sa PR vers main avec une description en français, puis attend la CI. À utiliser seulement quand l'utilisateur demande de pousser la branche ou d'ouvrir la PR, jamais de sa propre initiative à la fin d'une tâche.
argument-hint: "[précisions sur la PR]"
---

# Pousser et ouvrir la PR

Précisions de l'utilisateur : `$ARGUMENTS`

La demande autorise à pousser cette branche et à ouvrir cette PR. Elle n'autorise ni à merger, ni à pousser sur `main`,
ni à pousser avec `--force`.

1. **Vérifier.**
   - `git branch --show-current` n'est pas `main`.
   - `git status --short` est vide. Sinon, commiter seulement les fichiers de la tâche, nommés un par un (jamais
     `git add -A`). `apps/web/tsconfig.tsbuildinfo` modifié par un build : `git restore`. Fichier d'origine inconnue : demander.
   - `git log --oneline origin/main..HEAD`, après `git fetch origin main` : ce sont bien les commits de la tâche.
   - `harness/check.sh` passe, et les tests des parties touchées ont été lancés depuis la dernière modification.
2. **Choisir le compte** : le dépôt appartient à `daniel-jantrambun`, qui n'est pas toujours le compte actif de `gh`.
   À répéter dans chaque commande Bash qui utilise `gh`, sans jamais afficher le jeton :
   `export GH_TOKEN=$(gh auth token --user daniel-jantrambun)`
3. **Pousser** : `git push -u origin <branche>`. Si une PR est déjà ouverte (`gh pr view`), s'arrêter après le push,
   mettre sa description à jour si elle n'est plus exacte, et passer à l'étape 5.
4. **Ouvrir** : écrire la description dans un fichier du dossier temporaire de la session, puis
   `gh pr create --base main --head <branche> --title "…" --body-file <fichier>`.
   Titre comme un message de commit : `type(portée): résumé en français`.
5. **Attendre la CI** : `gh pr checks <branche> --watch`. `deploy` est ignoré sur une PR, c'est normal. En cas d'échec,
   lire le journal (`gh run view <id> --log-failed`), corriger, commiter et pousser sur la même branche. Si la cause
   n'est pas dans la PR, le dire au lieu de contourner le contrôle.
6. **Rendre compte** : lien de la PR, état de la CI, et ce que l'utilisateur doit essayer avant de merger.

## Description de la PR

Pour quelqu'un qui n'a pas suivi la conversation. Courte, avec seulement les parties utiles :

- Le problème et ce qui change, en une ou deux phrases, avec le lien de l'ADR s'il y en a un.
- **Contenu** : si la PR touche plusieurs parties. Dire si elle se relit commit par commit.
- **Vérifications** : seulement ce qui a vraiment été lancé, avec les résultats.
- **Pas testé** : toujours présent s'il reste quelque chose (vrai navigateur, vraie connexion Garmin, NAS…).
- Défauts trouvés mais non corrigés.

Le dépôt peut être lu par d'autres : pas d'adresse e-mail, de donnée d'entraînement, de secret ni de chemin personnel.
Finir par la ligne d'attribution demandée par Claude Code.
