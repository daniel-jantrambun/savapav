"""Activités (`activities`) et leurs meilleurs efforts (`best_efforts`)."""

from collections.abc import Mapping
from datetime import date
from sqlite3 import Connection
from typing import Any, cast

from coach.rows import ActivityFileRow, ActivityRow, EffortRow, FirstActivityRow

# Colonnes écrites par un import. Les autres (`hidden`, `efforts_version`) survivent à un réimport.
IMPORTED_COLUMNS = (
    "user_id", "id", "source", "sport", "sub_sport", "start_time", "duration_s", "distance_m",
    "elevation_gain_m", "avg_hr", "max_hr", "avg_power", "file_path",
)


def _select(conn: Connection, user_id: int, suite: str, params: tuple = ()) -> list[ActivityRow]:
    """Activités entières. `suite` : fin de la requête, après le filtre par utilisateur ; jamais de valeur dedans."""
    rows = conn.execute(f"SELECT * FROM activities WHERE user_id = ? {suite}", (user_id, *params))
    return [cast(ActivityRow, {**dict(r), "hidden": bool(r["hidden"])}) for r in rows]


def upsert(conn: Connection, user_id: int, activity: Mapping[str, Any]) -> None:
    """Ajoute l'activité, ou met à jour celle qui a le même `id`. Une colonne absente vaut NULL."""
    cols = ", ".join(IMPORTED_COLUMNS)
    params = ", ".join(f":{c}" for c in IMPORTED_COLUMNS)
    updates = ", ".join(f"{c} = excluded.{c}" for c in IMPORTED_COLUMNS if c not in ("user_id", "id"))
    row = {**{c: activity.get(c) for c in IMPORTED_COLUMNS}, "user_id": user_id}
    conn.execute(
        f"INSERT INTO activities ({cols}) VALUES ({params}) ON CONFLICT (user_id, id) DO UPDATE SET {updates}", row
    )


def find(conn: Connection, user_id: int, since: date | None = None, hidden: bool = True) -> list[ActivityRow]:
    """De la plus récente à la plus ancienne. `hidden` : inclure les activités masquées."""
    suite = ""
    params: tuple = ()
    if not hidden:
        suite += " AND hidden = 0"
    if since is not None:
        # start_time est stocké en ISO UTC : la comparaison de chaînes avec « AAAA-MM-JJ » suffit.
        suite += " AND start_time >= ?"
        params = (since.isoformat(),)
    return _select(conn, user_id, suite + " ORDER BY start_time DESC", params)


def get(conn: Connection, user_id: int, activity_id: str) -> ActivityRow | None:
    rows = _select(conn, user_id, "AND id = ?", (activity_id,))
    return rows[0] if rows else None


def sharing_a_file(conn: Connection, user_id: int) -> list[ActivityFileRow]:
    """Activités issues d'un fichier qui en contient plusieurs, par fichier puis par heure de départ."""
    rows = conn.execute(
        """SELECT id, file_path, sport, sub_sport FROM activities WHERE user_id = ? AND file_path IN (
               SELECT file_path FROM activities WHERE user_id = ? AND file_path IS NOT NULL
               GROUP BY file_path HAVING COUNT(*) > 1)
           ORDER BY file_path, start_time""",
        (user_id, user_id),
    )
    return [cast(ActivityFileRow, dict(r)) for r in rows]


def file_paths(conn: Connection, user_id: int) -> list[str]:
    rows = conn.execute("SELECT file_path FROM activities WHERE user_id = ? AND file_path IS NOT NULL", (user_id,))
    return [r["file_path"] for r in rows]


def first_by_sport(conn: Connection, user_id: int, hidden: bool) -> list[FirstActivityRow]:
    """Départ de la première activité de chaque couple (sport, sous-sport)."""
    rows = conn.execute(
        "SELECT sport, sub_sport, MIN(start_time) AS first_start FROM activities WHERE user_id = ?"
        f"{'' if hidden else ' AND hidden = 0'} GROUP BY sport, sub_sport",
        (user_id,),
    )
    return [cast(FirstActivityRow, dict(r)) for r in rows]


def fingerprint(conn: Connection, user_id: int) -> tuple:
    """Change dès qu'une activité est ajoutée, supprimée, masquée ou analysée."""
    return tuple(conn.execute(
        "SELECT COUNT(*), MAX(start_time), SUM(hidden), SUM(efforts_version IS NOT NULL) FROM activities"
        " WHERE user_id = ?",
        (user_id,),
    ).fetchone())


def set_hidden(conn: Connection, user_id: int, activity_id: str, hidden: bool) -> bool:
    """Faux si l'activité n'existe pas pour cet utilisateur."""
    return conn.execute(
        "UPDATE activities SET hidden = ? WHERE user_id = ? AND id = ?", (int(hidden), user_id, activity_id)
    ).rowcount > 0


def delete_all(conn: Connection, user_id: int) -> int:
    """Supprime les activités et leurs efforts (cascade). Renvoie le nombre d'activités."""
    return conn.execute("DELETE FROM activities WHERE user_id = ?", (user_id,)).rowcount


def efforts(conn: Connection, user_id: int, hidden: bool) -> list[EffortRow]:
    """Du plus ancien au plus récent. `hidden` : inclure ceux des activités masquées."""
    rows = conn.execute(
        "SELECT e.activity_id, e.distance_m, e.duration_s, e.avg_hr, a.start_time FROM best_efforts e"
        " JOIN activities a ON a.user_id = e.user_id AND a.id = e.activity_id"
        f" WHERE e.user_id = ?{'' if hidden else ' AND a.hidden = 0'} ORDER BY a.start_time, e.distance_m",
        (user_id,),
    )
    return [cast(EffortRow, dict(r)) for r in rows]


def without_efforts(conn: Connection, user_id: int, version: int) -> list[ActivityRow]:
    """Activités jamais analysées, ou par une version antérieure à `version`. Triées par fichier."""
    return _select(conn, user_id, "AND (efforts_version IS NULL OR efforts_version < ?) ORDER BY file_path", (version,))


def replace_efforts(conn: Connection, user_id: int, activity_id: str, efforts: dict[float, dict], version: int) -> None:
    """Remplace les efforts d'une activité (par distance : `duration_s`, `avg_hr`) et la marque analysée."""
    conn.execute("DELETE FROM best_efforts WHERE user_id = ? AND activity_id = ?", (user_id, activity_id))
    conn.executemany(
        "INSERT INTO best_efforts (user_id, activity_id, distance_m, duration_s, avg_hr) VALUES (?, ?, ?, ?, ?)",
        [(user_id, activity_id, d, e["duration_s"], e["avg_hr"]) for d, e in efforts.items()],
    )
    conn.execute("UPDATE activities SET efforts_version = ? WHERE user_id = ? AND id = ?",
                 (version, user_id, activity_id))


def forget_efforts_version(conn: Connection, user_id: int) -> None:
    """Toutes les activités redeviennent à analyser. Leurs efforts actuels restent en base."""
    conn.execute("UPDATE activities SET efforts_version = NULL WHERE user_id = ?", (user_id,))
