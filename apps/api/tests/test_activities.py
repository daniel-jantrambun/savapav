"""Activités et meilleurs efforts enregistrés. Les écritures sont relues par une autre connexion (`other`)."""

from datetime import date, timedelta

import pytest
from conftest import add_activity
from fastapi.testclient import TestClient

from coach import efforts, service
from coach.api import create_app
from coach.ingest import fit_files

TODAY = date(2026, 12, 26)


def ids(rows):
    return [r["id"] for r in rows]


def test_hiding_is_saved_and_private(conn, other, alice, bob):
    add_activity(conn, alice, "a")
    assert service.set_hidden(conn, bob["id"], "a", True) is False
    assert service.set_hidden(conn, alice["id"], "a", True) is True
    assert service.activity_detail(other, alice, "a")["hidden"] is True
    assert service.activities_with_category(other, alice["id"]) == []


def test_deletion_is_saved_and_private(conn, other, alice, bob):
    add_activity(conn, alice, "a")
    add_activity(conn, bob, "b")
    assert service.delete_activities(conn, alice["id"]) == 1
    assert service.activities_with_category(other, alice["id"]) == []
    assert ids(service.activities_with_category(other, bob["id"])) == ["b"]


def test_multisport_groups_are_private(conn, alice, bob):
    for user in (alice, bob):  # le même fichier, une seule discipline chacun : pas un multisport
        add_activity(conn, user, f"{user['username']}:1", file_path="/fit/x.fit")
    assert service.multisport_groups(conn, alice["id"]) == {}
    add_activity(conn, alice, "alice:2", file_path="/fit/x.fit", sport="cycling",
                 start_time="2026-12-01T09:00:00+00:00")
    assert set(service.multisport_groups(conn, alice["id"])) == {"alice:1", "alice:2"}
    assert service.multisport_groups(conn, bob["id"]) == {}


def test_first_days(conn, alice, bob):
    add_activity(conn, alice, "a", start_time="2026-03-02T07:00:00+00:00")
    add_activity(conn, alice, "b", start_time="2026-02-01T07:00:00+00:00")
    add_activity(conn, alice, "c", start_time="2026-05-01T07:00:00+00:00", sport="cycling")
    add_activity(conn, bob, "d", start_time="2020-01-01T07:00:00+00:00")
    service.set_hidden(conn, alice["id"], "b", True)
    assert service.first_days(conn, alice["id"]) == {"run": date(2026, 3, 2), "bike": date(2026, 5, 1)}
    assert service.first_days(conn, alice["id"], hidden=True)["run"] == date(2026, 2, 1)


def test_predictor_is_recomputed_when_data_changes(conn, alice):
    service._predictors.clear()
    add_activity(conn, alice, "a")
    first = service.predictor(conn, alice, TODAY)
    assert service.predictor(conn, alice, TODAY) is first
    service.set_hidden(conn, alice["id"], "a", True)
    second = service.predictor(conn, alice, TODAY)
    assert second is not first
    efforts.scan_pending(conn, alice["id"])
    assert service.predictor(conn, alice, TODAY) is not second


@pytest.fixture
def scannable(conn, alice, monkeypatch):
    """Trois courses, dont le FIT donne un effort de 5 km."""
    for i in range(3):
        add_activity(conn, alice, f"r{i}", file_path=f"/fit/{i}.fit")
    monkeypatch.setattr(efforts, "archive_reader", lambda: lambda location: location.encode())
    monkeypatch.setattr(efforts, "parse_fit_streams", lambda data: data)
    monkeypatch.setattr(efforts, "_session_window", lambda parsed, start: (None, [], None))
    monkeypatch.setattr(efforts, "best_efforts", lambda records: {5000.0: {"duration_s": 1500.0, "avg_hr": 160}})


def test_scan_saves_efforts(conn, other, alice, bob, scannable):
    assert efforts.scan_pending(conn, bob["id"]) == 0
    assert efforts.scan_pending(conn, alice["id"]) == 3
    assert efforts.pending(other, alice["id"]) == []
    saved = other.execute("SELECT activity_id, distance_m, duration_s, avg_hr FROM best_efforts ORDER BY 1").fetchall()
    assert [tuple(r) for r in saved] == [(f"r{i}", 5000.0, 1500.0, 160) for i in range(3)]

    # Une nouvelle analyse remplace les efforts, sans doublon ; un autre compte n'est pas touché.
    efforts.reset(conn, bob["id"])
    assert efforts.pending(other, alice["id"]) == []
    efforts.reset(conn, alice["id"])
    assert len(efforts.pending(other, alice["id"])) == 3
    assert efforts.scan_pending(conn, alice["id"]) == 3
    assert other.execute("SELECT COUNT(*) FROM best_efforts").fetchone()[0] == 3


def test_interrupted_scan_keeps_finished_batches(conn, other, alice, scannable, monkeypatch):
    monkeypatch.setattr(efforts, "COMMIT_EVERY", 1)

    def session_window(parsed, start):
        if parsed == b"/fit/2.fit":
            raise RuntimeError("arrêt")
        return None, [], None

    monkeypatch.setattr(efforts, "_session_window", session_window)
    with pytest.raises(RuntimeError):
        efforts.scan_pending(conn, alice["id"])
    assert ids(efforts.pending(other, alice["id"])) == ["r2"]


def test_import_is_saved_in_batches(conn, other, alice, tmp_path, monkeypatch):
    monkeypatch.setattr(fit_files, "COMMIT_EVERY", 2)

    def payloads(root, known):
        yield "/fit/1.fit", b"1"
        yield "/fit/2.fit", b"2"  # valide le premier fichier
        raise OSError("disque")

    activity = {"sport": "running", "start_time": "2026-12-01T07:00:00+00:00", "duration_s": 60}
    monkeypatch.setattr(fit_files, "iter_fit_payloads", payloads)
    monkeypatch.setattr(fit_files, "parse_fit", lambda payload: [(0, dict(activity))])
    with pytest.raises(OSError):
        fit_files.import_directory(conn, alice["id"], tmp_path)
    assert [a["file_path"] for a in service.activities_with_category(other, alice["id"])] == ["/fit/1.fit"]
    conn.rollback()

    monkeypatch.setattr(fit_files, "iter_fit_payloads", lambda root, known: iter([("/fit/3.fit", b"3")]))
    assert fit_files.import_directory(conn, alice["id"], tmp_path) == (1, 0)
    assert len(service.activities_with_category(other, alice["id"])) == 2


@pytest.fixture
def client(settings, conn):
    client = TestClient(create_app(settings))
    client.post("/api/login", json={"username": "alice", "password": "correct horse battery"})
    return client


def test_category_limit_counts_only_that_category(client, conn, alice):
    today = date.today()
    for i in range(4):
        day = today - timedelta(days=i + 1)
        add_activity(conn, alice, f"run{i}", start_time=f"{day}T07:00:00+00:00")
        add_activity(conn, alice, f"bike{i}", start_time=f"{day}T06:00:00+00:00", sport="cycling")
    rows = client.get("/api/activities/category?category=bike&limit=3").json()
    assert ids(rows) == ["bike0", "bike1", "bike2"]


def test_category_is_required(client):
    assert client.get("/api/activities/category").status_code == 422
    assert client.get("/api/activities/category?category=run").json() == []
