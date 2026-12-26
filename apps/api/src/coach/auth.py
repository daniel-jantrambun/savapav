"""Comptes et sessions. Pas d'inscription libre : le premier compte (admin) est créé à l'installation,
les suivants par un admin."""

import hashlib
import hmac
import secrets
import sqlite3
import time
from datetime import UTC, datetime, timedelta
from sqlite3 import Connection

from coach.db import exclusive_transaction
from coach.repositories import users
from coach.rows import UserRow, UserSummaryRow

# scrypt (stdlib) : n=2^14, r=8, p=1 → ~16 Mo de RAM et quelques dizaines de ms par vérification.
SCRYPT_N, SCRYPT_R, SCRYPT_P = 2**14, 8, 1
SESSION_DAYS = 30
MIN_PASSWORD_LENGTH = 10

# Anti force brute, en mémoire (un seul process) : 5 échecs → 15 min de blocage pour ce nom d'utilisateur.
MAX_FAILURES, LOCKOUT_S = 5, 15 * 60
_failures: dict[str, list[float]] = {}


def hash_password(password: str) -> str:
    salt = secrets.token_bytes(16)
    digest = hashlib.scrypt(password.encode(), salt=salt, n=SCRYPT_N, r=SCRYPT_R, p=SCRYPT_P)
    return f"scrypt${SCRYPT_N}${SCRYPT_R}${SCRYPT_P}${salt.hex()}${digest.hex()}"


def verify_password(password: str, stored: str) -> bool:
    _, n, r, p, salt, digest = stored.split("$")
    candidate = hashlib.scrypt(password.encode(), salt=bytes.fromhex(salt), n=int(n), r=int(r), p=int(p))
    return hmac.compare_digest(candidate.hex(), digest)


def validate_password(password: str) -> None:
    if len(password) < MIN_PASSWORD_LENGTH:
        raise ValueError(f"Le mot de passe doit faire au moins {MIN_PASSWORD_LENGTH} caractères")


class AccountError(Exception):
    pass


def validate_username(username: str) -> None:
    if not 2 <= len(username) <= 32 or not all(c.isalnum() or c in "._-" for c in username):
        raise ValueError("Nom d'utilisateur : 2 à 32 caractères (lettres, chiffres, . _ -)")


def _insert_user(conn: Connection, username: str, password: str, display_name: str | None, is_admin: bool) -> int:
    validate_username(username)
    validate_password(password)
    try:
        return users.insert(conn, username, hash_password(password), display_name or username, is_admin)
    except sqlite3.IntegrityError as e:
        raise AccountError(f"Le nom d'utilisateur « {username} » est déjà pris") from e


def create_user(conn: Connection, username: str, password: str, display_name: str | None = None,
                is_admin: bool = False) -> int:
    user_id = _insert_user(conn, username, password, display_name, is_admin)
    conn.commit()
    return user_id


def needs_setup(conn: Connection) -> bool:
    return users.count(conn) == 0


def create_first_admin(conn: Connection, username: str, password: str, display_name: str | None = None) -> int:
    """Crée le compte admin initial, uniquement si la base n'a encore aucun compte.

    La transaction exclusive empêche deux premiers formulaires envoyés en même temps de créer deux admins.
    """
    with exclusive_transaction(conn):
        if not needs_setup(conn):
            raise AccountError("L'application est déjà initialisée")
        return _insert_user(conn, username, password, display_name, is_admin=True)


def list_users(conn: Connection) -> list[UserSummaryRow]:
    return users.summaries(conn)


def delete_user(conn: Connection, user_id: int, acting_user_id: int) -> None:
    """Supprime un compte et toutes ses données (activités, plans, jetons Garmin, sessions)."""
    if user_id == acting_user_id:
        raise AccountError("Vous ne pouvez pas supprimer votre propre compte")
    user = users.get(conn, user_id)
    if user is None:
        raise KeyError(user_id)
    if user["is_admin"] and users.count_admins(conn) <= 1:
        raise AccountError("Il doit rester au moins un administrateur")
    users.delete(conn, user_id)
    conn.commit()


def set_password_for_id(conn: Connection, user_id: int, password: str) -> None:
    if users.get(conn, user_id) is None:
        raise KeyError(user_id)
    validate_password(password)
    if not users.set_password_hash(conn, user_id, hash_password(password)):  # compte supprimé entre-temps
        raise KeyError(user_id)
    # Changer de mot de passe déconnecte toutes les sessions existantes.
    users.delete_sessions(conn, user_id)
    conn.commit()


def set_password(conn: Connection, username: str, password: str) -> None:
    validate_password(password)
    user = users.by_username(conn, username)
    if user is None:
        raise KeyError(username)
    set_password_for_id(conn, user["id"], password)


def _locked(username: str) -> bool:
    now = time.monotonic()
    recent = [t for t in _failures.get(username.lower(), []) if now - t < LOCKOUT_S]
    _failures[username.lower()] = recent
    return len(recent) >= MAX_FAILURES


def authenticate(conn: Connection, username: str, password: str) -> UserRow | None:
    if _locked(username):
        return None
    user = users.by_username(conn, username)
    if user is None or not verify_password(password, user["password_hash"]):
        _failures.setdefault(username.lower(), []).append(time.monotonic())
        return None
    _failures.pop(username.lower(), None)
    return user


def user_for_id(conn: Connection, user_id: int) -> UserRow | None:
    return users.get(conn, user_id)


def user_for_username(conn: Connection, username: str) -> UserRow | None:
    return users.by_username(conn, username)


def user_for_api_key(conn: Connection, api_key: str) -> UserRow | None:
    return users.by_api_key(conn, api_key) if api_key else None


def _token_hash(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()


def create_session(conn: Connection, user_id: int) -> str:
    token = secrets.token_urlsafe(32)
    now = datetime.now(UTC)
    users.delete_expired_sessions(conn, now.isoformat())
    users.insert_session(conn, user_id, _token_hash(token), (now + timedelta(days=SESSION_DAYS)).isoformat())
    conn.commit()
    return token


def user_for_session(conn: Connection, token: str) -> UserRow | None:
    return users.by_session(conn, _token_hash(token), datetime.now(UTC).isoformat())


def delete_session(conn: Connection, token: str) -> None:
    users.delete_session(conn, _token_hash(token))
    conn.commit()
