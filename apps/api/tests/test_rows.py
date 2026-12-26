"""Les types de `coach.rows` correspondent au schéma réel : mypy ne vérifie pas le SQL."""

import inspect
from typing import get_type_hints, is_typeddict

import pytest
from conftest import add_activity

from coach import rows
from coach.repositories import activities, garmin, plans, users

# Types qui décrivent une table entière, lus avec `SELECT *`.
TABLES = {"plans": rows.PlanRow, "activities": rows.ActivityRow, "users": rows.UserRow}
# Colonnes `0`/`1` que le repository convertit en `bool`.
BOOLEANS = {("activities", "hidden"), ("users", "is_admin")}
# Types d'une requête à colonnes choisies : comparés à une vraie ligne.
QUERIES = {
    rows.PlanSummaryRow: lambda conn, user_id: plans.summaries(conn, user_id)[0],
    rows.ActivityFileRow: lambda conn, user_id: activities.sharing_a_file(conn, user_id)[0],
    rows.FirstActivityRow: lambda conn, user_id: activities.first_by_sport(conn, user_id, hidden=False)[0],
    rows.EffortRow: lambda conn, user_id: activities.efforts(conn, user_id, hidden=False)[0],
    rows.UserSummaryRow: lambda conn, user_id: users.summaries(conn)[0],
    rows.GarminStatusRow: lambda conn, user_id: garmin.status(conn, user_id),
}

SQL_TYPES = {"INTEGER": int, "REAL": float, "TEXT": str, "BLOB": bytes}


def test_every_row_type_is_checked():
    declared = {t for _, t in inspect.getmembers(rows, is_typeddict)}
    assert declared == {*TABLES.values(), *QUERIES}


@pytest.mark.parametrize("table", TABLES)
def test_table_row(conn, table):
    expected = {}
    for column in conn.execute(f"PRAGMA table_info({table})"):
        kind = bool if (table, column["name"]) in BOOLEANS else SQL_TYPES[column["type"]]
        expected[column["name"]] = kind if column["notnull"] or column["pk"] else kind | None
    assert get_type_hints(TABLES[table]) == expected


@pytest.mark.parametrize("row_type", QUERIES)
def test_query_row(conn, alice, row_type):
    plans.insert(conn, alice["id"], "{}", "{}")
    garmin.save_tokens(conn, alice["id"], b"x")
    for id_ in ("a", "b"):
        add_activity(conn, alice, id_, file_path="/fit/x.fit")
    activities.replace_efforts(conn, alice["id"], "a", {5000.0: {"duration_s": 1500.0, "avg_hr": 160}}, version=1)
    row = QUERIES[row_type](conn, alice["id"])
    hints = get_type_hints(row_type)
    assert row.keys() == hints.keys()
    assert all(isinstance(value, hints[key]) for key, value in row.items())


def test_booleans_are_converted(conn, alice):
    add_activity(conn, alice, "a")
    read = [activities.get(conn, alice["id"], "a"), *activities.find(conn, alice["id"]),
            *activities.without_efforts(conn, alice["id"], version=1)]
    assert [row["hidden"] for row in read] == [False] * 3 and all(type(row["hidden"]) is bool for row in read)
    assert alice["is_admin"] is False
