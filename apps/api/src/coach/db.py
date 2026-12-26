import sqlite3
import threading
from collections.abc import Iterator
from contextlib import contextmanager
from pathlib import Path

from yoyo import get_backend, read_migrations
from yoyo.backends import DatabaseBackend
from yoyo.migrations import MigrationList

MIGRATIONS_DIR = Path(__file__).parent / "migrations"
_migration_lock = threading.Lock()
_migrated_paths: set[str] = set()


# Migrations (par rang) reconnaissables à la colonne qu'elles ajoutent.
REFLECTED_COLUMNS = (
    (1, "users", "is_admin"),
    (2, "activities", "sub_sport"),
    (3, "activities", "hidden"),
    (4, "activities", "efforts_version"),
)


def _columns(conn: sqlite3.Connection, table: str) -> set[str]:
    """Colonnes d'une table, aucune si elle n'existe pas."""
    return {row[1] for row in conn.execute(f"PRAGMA table_info({table})")}


def _inspect(db_path: Path) -> tuple[bool, dict[str, set[str]]]:
    """Avant toute migration : la base date-t-elle d'avant yoyo (5 premières migrations déjà faites, sans
    historique), et quelles colonnes a-t-elle déjà ?"""
    if not db_path.exists():
        return False, {}
    with sqlite3.connect(db_path) as conn:
        columns = {table: _columns(conn, table) for table in ("users", "activities")}
        version = conn.execute("PRAGMA user_version").fetchone()[0]
        legacy = bool(columns["users"]) and not _columns(conn, "_yoyo_migration") and version >= 5
    return legacy, columns


def _mark_reflected(backend: DatabaseBackend, migrations: MigrationList, columns: dict[str, set[str]]) -> None:
    """D'anciennes bases ont reçu des colonnes sans que l'historique le note : marquer ces migrations comme faites."""
    pending = list(backend.to_apply(migrations))
    for index, table, column in REFLECTED_COLUMNS:
        if index < len(migrations) and column in columns.get(table, set()) and migrations[index] in pending:
            backend.mark_migrations([migrations[index]])


def _apply_migrations(db_path: Path) -> None:
    key = str(db_path.resolve())
    with _migration_lock:
        if key in _migrated_paths:
            return
        migrations = read_migrations(str(MIGRATIONS_DIR))
        legacy, columns = _inspect(db_path)
        backend = get_backend(f"sqlite:///{key}")
        with backend.lock():
            if legacy:
                backend.mark_migrations(migrations[:5])
            else:
                _mark_reflected(backend, migrations, columns)
            backend.apply_migrations(backend.to_apply(migrations))
        _migrated_paths.add(key)


def connect(db_path: Path) -> sqlite3.Connection:
    db_path.parent.mkdir(parents=True, exist_ok=True)
    _apply_migrations(db_path)
    conn = sqlite3.connect(db_path, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    conn.execute("PRAGMA journal_mode = WAL")
    conn.execute("PRAGMA busy_timeout = 5000")
    return conn


@contextmanager
def exclusive_transaction(conn: sqlite3.Connection) -> Iterator[None]:
    """Verrouille la base en écriture dès le début : ce qui est lu dedans reste vrai au moment d'écrire.
    Valide à la sortie, annule tout en cas d'exception."""
    conn.execute("BEGIN IMMEDIATE")
    try:
        yield
    except BaseException:
        conn.rollback()
        raise
    conn.commit()
