"""Refuse les versions publiées depuis moins de 10 jours parmi celles que la branche ajoute aux verrouillages.

Compare package-lock.json et uv.lock entre HARNESS_BASE et HARNESS_HEAD (fichiers du disque si HEAD, pour voir
aussi les changements pas encore commités), puis demande la date de publication à npm et PyPI. Sans changement de
verrouillage, aucun appel réseau. Bibliothèque standard seulement.
"""

import json
import os
import subprocess
import sys
import time
import tomllib
import urllib.error
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from datetime import UTC, datetime, timedelta
from pathlib import Path
from typing import NamedTuple

MIN_AGE = timedelta(days=10)
ATTEMPTS = 3
RULE = Path(__file__).resolve().parent
ROOT = RULE.parents[2]
NPM = "https://registry.npmjs.org/"
PYPI = "https://pypi.org/simple"


class Package(NamedTuple):
    ecosystem: str  # "npm" ou "pypi"
    name: str
    version: str
    hashes: frozenset[str] = frozenset()  # sha256 des fichiers verrouillés (PyPI)
    foreign: str = ""  # source hors npm/PyPI : date invérifiable

    def __str__(self) -> str:
        return f"{self.name} {self.version} ({self.ecosystem})"


def parse_npm(text: str) -> set[Package]:
    packages = set()
    for path, entry in json.loads(text).get("packages", {}).items():
        # Racine, liens locaux, et paquets livrés dans l'archive de leur parent (déjà vérifié).
        if "node_modules/" not in path or entry.get("link") or entry.get("inBundle"):
            continue
        name = entry.get("name") or path.rpartition("node_modules/")[2]
        resolved = entry.get("resolved", NPM)
        foreign = "" if resolved.startswith(NPM) else resolved
        packages.add(Package("npm", name, entry.get("version", "?"), foreign=foreign))
    return packages


def parse_uv(text: str) -> set[Package]:
    packages = set()
    for entry in tomllib.loads(text).get("package", []):
        source = entry["source"]
        if source.keys() & {"editable", "virtual", "directory"}:
            continue
        files = [*entry.get("wheels", []), *([entry["sdist"]] if "sdist" in entry else [])]
        hashes = frozenset(f["hash"].removeprefix("sha256:") for f in files if "hash" in f)
        foreign = "" if source.get("registry") == PYPI else str(source)
        packages.add(Package("pypi", entry["name"], entry.get("version", "?"), hashes, foreign))
    return packages


LOCKS = {"apps/web/package-lock.json": parse_npm, "apps/api/uv.lock": parse_uv}


def added(before: set[Package], after: set[Package]) -> list[Package]:
    """Versions nouvelles. Un fichier ajouté à une version déjà verrouillée compte aussi : ce contenu est nouveau."""
    known = {(p.name, p.version, p.foreign): p.hashes for p in before}
    result = []
    for package in after:
        key = (package.name, package.version, package.foreign)
        if key not in known:
            result.append(package)
        elif new_files := package.hashes - known[key]:
            result.append(package._replace(hashes=new_files))
    return sorted(result, key=lambda p: (p.ecosystem, p.name, p.version))


def published_npm(package: Package, document: dict) -> datetime | None:
    value = document.get("time", {}).get(package.version)
    return datetime.fromisoformat(value) if value else None


def published_pypi(package: Package, document: dict) -> datetime | None:
    """Publication du fichier verrouillé le plus récent ; None si un fichier verrouillé est inconnu de PyPI."""
    dates = {f["digests"]["sha256"]: f["upload_time_iso_8601"] for f in document.get("urls", [])}
    if not package.hashes or package.hashes - dates.keys():
        return None
    return max(datetime.fromisoformat(dates[h]) for h in package.hashes)


def fetch(url: str) -> dict:
    for attempt in range(1, ATTEMPTS + 1):
        try:
            with urllib.request.urlopen(url, timeout=20) as response:
                return json.load(response)
        except urllib.error.HTTPError as error:
            if error.code == 404:
                return {}
            failure = error
        except (OSError, ValueError) as error:
            failure = error
        if attempt < ATTEMPTS:
            time.sleep(2 * attempt)
    raise ConnectionError(f"{url} injoignable après {ATTEMPTS} essais ({failure})")


def published(package: Package) -> datetime | None:
    name = urllib.parse.quote(package.name, safe="@")
    if package.ecosystem == "npm":
        return published_npm(package, fetch(f"{NPM}{name}"))
    version = urllib.parse.quote(package.version, safe="")
    return published_pypi(package, fetch(f"https://pypi.org/pypi/{name}/{version}/json"))


def active_exceptions(text: str, now: datetime) -> set[tuple[str, str, str]]:
    active = set()
    for entry in tomllib.loads(text).get("exception", []):
        missing = {"ecosystem", "name", "version", "reason", "expires"} - entry.keys()
        if missing:
            raise ValueError(f"exceptions.toml : champs manquants {sorted(missing)} dans {entry}")
        if entry["expires"] >= now.date():
            active.add((entry["ecosystem"], entry["name"], entry["version"]))
        else:
            print(f"exceptions.toml : {entry['name']} {entry['version']} a expiré, retirer l'entrée.")
    return active


def problem(package: Package, now: datetime) -> str | None:
    if package.foreign:
        return f"{package} : source hors npm/PyPI, date de publication invérifiable ({package.foreign})."
    try:
        date = published(package)
    except ConnectionError as error:
        return f"{package} : date de publication inconnue, {error}. Relancer quand le registre répond."
    if date is None:
        return f"{package} : version ou fichier verrouillé introuvable sur le registre."
    if now - date < MIN_AGE:
        accepted = date + MIN_AGE
        return f"{package} : publiée le {date:%Y-%m-%d %H:%M} UTC, acceptée à partir du {accepted:%Y-%m-%d %H:%M} UTC."
    return None


def git(*args: str) -> subprocess.CompletedProcess[str]:
    return subprocess.run(["git", *args], cwd=ROOT, capture_output=True, text=True)


def read(revision: str, path: str) -> str | None:
    """Contenu du fichier à cette révision ("" = sur le disque), None s'il n'existe pas."""
    if not revision:
        file = ROOT / path
        return file.read_text() if file.exists() else None
    result = git("show", f"{revision}:{path}")
    return result.stdout if result.returncode == 0 else None


def main() -> int:
    base = os.environ.get("HARNESS_BASE", "")
    head = os.environ.get("HARNESS_HEAD", "HEAD")
    if not base:
        print("Pas de base de comparaison (HARNESS_BASE vide, origin/main introuvable) : rien à vérifier.")
        return 0
    revisions = [base] if head == "HEAD" else [base, head]
    for revision in revisions:
        if git("rev-parse", "--verify", "--quiet", f"{revision}^{{commit}}").returncode != 0:
            print(f"Révision introuvable : {revision}. Récupérer l'historique complet (git fetch --unshallow).")
            return 1

    packages: list[Package] = []
    for path, parse in LOCKS.items():
        before, after = read(base, path), read("" if head == "HEAD" else head, path)
        if after is None:
            print(f"{path} est absent : le fichier de verrouillage est obligatoire.")
            return 1
        if before != after:
            packages += added(parse(before) if before else set(), parse(after))
    if not packages:
        print("Aucune version ajoutée aux fichiers de verrouillage.")
        return 0

    now = datetime.now(UTC)
    allowed = active_exceptions((RULE / "exceptions.toml").read_text(), now)
    to_check = [p for p in packages if (p.ecosystem, p.name, p.version) not in allowed]
    with ThreadPoolExecutor(max_workers=8) as pool:
        problems = [p for p in pool.map(lambda package: problem(package, now), to_check) if p]
    if not problems:
        skipped = len(packages) - len(to_check)
        print(f"{len(packages)} version(s) ajoutée(s), {skipped} sous exception, aucune trop récente.")
        return 0
    prefix = "::error::" if os.environ.get("GITHUB_ACTIONS") else ""
    for line in problems:
        print(f"{prefix}{line}")
    print(
        "\nUne dépendance doit être publiée depuis au moins 10 jours (docs/decisions/0018-age-minimal-dependances.md)."
        "\nRevenir à une version plus ancienne (npm install et uv lock le font seuls), ou attendre la date indiquée."
        "\nCorrectif de sécurité urgent seulement : harness/rules/deps-age/README.md, « Exception »."
    )
    return 1


if __name__ == "__main__":
    sys.exit(main())
