"""Range le SQL du backend dans coach/repositories/ (ADR 0024). Voir README.md.

check.py            vérifie
check.py --tighten  abaisse la baseline au nombre actuel d'appels SQL
"""

import ast
import json
import os
import subprocess
import sys
import tomllib
from pathlib import Path

RULE = Path(__file__).resolve().parent
ROOT = RULE.parents[2]
SOURCE = "apps/api/src/coach"
REPOSITORIES = "repositories/"
SQL_ALLOWED = ("db.py", "migrations/", REPOSITORIES)
# Comptes et sessions : on y cherche un utilisateur, on ne filtre pas ses données.
WITHOUT_USER_ID = ("repositories/users.py",)
SQL_CALLS = {"execute", "executemany", "executescript"}
TRANSACTION_CALLS = {"commit", "rollback"}
HEADER = """\
# Appels SQL encore hors de coach/repositories/ à l'arrivée de la règle (ADR 0024). Cette liste ne peut que rétrécir.
# Après avoir déplacé du SQL : harness/rules/python-sql/check.sh --tighten
"""

Baseline = dict[str, int]


def calls(tree: ast.AST, names: set[str]) -> list[int]:
    """Lignes des appels de méthode portant un de ces noms."""
    return sorted(
        node.lineno for node in ast.walk(tree)
        if isinstance(node, ast.Call) and isinstance(node.func, ast.Attribute) and node.func.attr in names
    )


def transaction_blocks(tree: ast.AST) -> list[int]:
    """`with conn:` valide aussi la transaction en sortant."""
    return [
        node.lineno for node in ast.walk(tree)
        if isinstance(node, ast.With) and any(isinstance(i.context_expr, ast.Name) for i in node.items)
    ]


def ignores_user_id(function: ast.FunctionDef | ast.AsyncFunctionDef) -> bool:
    arguments = function.args
    names = {a.arg for a in (*arguments.posonlyargs, *arguments.args, *arguments.kwonlyargs)}
    used = {n.id for n in ast.walk(function) if isinstance(n, ast.Name)}
    return "user_id" not in names & used


def repository_problems(name: str, tree: ast.Module, exceptions: set[str]) -> list[str]:
    where = f"{SOURCE}/{name}"
    problems = [
        f"{where}:{line} : pas de commit, de rollback ni de « with conn » dans un repository. "
        "C'est l'appelant qui délimite la transaction."
        for line in sorted(calls(tree, TRANSACTION_CALLS) + transaction_blocks(tree))
    ]
    if name in WITHOUT_USER_ID:
        return problems
    for node in tree.body:
        if isinstance(node, ast.FunctionDef | ast.AsyncFunctionDef) and ignores_user_id(node):
            if f"{Path(name).stem}.{node.name}" not in exceptions:
                problems.append(f"{where}:{node.lineno} : {node.name} doit recevoir user_id et filtrer avec. "
                                "Si elle concerne vraiment tous les comptes : exceptions.toml, avec la raison.")
    return problems


def check(source: Path, exceptions: set[str]) -> tuple[list[str], dict[str, list[int]]]:
    """Problèmes des repositories, et lignes des appels SQL mal placés, par module."""
    problems: list[str] = []
    misplaced: dict[str, list[int]] = {}
    for path in sorted(source.rglob("*.py")):
        name = path.relative_to(source).as_posix()
        tree = ast.parse(path.read_text(encoding="utf-8"))
        if name.startswith(REPOSITORIES):
            problems += repository_problems(name, tree, exceptions)
        elif not name.startswith(SQL_ALLOWED) and (lines := calls(tree, SQL_CALLS)):
            misplaced[name] = lines
    return problems, misplaced


def compare(misplaced: dict[str, list[int]], baseline: Baseline) -> list[str]:
    problems = []
    for name in sorted(misplaced.keys() | baseline.keys()):
        lines, allowed = misplaced.get(name, []), baseline.get(name, 0)
        if len(lines) > allowed:
            problems.append(f"{SOURCE}/{name} : {len(lines)} appels SQL ({allowed} tolérés), lignes "
                            f"{', '.join(map(str, lines))}. Mettre la requête dans coach/repositories/.")
        elif len(lines) < allowed:
            problems.append(f"{SOURCE}/{name} : {len(lines)} appels SQL, la baseline en tolère {allowed}. "
                            "L'abaisser : harness/rules/python-sql/check.sh --tighten")
    return problems


def load(text: str) -> Baseline:
    return tomllib.loads(text).get("sql_calls", {})


def dump(baseline: Baseline) -> str:
    lines = [f"{json.dumps(name)} = {count}\n" for name, count in sorted(baseline.items())]
    return f"{HEADER}\n[sql_calls]\n{''.join(lines)}"


def tighten(misplaced: dict[str, list[int]], baseline: Baseline) -> Baseline:
    """N'ajoute et n'augmente jamais rien."""
    lowered = {name: min(count, len(misplaced.get(name, []))) for name, count in baseline.items()}
    return {name: count for name, count in lowered.items() if count}


def grown(before: Baseline, after: Baseline) -> list[str]:
    return [f"baseline.toml : {name} ajouté ou augmenté." for name, count in sorted(after.items())
            if count > before.get(name, 0)]


def base_baseline() -> Baseline | None:
    """Baseline de la branche de base, None si elle n'y existe pas encore."""
    base = os.environ.get("HARNESS_BASE")
    if not base:
        return None
    path = (RULE / "baseline.toml").relative_to(ROOT).as_posix()
    shown = subprocess.run(["git", "show", f"{base}:{path}"], cwd=ROOT, capture_output=True, text=True, check=False)
    return load(shown.stdout) if shown.returncode == 0 else None


def main() -> int:
    file = RULE / "baseline.toml"
    baseline = load(file.read_text(encoding="utf-8"))
    declared = tomllib.loads((RULE / "exceptions.toml").read_text(encoding="utf-8")).get("function", [])
    problems, misplaced = check(ROOT / SOURCE, {e["name"] for e in declared if e["reason"]})
    if sys.argv[1:] == ["--tighten"]:
        baseline = tighten(misplaced, baseline)
        file.write_text(dump(baseline), encoding="utf-8")
    problems += compare(misplaced, baseline)
    before = base_baseline()
    if before is not None:
        problems += grown(before, baseline)
    if problems:
        print("\n".join(problems))
        print("\nLe SQL et ses règles : harness/rules/python-sql/README.md.")
        return 1
    print(f"SQL dans coach/repositories/ ; {sum(baseline.values())} appels encore ailleurs, dans la baseline.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
