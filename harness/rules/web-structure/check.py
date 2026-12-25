"""Découpage de apps/web/src (app/, domains/<domaine>/, shared/) et sens des imports, avec dependency-cruiser."""

import json
import os
import re
import subprocess
import sys
from pathlib import Path

RULE = Path(__file__).resolve().parent
WEB = RULE.parents[2] / "apps/web"
DEPCRUISE = WEB / "node_modules/.bin/depcruise"
ALLOWED = re.compile(r"src/(app|shared|domains/[^/]+)/.+")


def source_files(web: Path) -> list[str]:
    files = (p for p in (web / "src").rglob("*") if p.is_file() and not p.name.startswith("."))
    return sorted(p.relative_to(web).as_posix() for p in files)


def layout_problems(files: list[str]) -> list[str]:
    problems = [
        f"{file} : hors de app/, shared/ ou domains/<domaine>/. Le ranger dans l'un des trois."
        for file in files
        if not ALLOWED.fullmatch(file)
    ]
    domains = {match[1] for file in files if (match := re.match(r"src/domains/([^/]+)/", file))}
    problems += [
        f"src/domains/{domain} : index.ts manquant, il exporte ce que les autres dossiers peuvent importer."
        for domain in sorted(domains)
        if f"src/domains/{domain}/index.ts" not in files
    ]
    return problems


def import_problems(web: Path, files: list[str]) -> list[str]:
    command = [str(DEPCRUISE), "--config", str(RULE / "dependency-cruiser.cjs"), "--output-type", "json", "src"]
    result = subprocess.run(command, cwd=web, capture_output=True, text=True)
    try:
        report = json.loads(result.stdout)
    except json.JSONDecodeError:
        return [f"dependency-cruiser n'a pas renvoyé de JSON : {(result.stderr or result.stdout).strip()[-800:]}"]
    # Sans analyseur TypeScript compatible, dependency-cruiser ignore les fichiers sans le dire.
    missed = {f for f in files if f.endswith((".ts", ".tsx"))} - {m["source"] for m in report["modules"]}
    if missed:
        return [f"dependency-cruiser n'a pas analysé {len(missed)} fichier(s), dont {min(missed)} : voir README.md."]
    comments = {rule["name"]: rule["comment"] for rule in report["summary"]["ruleSetUsed"]["forbidden"]}
    problems = []
    for violation in report["summary"]["violations"]:
        cycle = " → ".join(step["name"] for step in violation.get("cycle", []))
        name = violation["rule"]["name"]
        problems.append(f"{violation['from']} → {cycle or violation['to']} : {comments[name]} [{name}]")
    return problems


def main() -> int:
    files = source_files(WEB)
    problems = layout_problems(files) + import_problems(WEB, files)
    if not problems:
        print(f"{len(files)} fichiers de apps/web/src à leur place, imports dans le bon sens.")
        return 0
    prefix = "::error::" if os.environ.get("GITHUB_ACTIONS") else ""
    for problem in problems:
        print(f"{prefix}{problem}")
    print("\nDécoupage et règles d'import : harness/rules/web-structure/README.md.")
    return 1


if __name__ == "__main__":
    sys.exit(main())
