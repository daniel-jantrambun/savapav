# action-toasts

**Vérifie** que le résultat d'une action ne s'affiche pas dans une `Alert`, ni avec le `alert()` du navigateur :
`kind="success"` et `kind={message.kind}` sont refusés sur `<Alert>` dans `apps/web/src`.

**Pourquoi** : un message en haut de page ne se voit pas quand le bouton est plus bas
([ADR 0023](../../../docs/decisions/0023-toasts-pour-les-actions.md)).

**Comment corriger** : `toast` (`shared/toast.tsx`), utilisable partout, sans état ni composant à ajouter.

```tsx
async function save() {
  toast.clear(); // les anciens messages ne concernent pas cette action
  try {
    await planApi.save();
    toast.success("Plan enregistré.");
  } catch (e) {
    toast.error(errorMessage(e));
  }
}
```

**Toast ou Alert ?**

| Message | Où |
|---|---|
| Résultat d'une action : synchro, enregistrement, suppression | `toast` |
| Chargement de la page impossible, erreur renvoyée par le serveur dans les données | `Alert` |
| Erreur à corriger dans un formulaire qui occupe la page (connexion, nouveau plan) | `Alert` dans le formulaire |
| Explication ou verdict, qui fait partie du contenu | `Alert kind="info"` |

**Limites** : la règle ne distingue pas une erreur d'action d'une erreur de chargement : `<Alert>{error}</Alert>` est
accepté dans les deux cas.

**Outil** : plugin Biome `action-toasts.grit`, déclaré dans `apps/web/biome.json`. `npm run lint` le signale aussi.

**Lancement** : `harness/check.sh action-toasts`. Demande `npm ci` dans `apps/web`.
Tests : `python -m unittest` dans ce dossier.
