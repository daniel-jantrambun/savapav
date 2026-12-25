"""Mesure les fonctions du dépôt : lignes réelles (de la signature à la fin, tout compris) et complexité.

Python : `ast` pour les lignes, ruff C901 pour la complexité. TypeScript : Biome délimite les fonctions et mesure la
complexité cognitive ; son propre compte de lignes n'est pas utilisé, il ignore une grande partie du JSX.
"""

import ast
import json
import re
import subprocess
from pathlib import Path
from typing import NamedTuple

RULE = Path(__file__).resolve().parent
ROOT = RULE.parents[2]
MAX_LINES = 50
MAX_COMPLEXITY = {"py": 10, "ts": 15}  # seuils par défaut de ruff (C901) et de Biome

PYTHON_DIRS = ("apps/api/src", "apps/api/tests", "harness")
WEB_DIR = "apps/web"  # dossier de lancement de Biome : depuis la racine, il refuse deux configurations
SUPPRESSION = re.compile(r"biome-ignore\S*\s+lint(/complexity(/noExcessive\w+)?)?\s*(:|$)", re.MULTILINE)
NAME = re.compile(
    r"(?:export\s+)?(?:default\s+)?(?:async\s+)?(?:function\s*\*?\s*(?P<function>[\w$]+)|(?P<method>[\w$]+)\s*[(<])"
)
ASSIGNED = re.compile(r"(?P<name>[\w$]+)\s*(?::[^=]+)?[=:]\s*(?:[\w$.]+\(\s*)*$")


class MeasureError(Exception):
    """Un outil n'a pas donné de mesure exploitable : la règle doit échouer, pas passer en silence."""


class Measure(NamedTuple):
    lines: int = 0
    complexity: int = 0


class Function(NamedTuple):
    file: str
    name: str

    @property
    def max_complexity(self) -> int:
        return MAX_COMPLEXITY["py" if self.file.endswith(".py") else "ts"]


Measures = dict[Function, Measure]


def record(measures: Measures, function: Function, lines: int = 0, complexity: int = 0) -> None:
    """Deux fonctions de même nom dans un fichier : on garde la pire."""
    known = measures.get(function, Measure())
    measures[function] = Measure(max(known.lines, lines), max(known.complexity, complexity))


def run_json(command: list[str], folder: str = ".") -> dict | list:
    result = subprocess.run(command, cwd=ROOT / folder, capture_output=True, text=True)
    try:
        return json.loads(result.stdout)
    except json.JSONDecodeError:
        raise MeasureError(f"{command[0]} n'a pas renvoyé de JSON : {result.stderr.strip()[-800:]}") from None


# --- Python


def python_functions(source: str) -> list[tuple[str, int, int]]:
    """(nom qualifié, première ligne, dernière ligne) ; les fonctions imbriquées comptent aussi à part."""
    found = []

    def visit(node: ast.AST, prefix: str) -> None:
        for child in ast.iter_child_nodes(node):
            if isinstance(child, ast.FunctionDef | ast.AsyncFunctionDef | ast.ClassDef):
                name = f"{prefix}{child.name}"
                if not isinstance(child, ast.ClassDef):
                    found.append((name, child.lineno, child.end_lineno or child.lineno))
                visit(child, f"{name}.")
            else:
                visit(child, prefix)

    visit(ast.parse(source), "")
    return found


def measure_python() -> Measures:
    measures: Measures = {}
    by_line = {}
    for path in sorted(p for folder in PYTHON_DIRS for p in (ROOT / folder).rglob("*.py")):
        file = path.relative_to(ROOT).as_posix()
        for name, start, end in python_functions(path.read_text()):
            record(measures, Function(file, name), lines=end - start + 1)
            by_line[file, start] = name
    options = ["--isolated", "--ignore-noqa", "--select", "C901", "--target-version", "py312"]
    threshold = f"lint.mccabe.max-complexity={MAX_COMPLEXITY['py']}"
    command = ["ruff", "check", *options, "--config", threshold, "--output-format", "json", *PYTHON_DIRS]
    for item in run_json(command):
        file = Path(item["filename"]).relative_to(ROOT).as_posix()
        value = re.search(r"\((\d+) > \d+\)", item["message"])
        if item["code"] != "C901" or not value:
            raise MeasureError(f"Réponse de ruff inattendue : {file} : {item['message']}")
        record(measures, Function(file, by_line[file, item["location"]["row"]]), complexity=int(value[1]))
    return measures


# --- TypeScript


class Span(NamedTuple):
    start: tuple[int, int]
    end: tuple[int, int]

    def contains(self, position: tuple[int, int]) -> bool:
        return self.start <= position <= self.end


def own_name(source: str, start: tuple[int, int]) -> str:
    """Nom déclaré à cette position, sinon celui de la variable qui reçoit la fonction, sinon (anonyme)."""
    lines = source.split("\n")
    line, column = start
    here = lines[line - 1][column - 1 :]
    if match := NAME.match(here):
        name = match["function"] or match["method"]
        if name not in {"async", "function"}:
            return name
    before = "\n".join([*lines[max(0, line - 3) : line - 1], lines[line - 1][: column - 1]])
    match = ASSIGNED.search(before)
    return match["name"] if match else "(anonyme)"


def qualified_name(source: str, position: tuple[int, int], spans: list[Span]) -> str:
    """Noms des fonctions qui contiennent cette position, de l'extérieur vers l'intérieur : Page.save."""
    parents = sorted({s for s in spans if s.contains(position)}, key=lambda s: (s.start, [-n for n in s.end]))
    if not parents:  # fonction tenant sur une ligne de code : Biome ne donne pas son étendue
        return f"{own_name(source, position)} ligne {position[0]}"
    return ".".join(own_name(source, s.start) for s in parents)


def parse_biome(report: dict, sources: dict[str, str]) -> Measures:
    spans: dict[str, list[Span]] = {}
    complexities = []
    for item in report["diagnostics"]:
        rule, location = item["category"].rpartition("/")[2], item["location"]
        if item["category"].startswith("suppressions/"):
            continue
        start, end = ((location[k]["line"], location[k]["column"]) for k in ("start", "end"))
        if rule == "noExcessiveLinesPerFunction":
            spans.setdefault(location["path"], []).append(Span(start, end))
        elif rule == "noExcessiveCognitiveComplexity" and (value := re.search(r"complexity of (\d+)", item["message"])):
            complexities.append((location["path"], start, int(value[1])))
        else:
            raise MeasureError(f"Réponse de Biome inattendue : {location['path']} : {item['message']}")
    measures: Measures = {}
    for file, file_spans in spans.items():
        for span in file_spans:
            name = qualified_name(sources[file], span.start, file_spans)
            record(measures, Function(f"{WEB_DIR}/{file}", name), lines=span.end[0] - span.start[0] + 1)
    for file, position, value in complexities:
        name = qualified_name(sources[file], position, spans.get(file, []))
        record(measures, Function(f"{WEB_DIR}/{file}", name), complexity=value)
    return measures


def measure_web() -> Measures:
    # Les tests sont exclus : un describe() est une seule fonction qui contient tous les cas.
    paths = [p for p in sorted((ROOT / WEB_DIR / "src").rglob("*.ts*")) if ".test." not in p.name]
    sources = {p.relative_to(ROOT / WEB_DIR).as_posix(): p.read_text() for p in paths}
    for file, source in sources.items():
        if SUPPRESSION.search(source):
            raise MeasureError(f"{WEB_DIR}/{file} désactive la mesure avec biome-ignore : retirer ce commentaire.")
    options = [f"--config-path={RULE / 'biome-limits.json'}", "--reporter=json", "--max-diagnostics=none"]
    report = run_json(["node_modules/.bin/biome", "lint", *options, *sources], WEB_DIR)
    if report["summary"]["diagnosticsNotPrinted"] or report["summary"]["unchanged"] != len(sources):
        raise MeasureError(f"Biome n'a pas tout mesuré : {report['summary']}")
    return parse_biome(report, sources)


def measure_all() -> Measures:
    return measure_python() | measure_web()
