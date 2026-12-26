"""Les types de `coach.rows` correspondent au schéma réel : mypy ne vérifie pas le SQL."""

import inspect
from typing import get_type_hints, is_typeddict

import pytest

from coach import rows
from coach.repositories import plans

# Types qui décrivent une table entière, lus avec `SELECT *`.
TABLES = {"plans": rows.PlanRow}
# Types d'une requête à colonnes choisies : comparés à une vraie ligne.
QUERIES = {rows.PlanSummaryRow: lambda conn, user_id: plans.summaries(conn, user_id)[0]}

SQL_TYPES = {"INTEGER": int, "REAL": float, "TEXT": str, "BLOB": bytes}


def test_every_row_type_is_checked():
    declared = {t for _, t in inspect.getmembers(rows, is_typeddict)}
    assert declared == {*TABLES.values(), *QUERIES}


@pytest.mark.parametrize("table", TABLES)
def test_table_row(conn, table):
    expected = {}
    for column in conn.execute(f"PRAGMA table_info({table})"):
        kind = SQL_TYPES[column["type"]]
        expected[column["name"]] = kind if column["notnull"] or column["pk"] else kind | None
    assert get_type_hints(TABLES[table]) == expected


@pytest.mark.parametrize("row_type", QUERIES)
def test_query_row(conn, alice, row_type):
    plans.insert(conn, alice["id"], "{}", "{}")
    row = QUERIES[row_type](conn, alice["id"])
    hints = get_type_hints(row_type)
    assert row.keys() == hints.keys()
    assert all(isinstance(value, hints[key]) for key, value in row.items())
