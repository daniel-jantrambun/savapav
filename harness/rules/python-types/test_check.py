"""Tests : python -m unittest, depuis ce dossier. Lance la vraie configuration sur de petits fichiers."""

import os
import subprocess
import tempfile
import unittest
from pathlib import Path

HERE = Path(__file__).resolve().parent
VENV_BIN = HERE.parents[2] / "apps/api/.venv/bin"


class TypesTest(unittest.TestCase):
    def check(self, code):
        with tempfile.TemporaryDirectory() as folder:
            file = Path(folder).resolve() / "exemple.py"
            file.write_text(code)
            env = {**os.environ, "PATH": f"{VENV_BIN}{os.pathsep}{os.environ['PATH']}", "MYPY_CACHE_DIR": folder}
            return subprocess.run([HERE / "check.sh", file], env=env, capture_output=True, text=True, check=False)

    def assert_refused(self, code, error):
        result = self.check(code)
        self.assertEqual(result.returncode, 1, result.stdout + result.stderr)
        self.assertIn(error, result.stdout)

    def test_valid_code_passes(self):
        result = self.check("def double(x: int) -> int:\n    return x * 2\n")
        self.assertEqual(result.returncode, 0, result.stdout + result.stderr)

    def test_wrong_argument(self):
        self.assert_refused("def double(x: int) -> int:\n    return x * 2\n\n\ndouble('a')\n", "[arg-type]")

    def test_possible_none(self):
        self.assert_refused("def name(user: dict | None):\n    return user['name']\n", "[index]")

    def test_body_of_unannotated_function(self):
        self.assert_refused("def total(conn):\n    n: int = 'a'\n    return n\n", "[assignment]")

    def test_unknown_row_key(self):
        code = (
            "from typing import TypedDict\n\n\nclass Row(TypedDict):\n    id: int\n\n\n"
            "def category(row: Row):\n    return row['category']\n"
        )
        self.assert_refused(code, "[typeddict-item]")

    def test_unnecessary_ignore(self):
        self.assert_refused("x: int = 1  # type: ignore\n", "[unused-ignore]")


if __name__ == "__main__":
    unittest.main()
