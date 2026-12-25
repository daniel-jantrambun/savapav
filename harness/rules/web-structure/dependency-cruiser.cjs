// Sens des imports du front (ADR 0020). Lancé depuis apps/web par check.py : les chemins commencent par src/.
// Les commentaires de chaque règle sont affichés en cas d'échec : ils disent comment corriger.
module.exports = {
  forbidden: [
    {
      name: "shared-independant",
      comment: "shared/ ne connaît ni les domaines ni app/. Passer la donnée en paramètre, ou déplacer le code dans le domaine.",
      severity: "error",
      from: { path: "^src/shared/" },
      to: { path: "^src/(domains|app)/" },
    },
    {
      name: "domaine-sans-app",
      comment: "Un domaine n'importe pas app/. Mettre le code commun dans shared/ ou dans un domaine.",
      severity: "error",
      from: { path: "^src/domains/" },
      to: { path: "^src/app/" },
    },
    {
      name: "domaine-par-sa-vitrine",
      comment: "Un autre domaine s'importe par son index.ts (../plan), jamais par un fichier interne. L'exporter dans index.ts.",
      severity: "error",
      from: { path: "^src/domains/([^/]+)/" },
      to: { path: "^src/domains/", pathNot: ["^src/domains/$1/", "^src/domains/[^/]+/index\\.ts$"] },
    },
    {
      name: "app-par-les-vitrines",
      comment: "app/ importe un domaine par son index.ts (../domains/plan), jamais par un fichier interne.",
      severity: "error",
      from: { path: "^src/app/" },
      to: { path: "^src/domains/", pathNot: "^src/domains/[^/]+/index\\.ts$" },
    },
    {
      name: "pas-de-cycle",
      comment: "Import circulaire. Déplacer le code commun dans shared/ ou dans un seul des domaines.",
      severity: "error",
      from: { path: "^src/" },
      to: { circular: true },
    },
    {
      name: "import-introuvable",
      comment: "Import impossible à résoudre : corriger le chemin, ou installer le paquet.",
      severity: "error",
      from: { path: "^src/" },
      to: { couldNotResolve: true },
    },
  ],
  options: {
    doNotFollow: { path: "node_modules" },
    // swc lit le TypeScript : dependency-cruiser ne gère pas TypeScript 7.0. À retirer avec TypeScript 7.1 ou plus.
    parser: "swc",
    // Paquets ESM (react-router) : lire leur champ `exports`, comme Vite.
    enhancedResolveOptions: { exportsFields: ["exports"], conditionNames: ["import", "browser", "default", "types"] },
    tsPreCompilationDeps: true, // compter aussi les `import type`
  },
};
