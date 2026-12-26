"""Tests : python -m unittest, depuis ce dossier."""

import tempfile
import unittest
from pathlib import Path

import check

GET = "def get(conn, user_id, plan_id):\n    return conn.execute('SELECT 1', (user_id, plan_id)).fetchone()\n"


class PythonSqlTest(unittest.TestCase):
    def run_check(self, files, exceptions=()):
        with tempfile.TemporaryDirectory() as folder:
            source = Path(folder)
            for name, content in files.items():
                (source / name).parent.mkdir(parents=True, exist_ok=True)
                (source / name).write_text(content)
            return check.check(source, set(exceptions))

    def assert_repository_problem(self, code, expected, name="plans.py"):
        problems, _ = self.run_check({f"repositories/{name}": code})
        self.assertEqual(len(problems), 1, problems)
        self.assertIn(expected, problems[0])

    def test_sql_in_allowed_places(self):
        files = {"repositories/plans.py": GET, "db.py": "conn.execute('PRAGMA x')", "migrations/1.py": "c.execute('x')"}
        self.assertEqual(self.run_check(files), ([], {}))

    def test_sql_elsewhere(self):
        for call in ("execute", "executemany", "executescript"):
            _, misplaced = self.run_check({"service.py": f"def f(conn):\n    conn.{call}('x')\n"})
            self.assertEqual(misplaced, {"service.py": [2]})
            self.assertIn("lignes 2", check.compare(misplaced, {})[0])

    def test_commit_is_allowed_outside_repositories(self):
        self.assertEqual(self.run_check({"service.py": "def f(conn):\n    conn.commit()\n"}), ([], {}))

    def test_transaction_in_repository(self):
        for line in ("conn.commit()", "conn.rollback()"):
            self.assert_repository_problem(f"{GET}    {line}\n", "pas de commit")
        code = "def f(conn, user_id):\n    with conn:\n        conn.execute('x', (user_id,))\n"
        self.assert_repository_problem(code, "pas de commit")

    def test_user_id_missing_or_unused(self):
        self.assert_repository_problem("def f(conn):\n    conn.execute('x')\n", "doit recevoir user_id")
        self.assert_repository_problem("def f(conn, user_id):\n    conn.execute('x')\n", "doit recevoir user_id")

    def test_user_id_exceptions(self):
        code = "def user_ids(conn):\n    return conn.execute('x')\n"
        self.assertEqual(self.run_check({"repositories/users.py": code})[0], [])
        self.assertEqual(self.run_check({"repositories/garmin.py": code}, ["garmin.user_ids"])[0], [])
        self.assertEqual(len(self.run_check({"repositories/garmin.py": code}, ["plans.user_ids"])[0]), 1)

    def test_baseline_only_shrinks(self):
        misplaced = {"a.py": [1, 2], "b.py": [1]}
        self.assertEqual(check.compare(misplaced, {"a.py": 2, "b.py": 1}), [])
        self.assertEqual(len(check.compare(misplaced, {"a.py": 3, "b.py": 1})), 1)  # à abaisser
        self.assertEqual(check.tighten(misplaced, {"a.py": 5, "c.py": 1}), {"a.py": 2})
        self.assertEqual(len(check.grown({"a.py": 2}, {"a.py": 3, "b.py": 1})), 2)
        self.assertEqual(check.load(check.dump({"a.py": 2})), {"a.py": 2})


if __name__ == "__main__":
    unittest.main()
