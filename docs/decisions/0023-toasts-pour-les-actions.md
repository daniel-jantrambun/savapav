# 0023 — Le résultat d'une action s'affiche dans un toast

- **Statut** : acceptée
- **Date** : 2026-12-26

## Contexte

Chaque page gardait son message dans un état et l'affichait dans une `Alert`, souvent en haut. Sur téléphone, le résultat
d'une synchro pouvait être hors de l'écran. Dans « Mon plan », une action en échec remplaçait toute la page.

## Décision

- Le résultat d'une action s'affiche dans un toast (`toast.success`, `toast.error`), par-dessus la page, en bas.
- Un succès disparaît seul après le temps de le lire (5 s au moins), sauf pendant le survol. Une erreur reste jusqu'à ce
  qu'on la ferme.
- `Alert` reste pour l'état de la page : chargement impossible, erreur dans un formulaire de page, explication.
- Écrit dans `shared/toast.tsx`, sans dépendance : une centaine de lignes suffisent.

## Conséquences

- Vérifié par `harness/rules/action-toasts`, un plugin Biome. Il voit les succès et les messages succès/erreur affichés
  dans une `Alert`, pas une erreur d'action affichée seule : le choix reste à faire à la relecture.
- Un toast reste affiché quand on change de page.
- `<Toaster />` est monté une seule fois, dans `app/main.tsx`. Un test qui vérifie un toast doit le rendre aussi.
