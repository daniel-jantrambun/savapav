# python-layers

**Vérifie** (import-linter, contrats dans `importlinter.toml`) :

1. Les couches du backend : `api`/`cli` → `service` → métier → calcul de base → classement → `repositories` → socle. Un module
   n'importe jamais une couche supérieure.
2. Le calcul pur (`load`, `planner`, `multisport`, `sports`, `performance`) n'importe ni base, ni config, ni
   web, ni réseau.
3. `llm.py` n'importe ni la base ni les planificateurs.
4. `api`/`cli` n'importent pas `repositories` directement : ils passent par `service.py`.

**Pourquoi** : [ADR 0003](../../../docs/decisions/0003-le-llm-ne-touche-pas-aux-chiffres.md),
[ADR 0004](../../../docs/decisions/0004-calcul-pur-separe-de-la-base.md) ; couches dans
[ARCHITECTURE.md](../../../docs/ARCHITECTURE.md).

**Comment corriger** : le nom du contrat en échec le dit. En général, passer par `service.py`, ou recevoir les
données en paramètres au lieu de les lire.

**Lancement** : `harness/check.sh python-layers`. Demande le paquet installé (`uv sync --project apps/api`).
