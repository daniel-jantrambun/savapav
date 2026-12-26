"""Comptes (`users`) et sessions (`sessions`). Ces requêtes cherchent un compte : elles ne filtrent pas par `user_id`
(python-sql fait exception pour ce module)."""

from sqlite3 import Connection
from typing import cast

from coach.rows import UserRow, UserSummaryRow


def _one(conn: Connection, sql: str, params: tuple) -> UserRow | None:
    row = conn.execute(sql, params).fetchone()
    return cast(UserRow, {**dict(row), "is_admin": bool(row["is_admin"])}) if row else None


def get(conn: Connection, user_id: int) -> UserRow | None:
    return _one(conn, "SELECT * FROM users WHERE id = ?", (user_id,))


def by_username(conn: Connection, username: str) -> UserRow | None:
    """Sans tenir compte de la casse (collation de la colonne)."""
    return _one(conn, "SELECT * FROM users WHERE username = ?", (username,))


def by_api_key(conn: Connection, api_key: str) -> UserRow | None:
    return _one(conn, "SELECT * FROM users WHERE api_key = ?", (api_key,))


def by_session(conn: Connection, token_hash: str, now: str) -> UserRow | None:
    """Compte d'une session encore valable à `now` (ISO UTC)."""
    return _one(
        conn, "SELECT u.* FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ? AND s.expires_at > ?",
        (token_hash, now),
    )


def summaries(conn: Connection) -> list[UserSummaryRow]:
    """Tous les comptes, avec l'état de Garmin et le nombre d'activités et de plans."""
    rows = conn.execute(
        """
        SELECT u.id, u.username, u.display_name, u.is_admin, u.created_at,
               g.user_id IS NOT NULL AS garmin_connected, g.last_sync_at, g.last_error AS garmin_error,
               (SELECT COUNT(*) FROM activities a WHERE a.user_id = u.id) AS activities,
               (SELECT COUNT(*) FROM plans p WHERE p.user_id = u.id) AS plans
        FROM users u LEFT JOIN garmin_accounts g ON g.user_id = u.id
        ORDER BY u.username
        """
    )
    return [
        cast(UserSummaryRow, {**dict(r), "is_admin": bool(r["is_admin"]),
                              "garmin_connected": bool(r["garmin_connected"])})
        for r in rows
    ]


def count(conn: Connection) -> int:
    return conn.execute("SELECT COUNT(*) FROM users").fetchone()[0]


def count_admins(conn: Connection) -> int:
    return conn.execute("SELECT COUNT(*) FROM users WHERE is_admin = 1").fetchone()[0]


def insert(conn: Connection, username: str, password_hash: str, display_name: str, is_admin: bool) -> int:
    """`sqlite3.IntegrityError` si le nom est déjà pris."""
    cur = conn.execute(
        "INSERT INTO users (username, password_hash, display_name, is_admin) VALUES (?, ?, ?, ?)",
        (username, password_hash, display_name, int(is_admin)),
    )
    return cast(int, cur.lastrowid)  # toujours renseigné après un INSERT


def delete(conn: Connection, user_id: int) -> None:
    """Supprime le compte et toutes ses données (cascade)."""
    conn.execute("DELETE FROM users WHERE id = ?", (user_id,))


def update_profile(conn: Connection, user_id: int, display_name: str | None, hr_rest: int | None,
                   hr_max: int | None) -> None:
    """None : garder la valeur actuelle."""
    conn.execute(
        "UPDATE users SET display_name = COALESCE(?, display_name), hr_rest = COALESCE(?, hr_rest),"
        " hr_max = COALESCE(?, hr_max) WHERE id = ?",
        (display_name, hr_rest, hr_max, user_id),
    )


def set_api_key(conn: Connection, user_id: int, api_key: str) -> None:
    conn.execute("UPDATE users SET api_key = ? WHERE id = ?", (api_key, user_id))


def set_password_hash(conn: Connection, user_id: int, password_hash: str) -> bool:
    """Faux si le compte n'existe pas."""
    return conn.execute("UPDATE users SET password_hash = ? WHERE id = ?", (password_hash, user_id)).rowcount > 0


def insert_session(conn: Connection, user_id: int, token_hash: str, expires_at: str) -> None:
    conn.execute(
        "INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)", (token_hash, user_id, expires_at)
    )


def delete_session(conn: Connection, token_hash: str) -> None:
    conn.execute("DELETE FROM sessions WHERE token_hash = ?", (token_hash,))


def delete_sessions(conn: Connection, user_id: int) -> None:
    conn.execute("DELETE FROM sessions WHERE user_id = ?", (user_id,))


def delete_expired_sessions(conn: Connection, now: str) -> None:
    conn.execute("DELETE FROM sessions WHERE expires_at < ?", (now,))
