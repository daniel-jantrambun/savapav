"""Comptes Garmin (`garmin_accounts`). Les jetons entrent et sortent chiffrés : la clé reste chez l'appelant."""

from sqlite3 import Connection
from typing import cast

from coach.rows import GarminStatusRow


def user_ids(conn: Connection) -> list[int]:
    """Tous les utilisateurs qui ont connecté un compte Garmin."""
    return [r["user_id"] for r in conn.execute("SELECT user_id FROM garmin_accounts")]


def status(conn: Connection, user_id: int) -> GarminStatusRow | None:
    row = conn.execute(
        "SELECT connected_at, last_sync_at, last_error FROM garmin_accounts WHERE user_id = ?", (user_id,)
    ).fetchone()
    return cast(GarminStatusRow, dict(row)) if row else None


def tokens(conn: Connection, user_id: int) -> bytes | None:
    row = conn.execute("SELECT tokens_encrypted FROM garmin_accounts WHERE user_id = ?", (user_id,)).fetchone()
    return row["tokens_encrypted"] if row else None


def save_tokens(conn: Connection, user_id: int, tokens_encrypted: bytes) -> None:
    """Ajoute le compte, ou remplace ses jetons et efface sa dernière erreur."""
    conn.execute(
        "INSERT INTO garmin_accounts (user_id, tokens_encrypted) VALUES (?, ?) "
        "ON CONFLICT (user_id) DO UPDATE SET tokens_encrypted = excluded.tokens_encrypted, last_error = NULL",
        (user_id, tokens_encrypted),
    )


def save_success(conn: Connection, user_id: int, synced_at: str) -> None:
    conn.execute(
        "UPDATE garmin_accounts SET last_sync_at = ?, last_error = NULL WHERE user_id = ?", (synced_at, user_id)
    )


def save_error(conn: Connection, user_id: int, error: str) -> None:
    conn.execute("UPDATE garmin_accounts SET last_error = ? WHERE user_id = ?", (error, user_id))


def delete(conn: Connection, user_id: int) -> None:
    conn.execute("DELETE FROM garmin_accounts WHERE user_id = ?", (user_id,))
