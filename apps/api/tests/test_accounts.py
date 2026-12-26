"""Comptes et sessions enregistrés. Les écritures sont relues par une autre connexion (`other`)."""

import threading
from datetime import UTC, datetime, timedelta

import pytest
from conftest import PASSWORD, add_activity

from coach import auth, service
from coach.db import connect

NEW_PASSWORD = "un autre secret"


def usernames(conn) -> list[str]:
    return [u["username"] for u in auth.list_users(conn)]


def test_two_simultaneous_setups_create_one_admin(settings):
    connect(settings.db_path).close()  # migrations déjà passées : seule la création est en concurrence
    start, results = threading.Barrier(2), []

    def setup(name):
        conn = connect(settings.db_path)
        start.wait()
        try:
            results.append(auth.create_first_admin(conn, name, PASSWORD))
        except auth.AccountError as e:
            results.append(str(e))
        finally:
            conn.close()

    threads = [threading.Thread(target=setup, args=(name,)) for name in ("papa", "maman")]
    for t in threads:
        t.start()
    for t in threads:
        t.join()
    assert sorted(results, key=str) == [1, "L'application est déjà initialisée"]
    conn = connect(settings.db_path)
    assert [u["is_admin"] for u in auth.list_users(conn)] == [True]
    conn.close()


def test_failed_setup_releases_the_database(settings):
    first, second = connect(settings.db_path), connect(settings.db_path)
    second.execute("PRAGMA busy_timeout = 0")
    with pytest.raises(ValueError):
        auth.create_first_admin(first, "papa", "court")
    auth.create_first_admin(second, "maman", PASSWORD)  # échouerait si la base restait verrouillée
    assert usernames(first) == ["maman"]
    first.close()
    second.close()


def test_created_account_is_saved(conn, other):
    user_id = auth.create_user(conn, "Zoe", PASSWORD, "Zoé", is_admin=True)
    saved = auth.user_for_id(other, user_id)
    assert (saved["username"], saved["display_name"], bool(saved["is_admin"])) == ("Zoe", "Zoé", True)
    assert auth.authenticate(other, "zoe", PASSWORD)["id"] == user_id  # sans tenir compte de la casse
    with pytest.raises(auth.AccountError):
        auth.create_user(conn, "ZOE", PASSWORD)


def test_list_users_counts_each_account(conn, alice, bob):
    add_activity(conn, alice, "a")
    add_activity(conn, alice, "b")
    conn.execute("INSERT INTO garmin_accounts (user_id, tokens_encrypted, last_error) VALUES (?, x'00', 'panne')",
                 (bob["id"],))
    rows = {u.pop("username"): u for u in auth.list_users(conn)}
    assert list(rows) == ["alice", "bob"]
    assert rows["alice"] == {"id": alice["id"], "display_name": "alice", "is_admin": False,
                             "created_at": alice["created_at"], "garmin_connected": False, "last_sync_at": None,
                             "garmin_error": None, "activities": 2, "plans": 0}
    assert (rows["bob"]["garmin_connected"], rows["bob"]["garmin_error"], rows["bob"]["activities"]) == (
        True, "panne", 0)


def test_deleted_account_is_saved(conn, other, alice, bob):
    token = auth.create_session(conn, alice["id"])
    auth.delete_user(conn, alice["id"], acting_user_id=bob["id"])
    assert usernames(other) == ["bob"]
    assert auth.user_for_session(other, token) is None
    with pytest.raises(KeyError):
        auth.delete_user(conn, alice["id"], acting_user_id=bob["id"])


@pytest.mark.parametrize("change", [
    lambda conn, user: auth.set_password(conn, "ALICE", NEW_PASSWORD),
    lambda conn, user: auth.set_password_for_id(conn, user["id"], NEW_PASSWORD),
])
def test_password_change_closes_only_own_sessions(conn, other, alice, bob, change):
    token, bob_token = auth.create_session(conn, alice["id"]), auth.create_session(conn, bob["id"])
    change(conn, alice)
    assert auth.authenticate(other, "alice", PASSWORD) is None
    assert auth.authenticate(other, "alice", NEW_PASSWORD)["id"] == alice["id"]
    assert auth.authenticate(other, "bob", PASSWORD) is not None
    assert auth.user_for_session(other, token) is None
    assert auth.user_for_session(other, bob_token)["id"] == bob["id"]


def test_password_change_errors(conn, alice):
    with pytest.raises(KeyError):
        auth.set_password(conn, "inconnu", NEW_PASSWORD)
    with pytest.raises(KeyError):
        auth.set_password_for_id(conn, 999, "court")  # compte inconnu : signalé avant le mot de passe
    for change in (auth.set_password, auth.set_password_for_id):
        with pytest.raises(ValueError):
            change(conn, alice["username" if change is auth.set_password else "id"], "court")


def test_sessions_are_saved_and_expire(conn, other, alice, bob):
    expired, token = auth.create_session(conn, alice["id"]), auth.create_session(conn, alice["id"])
    past = (datetime.now(UTC) - timedelta(minutes=1)).isoformat()
    conn.execute("UPDATE sessions SET expires_at = ? WHERE token_hash = ?", (past, auth._token_hash(expired)))
    conn.commit()
    assert auth.user_for_session(other, expired) is None
    assert auth.user_for_session(other, token)["username"] == "alice"

    bob_token = auth.create_session(conn, bob["id"])  # fait aussi le ménage des sessions expirées
    assert other.execute("SELECT COUNT(*) FROM sessions").fetchone()[0] == 2
    auth.delete_session(conn, token)
    assert auth.user_for_session(other, token) is None
    assert auth.user_for_session(other, bob_token)["id"] == bob["id"]


def test_profile_is_saved_and_private(conn, other, alice, bob):
    service.update_profile(conn, alice["id"], display_name="Alice", hr_rest=None, hr_max=190)
    service.update_profile(conn, alice["id"], hr_rest=45)
    service.update_profile(conn, alice["id"])
    saved = auth.user_for_id(other, alice["id"])
    assert (saved["display_name"], saved["hr_rest"], saved["hr_max"]) == ("Alice", 45, 190)
    assert dict(auth.user_for_id(other, bob["id"])) == dict(bob)


def test_api_key_is_saved_and_private(conn, other, alice, bob):
    key = service.regenerate_api_key(conn, alice["id"])
    assert auth.user_for_api_key(other, key)["id"] == alice["id"]
    assert auth.user_for_id(other, bob["id"])["api_key"] is None
    assert auth.user_for_api_key(other, "") is None
