"""Comptes Garmin enregistrés. Les écritures sont relues par une autre connexion (`other`)."""

import pytest

from coach.ingest import garmin


class FakeGarmin:
    """Garmin Connect simulé. Les jetons changent à chaque `login`, comme après un rafraîchissement."""

    ActivityDownloadFormat = garmin.Garmin.ActivityDownloadFormat
    needs_mfa = False
    failure: Exception | None = None
    received: list[str | None] = []

    def __init__(self, email=None, password=None, return_on_mfa=False):
        self.client = self

    def login(self, tokenstore=None):
        FakeGarmin.received.append(tokenstore)
        return ("needs_mfa" if self.needs_mfa else "ok"), None

    def resume_login(self, state, code):
        if code != "123456":
            raise ValueError("code faux")

    def dumps(self):
        return f"jetons {len(FakeGarmin.received)}"

    def get_activities(self, start, limit):
        if self.failure:
            raise self.failure
        return []


@pytest.fixture(autouse=True)
def fake(monkeypatch):
    monkeypatch.setattr(garmin, "Garmin", FakeGarmin)
    monkeypatch.setattr(FakeGarmin, "needs_mfa", False)
    monkeypatch.setattr(FakeGarmin, "failure", None)
    monkeypatch.setattr(FakeGarmin, "received", [])


@pytest.fixture
def connect_garmin(conn, settings):
    return lambda user: garmin.start_login(conn, user["id"], "a@b.c", "secret", settings.secret_key)


@pytest.fixture
def sync(conn, settings):
    return lambda user: garmin.sync(conn, user["id"], settings.fit_dir, settings.secret_key)


def test_connection_is_saved_and_private(conn, other, alice, bob, connect_garmin):
    assert garmin.status(conn, alice["id"]) == {"connected": False}
    assert connect_garmin(alice) == "connected"
    status = garmin.status(other, alice["id"])
    assert status == {"connected": True, "connected_at": status["connected_at"], "last_sync_at": None,
                      "last_error": None}
    assert status["connected_at"]
    assert garmin.status(other, bob["id"]) == {"connected": False}


def test_disconnection_is_saved_and_private(conn, other, alice, bob, connect_garmin, sync):
    connect_garmin(alice)
    connect_garmin(bob)
    garmin.disconnect(conn, alice["id"])
    assert garmin.status(other, alice["id"]) == {"connected": False}
    assert garmin.status(other, bob["id"])["connected"]
    with pytest.raises(garmin.GarminError, match="non connecté"):
        sync(alice)


def test_mfa(conn, other, alice, connect_garmin, settings, monkeypatch):
    monkeypatch.setattr(FakeGarmin, "needs_mfa", True)
    assert connect_garmin(alice) == "needs_mfa"
    assert garmin.status(other, alice["id"]) == {"connected": False}
    with pytest.raises(garmin.GarminError, match="Code MFA refusé"):
        garmin.complete_mfa(conn, alice["id"], "000000", settings.secret_key)
    garmin.complete_mfa(conn, alice["id"], "123456", settings.secret_key)  # un code faux permet de réessayer
    assert garmin.status(other, alice["id"])["connected"]


def test_sync_saves_its_date_and_the_refreshed_tokens(other, alice, bob, connect_garmin, sync):
    connect_garmin(alice)
    connect_garmin(bob)
    sync(alice)
    sync(alice)
    # Chaque synchro repart des derniers jetons enregistrés, et non de ceux de la connexion.
    assert FakeGarmin.received == [None, None, "jetons 1", "jetons 3"]
    assert garmin.status(other, alice["id"])["last_sync_at"]
    assert garmin.status(other, bob["id"])["last_sync_at"] is None


@pytest.mark.parametrize("failure", [garmin.GarminError("panne"), RuntimeError("panne")])
def test_sync_error_is_saved_then_cleared(other, alice, bob, connect_garmin, sync, monkeypatch, failure):
    connect_garmin(alice)
    connect_garmin(bob)
    monkeypatch.setattr(FakeGarmin, "failure", failure)
    with pytest.raises(garmin.GarminError):
        sync(alice)
    assert "panne" in garmin.status(other, alice["id"])["last_error"]
    assert garmin.status(other, bob["id"])["last_error"] is None

    connected_at = garmin.status(other, alice["id"])["connected_at"]
    connect_garmin(alice)  # se reconnecter efface l'erreur
    assert garmin.status(other, alice["id"]) == {"connected": True, "connected_at": connected_at,
                                                 "last_sync_at": None, "last_error": None}
