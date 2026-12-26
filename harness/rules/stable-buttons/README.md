# stable-buttons

**Vérifie** qu'aucun bouton de `apps/web/src` ne change de taille avec son contenu : pas de condition (`? :`, `&&`,
`||`, `??`) dans le contenu d'un `<Button>`, d'un `<button>` ou d'un élément stylé par `buttonClass`. Les boutons en
pleine largeur (`w-full`) sont acceptés.

**Pourquoi** : un bouton qui rétrécit quand on clique déplace ses voisins
([ADR 0022](../../../docs/decisions/0022-boutons-de-taille-stable.md)).

**Comment corriger** : `StableLabel` (`shared/ui.tsx`) superpose tous les libellés possibles, un seul est visible.

```tsx
<Button disabled={busy}>
  <StableLabel labels={["Synchroniser", "Synchro…"]} shown={busy ? 1 : 0} />
</Button>
```

**Limites** : la règle lit le code, elle ne mesure rien. Elle ne voit pas un texte calculé ailleurs
(`<Button>{label}</Button>`). S'il change pendant que le bouton est affiché, utiliser aussi `StableLabel`, ou une
largeur minimale (`min-w-36`) pour une valeur.

**Outil** : plugin Biome `stable-buttons.grit`, déclaré dans `apps/web/biome.json`. `npm run lint` et l'éditeur le
signalent aussi.

**Lancement** : `harness/check.sh stable-buttons`. Demande `npm ci` dans `apps/web`.
Tests : `python -m unittest` dans ce dossier.
