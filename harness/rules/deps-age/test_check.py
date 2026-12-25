"""Tests sans réseau : python -m unittest, depuis ce dossier."""

import json
import unittest
from datetime import UTC, datetime, timedelta
from unittest import mock

import check
from check import Package

NOW = datetime(2026, 12, 25, tzinfo=UTC)


class ParseTest(unittest.TestCase):
    def test_npm(self):
        lock = {
            "": {"version": "0.1.0"},
            "node_modules/@scope/a": {"version": "1.0.0", "resolved": "https://registry.npmjs.org/@scope/a/-/a-1.0.0.tgz"},
            "node_modules/a/node_modules/b": {"version": "2.0.0"},
            "node_modules/alias": {"name": "vrai", "version": "3.0.0"},
            "node_modules/git": {"version": "1.0.0", "resolved": "git+ssh://git@github.com/x/git.git#abc"},
            "node_modules/local": {"resolved": "packages/local", "link": True},
            "node_modules/a/node_modules/c": {"version": "1.0.0", "inBundle": True},
        }
        found = {(p.name, p.version, bool(p.foreign)) for p in check.parse_npm(json.dumps({"packages": lock}))}
        self.assertEqual(
            found,
            {("@scope/a", "1.0.0", False), ("b", "2.0.0", False), ("vrai", "3.0.0", False), ("git", "1.0.0", True)},
        )

    def test_uv(self):
        lock = """
            [[package]]
            name = "savapav"
            version = "0.1.0"
            source = { editable = "." }
            [[package]]
            name = "a"
            version = "1.0"
            source = { registry = "https://pypi.org/simple" }
            sdist = { url = "u", hash = "sha256:s" }
            wheels = [{ url = "u", hash = "sha256:w" }]
            [[package]]
            name = "b"
            version = "2.0"
            source = { git = "https://example.org/b" }
        """
        packages = {p.name: p for p in check.parse_uv(lock)}
        self.assertEqual(packages.keys(), {"a", "b"})
        self.assertEqual(packages["a"].hashes, {"s", "w"})
        self.assertTrue(packages["b"].foreign)


class AddedTest(unittest.TestCase):
    def test_only_new_versions_and_new_files(self):
        old = Package("pypi", "a", "1", frozenset({"x"}))
        self.assertEqual(check.added({old}, {old}), [])
        self.assertEqual(check.added({old}, set()), [])
        self.assertEqual(check.added({old}, {old._replace(version="2")}), [old._replace(version="2")])
        self.assertEqual(
            check.added({old}, {old._replace(hashes=frozenset({"x", "y"}))}), [old._replace(hashes=frozenset({"y"}))]
        )


class ProblemTest(unittest.TestCase):
    package = Package("npm", "a", "1.0.0")

    def check_age(self, age):
        with mock.patch.object(check, "published", return_value=NOW - age):
            return check.problem(self.package, NOW)

    def test_age_limit(self):
        self.assertIn("acceptée à partir du 2027-01-03", self.check_age(timedelta(days=1)))
        self.assertIsNotNone(self.check_age(timedelta(days=9, hours=23)))
        self.assertIsNone(self.check_age(timedelta(days=10)))

    def test_unreachable_registry_and_unknown_version_fail(self):
        with mock.patch.object(check, "published", side_effect=ConnectionError("injoignable")):
            self.assertIn("injoignable", check.problem(self.package, NOW))
        with mock.patch.object(check, "published", return_value=None):
            self.assertIn("introuvable", check.problem(self.package, NOW))

    def test_pypi_uses_latest_locked_file(self):
        files = {"old": "2026-01-01T00:00:00Z", "new": "2026-12-24T00:00:00Z"}
        document = {"urls": [{"digests": {"sha256": h}, "upload_time_iso_8601": d} for h, d in files.items()]}
        package = Package("pypi", "a", "1", frozenset({"old"}))
        self.assertEqual(check.published_pypi(package, document).month, 1)
        self.assertEqual(check.published_pypi(package._replace(hashes=frozenset(files)), document).month, 12)
        self.assertIsNone(check.published_pypi(package._replace(hashes=frozenset({"inconnu"})), document))


class ExceptionsTest(unittest.TestCase):
    entry = '[[exception]]\necosystem = "npm"\nname = "a"\nversion = "1"\nreason = "CVE"\nexpires = {}\n'

    def test_expiry(self):
        self.assertEqual(check.active_exceptions(self.entry.format("2026-12-25"), NOW), {("npm", "a", "1")})
        self.assertEqual(check.active_exceptions(self.entry.format("2026-12-24"), NOW), set())

    def test_missing_field(self):
        with self.assertRaises(ValueError):
            check.active_exceptions('[[exception]]\nname = "a"\n', NOW)


if __name__ == "__main__":
    unittest.main()
