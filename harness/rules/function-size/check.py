"""Refuse les fonctions trop longues ou trop complexes, sauf celles de baseline.toml, qui ne peut que rétrécir."""

import json
import os
import subprocess
import sys
import tomllib

from measure import MAX_LINES, ROOT, RULE, Function, Measure, MeasureError, Measures, measure_all

BASELINE = RULE / "baseline.toml"
HEADER = """\
# Fonctions qui dépassaient les limites à l'arrivée de la règle (ADR 0019). Cette liste ne peut que rétrécir :
# ni ajout, ni hausse. Après avoir découpé une fonction : harness/rules/function-size/check.sh --tighten
# lines / complexity : maximum toléré ; absent = la limite normale s'applique.
"""


def excess(function: Function, measure: Measure) -> Measure:
    """Seulement ce qui dépasse la limite normale, 0 sinon."""
    return Measure(
        measure.lines if measure.lines > MAX_LINES else 0,
        measure.complexity if measure.complexity > function.max_complexity else 0,
    )


def load(text: str) -> Measures:
    entries = tomllib.loads(text).get("function", [])
    return {Function(e["file"], e["name"]): Measure(e.get("lines", 0), e.get("complexity", 0)) for e in entries}


def dump(baseline: Measures) -> str:
    blocks = [HEADER]
    for function, measure in sorted(baseline.items()):
        # json.dumps : une chaîne JSON est aussi une chaîne TOML valide.
        block = [f"[[function]]\nfile = {json.dumps(function.file)}\nname = {json.dumps(function.name)}"]
        block += [f"{key} = {value}" for key, value in measure._asdict().items() if value]
        blocks.append("\n".join(block) + "\n")
    return "\n".join(blocks)


def compare(measures: Measures, baseline: Measures) -> list[str]:
    problems = []
    for function, measure in sorted(measures.items()):
        over, allowed = excess(function, measure), baseline.get(function, Measure())
        limits = (("lignes", MAX_LINES), ("de complexité", function.max_complexity))
        for (unit, limit), value, tolerated in zip(limits, over, allowed, strict=True):
            where = f"{function.file} : {function.name}"
            if value > max(tolerated, limit):
                extra = f", {tolerated} tolérées par la baseline" if tolerated else ""
                problems.append(f"{where} : {value} {unit} (maximum {limit}{extra}).")
            elif tolerated and not value:
                problems.append(f"{where} : repassée sous la limite de {limit} {unit}, à retirer de la baseline.")
    problems += [f"{f.file} : {f.name} : n'existe plus, à retirer de la baseline." for f in baseline.keys() - measures]
    return problems


def tighten(measures: Measures, baseline: Measures) -> Measures:
    """Baseline réduite aux dépassements restants, en suivant les fonctions déplacées ; n'augmente jamais rien."""
    result = {}
    for function, tolerated in baseline.items():
        if function not in measures:
            moved = [f for f in measures if f.name == function.name and f not in baseline and f not in result]
            function = moved[0] if len(moved) == 1 else function
        over = excess(function, measures.get(function, Measure()))
        kept = Measure(*(min(pair) for pair in zip(tolerated, over, strict=True)))
        if any(kept):
            result[function] = kept
    return result


def grown(before: Measures, after: Measures) -> list[str]:
    """Entrées ajoutées ou augmentées. Une fonction déplacée dans un autre fichier garde sa tolérance."""
    gone = {function: measure for function, measure in before.items() if function not in after}
    problems = []
    for function, measure in sorted(after.items()):
        reference = before.get(function)
        if reference is None:
            moved = [f for f in gone if f.name == function.name]
            reference = gone.pop(moved[0]) if moved else Measure()
        if any(new > old for new, old in zip(measure, reference, strict=True)):
            problems.append(f"baseline.toml : {function.name} ({function.file}) ajoutée ou augmentée.")
    return problems


def base_baseline() -> Measures | None:
    """Baseline de la branche de base, None si elle n'y existe pas encore."""
    base = os.environ.get("HARNESS_BASE", "")
    if not base:
        return None
    path = BASELINE.relative_to(ROOT).as_posix()
    result = subprocess.run(["git", "show", f"{base}:{path}"], cwd=ROOT, capture_output=True, text=True)
    return load(result.stdout) if result.returncode == 0 else None


def report(problems: list[str]) -> None:
    prefix = "::error::" if os.environ.get("GITHUB_ACTIONS") else ""
    for problem in problems:
        print(f"{prefix}{problem}")
    print(
        "\nDécouper la fonction (sous-fonctions, composants, hooks ; pour create_app, un APIRouter par domaine),"
        "\nsans l'ajouter à la baseline. « À retirer de la baseline », ou fonction déplacée :"
        "\nharness/rules/function-size/check.sh --tighten"
        "\nDétails : harness/rules/function-size/README.md."
    )


def main() -> int:
    try:
        measures = measure_all()
    except MeasureError as error:
        print(f"Mesure impossible. {error}")
        return 1
    baseline = load(BASELINE.read_text())
    if "--tighten" in sys.argv[1:]:
        baseline = tighten(measures, baseline)
        BASELINE.write_text(dump(baseline))
    before = base_baseline()
    problems = compare(measures, baseline) + (grown(before, baseline) if before is not None else [])
    if problems:
        report(problems)
        return 1
    print(f"{len(measures)} fonctions mesurées, {len(baseline)} dépassements encore dans la baseline.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
