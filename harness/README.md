# Harnais : les règles du dépôt

Chaque règle est **exécutable** : elle vit dans `rules/<règle>/` (un `check.sh`, sa config, un `README.md` qui dit
quoi, pourquoi et comment corriger). Le pourquoi détaillé est dans un ADR de [docs/decisions/](../docs/decisions/).
Quand une erreur d'agent se répète, la corriger ici (nouvelle règle, message plus clair) plutôt que seulement
dans le code. Décision : [ADR 0017](../docs/decisions/0017-regles-executables-harness.md).

```bash
harness/check.sh                      # toutes les règles, depuis la racine
harness/check.sh python-layers        # une seule
HARNESS_SKIP="agent-authorship" harness/check.sh
```

En CI : job `harness` du workflow `test-build-deploy.yml` (toutes les règles sauf `agent-authorship`, qui a son
propre workflow : c'est le check requis du ruleset de `main`).

Dans Claude Code : un hook `Stop` (`.claude/settings.json` → [claude-stop-hook.sh](claude-stop-hook.sh)) lance
`check.sh` à la fin de chaque tâche. En cas d'échec, Claude reçoit le détail et continue pour corriger ; s'il
échoue encore après cette relance, le hook prévient sans bloquer de nouveau (pas de boucle). Un hook `PreToolUse`
([claude-edit-hook.sh](claude-edit-hook.sh)) refuse d'écrire dans le dépôt principal.

| Règle | Vérifie | Outil | Pourquoi |
|---|---|---|---|
| [agent-authorship](rules/agent-authorship/) | Les commits qui touchent du code portent `Co-Authored-By: Claude` | script git | [ADR 0014](../docs/decisions/0014-code-ecrit-par-les-agents.md) |
| [python-layers](rules/python-layers/) | Couches du backend, calcul pur, LLM isolé | import-linter | [ADR 0003](../docs/decisions/0003-le-llm-ne-touche-pas-aux-chiffres.md), [ADR 0004](../docs/decisions/0004-calcul-pur-separe-de-la-base.md) |
| [python-types](rules/python-types/) | Types du backend, sans baseline | mypy | [ADR 0024](../docs/decisions/0024-sql-dans-repositories.md) |
| [python-sql](rules/python-sql/) | SQL du backend dans `repositories/`, sans `commit`, filtré par `user_id` | script Python | [ADR 0024](../docs/decisions/0024-sql-dans-repositories.md) |
| [deps-age](rules/deps-age/) | Pas de dépendance publiée depuis moins de 10 jours (npm, PyPI) | script Python | [ADR 0018](../docs/decisions/0018-age-minimal-dependances.md) |
| [function-size](rules/function-size/) | 50 lignes au plus par fonction, et complexité limitée ; baseline vide | ruff, Biome, script Python | [ADR 0019](../docs/decisions/0019-taille-des-fonctions.md) |
| [web-structure](rules/web-structure/) | Front découpé en `app/`, `domains/`, `shared/`, et sens des imports | dependency-cruiser, script Python | [ADR 0020](../docs/decisions/0020-front-par-domaines.md) |
| [worktree](rules/worktree/) | Chaque tâche dans un worktree, dépôt principal intact (poste de travail seulement) | script git | [ADR 0021](../docs/decisions/0021-un-worktree-par-tache.md) |
| [stable-buttons](rules/stable-buttons/) | Aucun bouton du front ne change de taille avec son contenu | plugin Biome | [ADR 0022](../docs/decisions/0022-boutons-de-taille-stable.md) |
| [action-toasts](rules/action-toasts/) | Le résultat d'une action s'affiche dans un toast, pas dans une `Alert` | plugin Biome | [ADR 0023](../docs/decisions/0023-toasts-pour-les-actions.md) |

## Skills de Claude Code

Des enchaînements d'étapes, dans [.claude/skills/](../.claude/skills/). Une skill guide, une règle bloque : ce qui doit
être garanti reste une règle ou un script.

| Skill | Sert à |
|---|---|
| [`/pr`](../.claude/skills/pr/SKILL.md) | Pousser la branche, ouvrir la PR, attendre la CI |
| [`/worktree-close`](../.claude/skills/worktree-close/SKILL.md) | Fermer le worktree après le merge, mettre `main` à jour |
| [`/etape-plan`](../.claude/skills/etape-plan/SKILL.md) | Réaliser l'étape suivante d'un plan de `docs/plans/active` |
| [`/refactor`](../.claude/skills/refactor/SKILL.md) | Découper du code sans changer son comportement |

## Ajouter une règle

1. `rules/<règle>/check.sh` (exécutable, lancé depuis n'importe où, code de sortie non nul en cas d'échec) ;
   configurer un outil existant plutôt qu'écrire un script quand c'est possible.
2. Un message d'échec qui dit **comment corriger** : c'est un agent qui le lit.
3. `rules/<règle>/README.md`, une ligne dans le tableau ci-dessus, un ADR.
   Règle sur le JSX : un plugin Biome `rules/<règle>/<règle>.grit`, lancé par [biome-plugin.sh](biome-plugin.sh) et déclaré
   dans `apps/web/biome.json`.
4. Si le code actuel ne passe pas : une baseline qui ne peut que rétrécir, pas une règle désactivée.
