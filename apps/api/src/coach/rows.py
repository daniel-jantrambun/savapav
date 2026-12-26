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


class ActivityRow(TypedDict):
    """Table `activities`."""

    user_id: int
    id: str
    source: str
    sport: str
    start_time: str
    duration_s: float
    distance_m: float | None
    elevation_gain_m: float | None
    avg_hr: float | None
    max_hr: float | None
    avg_power: float | None
    file_path: str | None
    sub_sport: str | None
    hidden: bool
    efforts_version: int | None


class ActivityFileRow(TypedDict):
    """Une activité d'un fichier qui en contient plusieurs (triathlon…)."""

    id: str
    file_path: str
    sport: str
    sub_sport: str | None


class FirstActivityRow(TypedDict):
    """Départ de la première activité d'un sport."""

    sport: str
    sub_sport: str | None
    first_start: str


class EffortRow(TypedDict):
    """Un meilleur effort, avec le départ de son activité."""

    activity_id: str
    distance_m: float
    duration_s: float
    avg_hr: int | None
    start_time: str


class UserRow(TypedDict):
    """Table `users`."""

    id: int
    username: str
    password_hash: str
    display_name: str
    hr_rest: int
    hr_max: int
    created_at: str
    is_admin: bool
    api_key: str | None


class UserSummaryRow(TypedDict):
    """Un compte dans la page d'administration."""

    id: int
    username: str
    display_name: str
    is_admin: bool
    created_at: str
    garmin_connected: bool
    last_sync_at: str | None
    garmin_error: str | None
    activities: int
    plans: int


class GarminStatusRow(TypedDict):
    """État d'un compte Garmin, sans ses jetons."""

    connected_at: str
    last_sync_at: str | None
    last_error: str | None
