"""Tests : python -m unittest, depuis ce dossier. Lance la vraie configuration sur de petits projets."""

import tempfile
import unittest
from pathlib import Path

import check

VALID = {
    "src/app/App.ts": 'import { a } from "../domains/a";\nimport { s } from "../shared/s";\nexport const x = [a, s];\n',
    "src/domains/a/index.ts": 'export { a } from "./a";\n',
    "src/domains/a/a.ts": 'import { b } from "../b";\nimport { s } from "../../shared/s";\nexport const a = [b, s];\n',
    "src/domains/b/index.ts": 'export { b, type B } from "./b";\n',
    "src/domains/b/b.ts": "export type B = number;\nexport const b: B = 1;\n",
    "src/shared/s.ts": "export const s = 1;\n",
}


class ImportTest(unittest.TestCase):
    def problems(self, changes):
        with tempfile.TemporaryDirectory() as folder:
            web = Path(folder).resolve()
            for name, content in (VALID | changes).items():
                (web / name).parent.mkdir(parents=True, exist_ok=True)
                (web / name).write_text(content)
            files = check.source_files(web)
            return check.layout_problems(files) + check.import_problems(web, files)

    def assert_rule(self, rule, changes):
        found = self.problems(changes)
        self.assertTrue(any(f"[{rule}]" in p for p in found), found)

    def test_valid(self):
        self.assertEqual(self.problems({}), [])

    def test_shared_imports_domain(self):
        self.assert_rule(
            "shared-independant", {"src/shared/s.ts": 'import { b } from "../domains/b";\nexport const s = b;\n'}
        )

    def test_domain_imports_app(self):
        self.assert_rule(
            "domaine-sans-app",
            {
                "src/domains/b/b.ts": 'import "../../app/x";\nexport type B = 1;\nexport const b = 1;\n',
                "src/app/x.ts": "export {};\n",
            },
        )

    def test_domain_internals(self):
        for statement in (
            'import { b } from "../b/b";',
            'import type { B as b } from "../b/b";',
            'const b = import("../b/b");',
        ):
            source = f"{statement}\nexport const a = 1 as unknown as typeof b;\n"
            with self.subTest(statement):
                self.assert_rule("domaine-par-sa-vitrine", {"src/domains/a/a.ts": source})

    def test_app_uses_internals(self):
        self.assert_rule("app-par-les-vitrines", {"src/app/App.ts": 'export { a } from "../domains/a/a";\n'})

    def test_cycle_even_with_types_only(self):
        source = 'import type { a } from "../a";\nexport type B = typeof a;\nexport const b = 1;\n'
        self.assert_rule("pas-de-cycle", {"src/domains/b/b.ts": source})

    def test_unresolved(self):
        self.assert_rule("import-introuvable", {"src/shared/s.ts": 'import "./absent";\nexport const s = 1;\n'})

    def test_layout(self):
        self.assertIn("src/x.ts : hors de", self.problems({"src/x.ts": "export {};\n"})[0])
        self.assertIn("src/pages/x.ts : hors de", self.problems({"src/pages/x.ts": "export {};\n"})[0])
        self.assertIn("index.ts manquant", self.problems({"src/domains/c/c.ts": "export {};\n"})[0])


if __name__ == "__main__":
    unittest.main()
