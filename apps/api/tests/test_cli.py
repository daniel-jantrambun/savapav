import dataclasses
import json
from datetime import date, timedelta

import pytest

from coach import auth, cli, service
from coach.config import load_settings
from coach.db import connect
from coach.ingest import fit_files, garmin

PASSWORD = "correct horse battery"


@pytest.fixture
def settings(tmp_path, monkeypatch):
    settings = dataclasses.replace(load_settings(), data_dir=tmp_path, db_path=tmp_path / "coach.sqlite",
                                   fit_dir=tmp_path / "fit", secret_key="phrase secrète de test")
    monkeypatch.setattr(cli, "load_settings", lambda: settings)
    monkeypatch.setattr(cli.getpass, "getpass", lambda _: PASSWORD)
    return settings


@pytest.fixture
def conn(settings):
    c = connect(settings.db_path)
    auth.create_user(c, "alice", PASSWORD)
    auth.create_user(c, "bob", PASSWORD)
    auth._failures.clear()
    yield c
    c.close()


@pytest.fixture
def run(settings, monkeypatch, capsys):
    """Lance `coach <args>` ; renvoie (code de sortie ou message d'erreur, sortie standard, sortie d'erreur)."""

    def _run(*args):
        monkeypatch.setattr("sys.argv", ["coach", *map(str, args)])
        code = 0
        try:
            cli.main()
        except SystemExit as e:
            code = e.code
        out = capsys.readouterr()
        return code, out.out, out.err

    return _run


def test_add_user_and_list(run, conn):
    assert run("add-user", "carole", "--name", "Carole", "--admin")[:2] == (0, "Compte carole créé\n")
    row = conn.execute("SELECT * FROM users WHERE username = 'carole'").fetchone()
    assert (row["display_name"], row["is_admin"]) == ("Carole", 1)
    _, out, _ = run("list-users")
    assert [line.split()[0] for line in out.splitlines()] == ["alice", "bob", "carole"]


def test_add_user_twice_fails(run, conn):
    code, out, _ = run("add-user", "alice")
    assert isinstance(code, str) and out == ""


def test_list_users_shows_garmin(run, conn):
    conn.execute("INSERT INTO garmin_accounts (user_id, tokens_encrypted, last_sync_at, last_error)"
                 " VALUES (1, x'00', NULL, NULL), (2, x'00', '2026-12-01', 'jetons expirés')")
    conn.commit()
    auth.create_user(conn, "carole", PASSWORD, "Carole")
    assert run("list-users")[1].splitlines() == [
        f"{'alice':<16} {'alice':<20} Garmin : dernière synchro jamais ",
        f"{'bob':<16} {'bob':<20} Garmin : dernière synchro 2026-12-01 jetons expirés",
        f"{'carole':<16} {'Carole':<20}  ",
    ]


def test_add_user_password_mismatch(run, conn, monkeypatch):
    answers = iter([PASSWORD, "autre"])
    monkeypatch.setattr(cli.getpass, "getpass", lambda _: next(answers))
    assert run("add-user", "carole")[0] == "Les mots de passe ne correspondent pas"


def test_set_password(run, conn, monkeypatch):
    monkeypatch.setattr(cli.getpass, "getpass", lambda _: "un nouveau mot de passe")
    assert run("set-password", "alice")[0] == 0
    assert auth.authenticate(conn, "alice", "un nouveau mot de passe")
    assert run("set-password", "inconnu")[0].startswith("Échec")


def test_unknown_user(run, conn):
    assert run("analyze", "--user", "inconnu")[0] == "Utilisateur inconnu : inconnu"


def test_import_and_reimport(run, conn, settings, tmp_path, monkeypatch):
    calls = []
    monkeypatch.setattr(fit_files, "import_directory", lambda _, user_id, path: calls.append((user_id, path)) or (3, 1))
    assert run("import-fit", "--user", "bob", tmp_path)[1] == "3 activités importées, 1 fichiers ignorés\n"
    assert run("reimport", "--user", "bob")[1] == "3 activités relues, 1 fichiers ignorés\n"
    assert calls == [(2, tmp_path), (2, settings.fit_dir / "2")]


@pytest.fixture
def syncs(conn, monkeypatch):
    """Synchro simulée : alice et bob ont un compte Garmin, celui d'alice est en erreur."""
    calls = []

    def sync(_, user_id, fit_dir, secret_key, limit, full=False):
        calls.append((user_id, limit, full))
        if user_id == 1:
            raise garmin.GarminError("jetons expirés")
        return 2, 0

    for user_id in (1, 2):
        conn.execute("INSERT INTO garmin_accounts (user_id, tokens_encrypted) VALUES (?, 'x')", (user_id,))
    conn.commit()
    monkeypatch.setattr(garmin, "sync", sync)
    return calls


def test_sync_all_continues_after_an_error(run, syncs):
    code, out, err = run("sync-garmin", "--all")
    assert code == 1  # signalé au planificateur de tâches du NAS
    assert out == "utilisateur 2 : 2 activités importées, 0 ignorées\n"
    assert err == "utilisateur 1 : jetons expirés\n"
    assert syncs == [(1, 50, False), (2, 50, False)]


def test_sync_one_user(run, syncs):
    assert run("sync-garmin", "--user", "bob", "--limit", 5, "--full")[0] == 0
    assert syncs == [(2, 5, True)]


def test_sync_requires_user_or_all(run, conn):
    assert run("sync-garmin")[0] == 2


@pytest.mark.parametrize(("result", "code"), [("OK (HTTP 200)", 0), ("ÉCHEC : timeout", 1)])
def test_garmin_check(run, conn, monkeypatch, result, code):
    monkeypatch.setattr(garmin, "check_connectivity", lambda: [("connect.garmin.com", result)])
    assert run("garmin-check")[:2] == (code, f"{'connect.garmin.com':<24} {result}\n")


def test_plan_then_narrate(run, conn, monkeypatch):
    race = date.today() + timedelta(weeks=14)
    code, out, _ = run("plan", "--user", "alice", "--distance", 10, "--target", "50:00", "--race-date", race,
                       "--runs", 3)
    assert code == 0 and out.startswith("S 1 ") and out.endswith("Plan #1 enregistré\n")
    goal = service.get_plan(conn, 1, 1)["goal"]
    assert (goal["target_time_s"], goal["runs_per_week"]) == (3000, 3)

    monkeypatch.setattr(service, "narrate_week", lambda *_, **__: "Texte")
    _, out, _ = run("narrate", "--user", "alice", 1, "--week", 0, "--week", 1)
    assert json.loads(out[:out.rindex("]") + 1]) == ["Texte", "Texte"]
    assert out.endswith("2 semaine(s) rédigée(s)\n")


def test_block(run, conn):
    code, out, _ = run("block", "--user", "alice", "--run", "endurance", "--sessions", 3)
    assert code == 0 and out.startswith("S1 ") and out.endswith("Bloc #1 enregistré (plan 1)\n")
    assert service.get_plan(conn, 1, 1)["preferences"] == {"focus": {"run": "endurance"}, "sessions_per_week": 3}


def test_block_without_sport(run, conn):
    assert isinstance(run("block", "--user", "alice")[0], str)


def test_analyze_and_performance(run, conn):
    assert isinstance(json.loads(run("analyze", "--user", "alice")[1]), dict | list)
    _, out, err = run("performance", "--user", "alice")
    assert "curve" not in json.loads(out) and err == "0 course(s) analysée(s)\n"
