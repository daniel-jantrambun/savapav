"""Types des lignes lues en base (ADR 0024). `tests/test_rows.py` les compare au schéma obtenu après migrations.

Dans le socle et sans import du projet : le calcul pur peut s'en servir sans dépendre de l'accès à la base.
"""

from typing import TypedDict


class PlanRow(TypedDict):
    """Table `plans`."""

    id: int
    user_id: int
    created_at: str
    goal_json: str
    plan_json: str


class PlanSummaryRow(TypedDict):
    """Un plan sans son contenu, pour les listes."""

    id: int
    created_at: str
    goal_json: str
