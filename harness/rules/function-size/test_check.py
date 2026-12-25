"""Tests : python -m unittest, depuis ce dossier."""

import unittest

import check
import measure
from measure import Function, Measure

PY = Function("a.py", "f")
TS = Function("a.tsx", "Page")


def biome(category, message, start, end, path="a.tsx"):
    location = {"path": path, "start": dict(zip(("line", "column"), start, strict=True))}
    location["end"] = dict(zip(("line", "column"), end, strict=True))
    return {"category": f"lint/complexity/{category}", "message": message, "location": location}


class MeasureTest(unittest.TestCase):
    def test_python_lines_and_nested_names(self):
        source = "class C:\n    def m(self):\n        def inner():\n            pass\n\n        return inner\n"
        self.assertEqual(measure.python_functions(source), [("C.m", 2, 6), ("C.m.inner", 3, 4)])

    def test_biome_names_and_physical_lines(self):
        source = "export function Page() {\n  const save = async () => {\n    a();\n  };\n"
        source += "  use(() => {\n    b();\n  });\n}"
        lines = "noExcessiveLinesPerFunction"
        diagnostics = [
            biome(lines, "x", (1, 8), (8, 2)),
            biome(lines, "x", (2, 16), (4, 4)),
            biome(lines, "x", (5, 7), (7, 4)),
            biome("noExcessiveCognitiveComplexity", "Excessive complexity of 20 detected (max: 15).", (1, 17), (1, 21)),
        ]
        found = {f.name: m for f, m in measure.parse_biome({"diagnostics": diagnostics}, {"a.tsx": source}).items()}
        self.assertEqual(found, {"Page": Measure(8, 20), "Page.save": Measure(3), "Page.(anonyme)": Measure(3)})

    def test_unknown_biome_answer_fails(self):
        report = {"diagnostics": [biome("noExcessiveCognitiveComplexity", "nouveau format", (1, 1), (1, 2))]}
        with self.assertRaises(measure.MeasureError):
            measure.parse_biome(report, {"a.tsx": "x"})

    def test_suppressions(self):
        for comment in (
            "// biome-ignore lint/complexity/noExcessiveLinesPerFunction: x",
            "// biome-ignore-all lint/complexity/noExcessiveCognitiveComplexity: x",
            "{/* biome-ignore lint: x */}",
            "// biome-ignore lint/complexity: x",
        ):
            self.assertTrue(measure.SUPPRESSION.search(comment), comment)
        self.assertIsNone(measure.SUPPRESSION.search("// biome-ignore lint/suspicious/noArrayIndexKey: x"))


class CompareTest(unittest.TestCase):
    def test_limits(self):
        self.assertEqual(check.compare({PY: Measure(50, 10), TS: Measure(50, 15)}, {}), [])
        self.assertEqual(len(check.compare({PY: Measure(51, 11), TS: Measure(51, 16)}, {})), 4)

    def test_baseline(self):
        baseline = {PY: Measure(80, 0)}
        self.assertEqual(check.compare({PY: Measure(80, 3)}, baseline), [])
        self.assertEqual(check.compare({PY: Measure(60, 3)}, baseline), [])
        self.assertIn("80 tolérées", check.compare({PY: Measure(81, 3)}, baseline)[0])
        self.assertIn("de complexité", check.compare({PY: Measure(80, 11)}, baseline)[0])
        self.assertIn("à retirer", check.compare({PY: Measure(50, 3)}, baseline)[0])
        self.assertIn("n'existe plus", check.compare({}, baseline)[0])

    def test_tighten_never_adds(self):
        measures = {PY: Measure(60, 12), TS: Measure(200, 0)}
        self.assertEqual(check.tighten(measures, {PY: Measure(80, 0)}), {PY: Measure(60, 0)})
        self.assertEqual(check.tighten(measures, {PY: Measure(55, 20)}), {PY: Measure(55, 12)})
        moved = Function("b.py", "f")
        self.assertEqual(check.tighten({moved: Measure(90, 0)}, {PY: Measure(80, 0)}), {moved: Measure(80, 0)})
        self.assertEqual(check.tighten({PY: Measure(10, 1)}, {PY: Measure(80, 20)}), {})

    def test_baseline_only_shrinks(self):
        before = {TS: Measure(100, 20)}
        moved = Function("domains/a.tsx", "Page")
        self.assertEqual(check.grown(before, {}), [])
        self.assertEqual(check.grown(before, {TS: Measure(90, 20)}), [])
        self.assertEqual(check.grown(before, {moved: Measure(100, 20)}), [])
        self.assertEqual(len(check.grown(before, {moved: Measure(101, 20)})), 1)
        self.assertEqual(len(check.grown(before, {TS: Measure(100, 21)})), 1)
        self.assertEqual(len(check.grown(before, {TS: Measure(100, 20), moved: Measure(60, 0)})), 1)

    def test_dump_round_trip(self):
        baseline = {PY: Measure(80, 0), Function("a.tsx", "Page.(anonyme)"): Measure(0, 20)}
        self.assertEqual(check.load(check.dump(baseline)), baseline)


if __name__ == "__main__":
    unittest.main()
