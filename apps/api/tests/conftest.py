"""Fixtures communes : une base temporaire avec deux comptes."""

import dataclasses

import pytest

from coach import auth
from coach.config import load_settings
from coach.db import connect

PASSWORD = "correct horse battery"


@pytest.fixture
def settings(tmp_path):
    return dataclasses.replace(load_settings(), data_dir=tmp_path, db_path=tmp_path / "coach.sqlite",
                               fit_dir=tmp_path / "fit", secret_key="phrase secrète de test")


@pytest.fixture
def conn(settings):
    c = connect(settings.db_path)
    auth.create_user(c, "alice", PASSWORD)
    auth.create_user(c, "bob", PASSWORD)
    auth._failures.clear()
    yield c
    c.close()


@pytest.fixture
def other(conn, settings):
    """Deuxième connexion à la même base : elle ne voit que ce qui a été validé (`commit`)."""
    c = connect(settings.db_path)
    yield c
    c.close()


@pytest.fixture
def alice(conn):
    return auth.authenticate(conn, "alice", PASSWORD)


@pytest.fixture
def bob(conn):
    return auth.authenticate(conn, "bob", PASSWORD)
