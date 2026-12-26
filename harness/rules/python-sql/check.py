"""Range le SQL du backend dans coach/repositories/ (ADR 0024). Voir README.md."""

import ast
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


def check(source: Path, exceptions: set[str]) -> list[str]:
    problems: list[str] = []
    for path in sorted(source.rglob("*.py")):
        name = path.relative_to(source).as_posix()
        tree = ast.parse(path.read_text(encoding="utf-8"))
        if name.startswith(REPOSITORIES):
            problems += repository_problems(name, tree, exceptions)
        elif not name.startswith(SQL_ALLOWED):
            problems += [f"{SOURCE}/{name}:{line} : SQL hors de coach/repositories/. Y mettre la requête."
                         for line in calls(tree, SQL_CALLS)]
    return problems


def main() -> int:
    declared = tomllib.loads((RULE / "exceptions.toml").read_text(encoding="utf-8")).get("function", [])
    problems = check(ROOT / SOURCE, {e["name"] for e in declared if e["reason"]})
    if problems:
        print("\n".join(problems))
        print("\nLe SQL et ses règles : harness/rules/python-sql/README.md.")
        return 1
    print("Tout le SQL est dans coach/repositories/, sans commit et filtré par user_id.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
