"""Planificateur multisport sans objectif chiffré : on part de ce que la personne fait déjà (analyse par sport)
et de ce qu'elle veut améliorer, pour construire un bloc de 4 semaines (3 de charge + 1 de décharge).

Le bloc suivant est recalculé à partir des activités réellement faites. Comme pour le planificateur course,
tout est déterministe : le LLM ne fait que rédiger, et `validate_block` vérifie les garde-fous avant
l'enregistrement.
"""

from collections import Counter
from dataclasses import asdict, dataclass, field
from datetime import date, timedelta
from typing import TypedDict

from coach.sports import BIKE, GYM, PLANNED, RUN, SWIM

AXES = {
    RUN: ("maintien", "endurance", "vitesse"),
    BIKE: ("maintien", "endurance", "vitesse"),
    SWIM: ("maintien", "endurance", "vitesse", "technique"),
    GYM: ("maintien", "force"),
}
SPORT_LABELS = {RUN: "course", BIKE: "vélo", SWIM: "natation", GYM: "salle"}

BLOCK_WEEKS = 4
# Volume des semaines de charge, relatif à la 1re semaine, selon l'axe d'amélioration du sport.
LOAD_FACTORS = {
    "maintien": (1.0, 1.0, 1.0),
    "endurance": (1.0, 1.08, 1.16),
    "vitesse": (1.0, 1.04, 1.08),
    "technique": (1.0, 1.04, 1.08),
    "force": (1.0, 1.05, 1.10),
}
DELOAD_FACTOR = 0.7
MAX_WEEKLY_INCREASE = 0.10
MAX_HARD_PER_WEEK = 2       # séances intenses, tous sports confondus
MAX_SESSIONS_PER_DAY = 2
MIN_SESSION_MIN = {RUN: 30, BIKE: 45, SWIM: 30, GYM: 30}
AVG_SESSION_CAP_MIN = {RUN: 75, BIKE: 120, SWIM: 60, GYM: 60}
MAX_SESSIONS = {RUN: 6, BIKE: 5, SWIM: 4, GYM: 4}
LONG_SHARE = {RUN: 0.35, BIKE: 0.40, SWIM: 0.40}
LONG_CAP_MIN = {RUN: 150, BIKE: 300, SWIM: 90}
GYM_FOCUS = {"force": ["lower", "upper", "full_body", "core"], "maintien": ["full_body", "core", "lower", "upper"]}

# Jours préférés (0 = lundi) : sorties longues le week-end, intensité mardi/jeudi, repos plutôt le vendredi.
LONG_DAYS = {RUN: [6, 5], BIKE: [5, 6], SWIM: [5, 6, 2]}
HARD_DAYS = [1, 3, 4, 2, 0, 5, 6]
GYM_DAYS = [0, 2, 3, 5, 1, 4, 6]
EASY_DAYS = [2, 0, 3, 5, 6, 1, 4]


@dataclass(frozen=True)
class Preferences:
    focus: dict[str, str]          # sport → axe d'amélioration ; un sport absent n'est pas planifié
    sessions_per_week: int = 5

    def __post_init__(self):
        if not self.focus:
            raise ValueError("Choisissez au moins un sport à planifier")
        for sport, axis in self.focus.items():
            if sport not in AXES:
                raise ValueError(f"Sport inconnu : {sport}")
            if axis not in AXES[sport]:
                raise ValueError(f"Axe « {axis} » impossible pour {SPORT_LABELS[sport]} ({', '.join(AXES[sport])})")
        if self.sessions_per_week < len(self.focus):
            raise ValueError(f"Il faut au moins {len(self.focus)} séances par semaine pour {len(self.focus)} sports")


@dataclass
class Session:
    date: date
    sport: str                     # run | bike | swim | gym
    kind: str                      # easy | long | tempo | intervals | strides | technique | strength
    duration_min: int
    hard: bool = False
    distance_km: float | None = None
    pace_s_per_km: int | None = None       # course
    pace_s_per_100m: int | None = None     # natation
    hr_low: int | None = None              # vélo
    hr_high: int | None = None
    reps: int | None = None
    rep_m: int | None = None
    rep_s: int | None = None
    recovery_s: int | None = None
    focus: str | None = None               # salle : lower | upper | full_body | core


@dataclass
class Week:
    index: int
    start: date
    deload: bool
    minutes: int
    minutes_by_sport: dict[str, int]
    sessions: list[Session] = field(default_factory=list)


@dataclass
class Block:
    preferences: Preferences
    number: int
    sessions_per_sport: dict[str, int]
    baseline_minutes: dict[str, int]
    references: dict
    weeks: list[Week]
    warnings: list[str]
    mode: str = "multisport"

    def to_dict(self) -> dict:
        return asdict(self)


def _round5(x: float) -> int:
    return int(5 * round(x / 5))


def _floor5(x: float) -> int:
    return int(5 * (x // 5))


def _next_monday(d: date) -> date:
    return d + timedelta(days=(7 - d.weekday()) % 7)


def allocate_sessions(prefs: Preferences, current: dict[str, float]) -> dict[str, int]:
    """Séances par sport : on part de la fréquence actuelle, 2 minimum pour un sport à améliorer,
    puis on ajuste au total demandé (on retire d'abord aux sports en maintien, on ajoute aux sports à améliorer)."""
    sports = [s for s in PLANNED if s in prefs.focus]
    improving = lambda s: prefs.focus[s] != "maintien"
    counts = {}
    for s in sports:
        n = max(1, round(current.get(s, 0)))
        counts[s] = min(max(n, 2) if improving(s) else n, MAX_SESSIONS[s])
    while sum(counts.values()) > prefs.sessions_per_week:
        s = max((s for s in sports if counts[s] > 1), key=lambda s: (not improving(s), counts[s], -sports.index(s)))
        counts[s] -= 1
    while sum(counts.values()) < prefs.sessions_per_week:
        candidates = [s for s in sports if counts[s] < MAX_SESSIONS[s]]
        if not candidates:
            break
        counts[min(candidates, key=lambda s: (not improving(s), counts[s], sports.index(s)))] += 1
    return counts


def _has_long(sport: str, axis: str, n: int) -> bool:
    return sport in LONG_SHARE and n >= 2 and (axis == "endurance" or n >= 3)


def allocate_hard(prefs: Preferences, counts: dict[str, int]) -> dict[str, list[str]]:
    """Séances intenses par sport (2 max au total) : d'abord les sports « vitesse », puis une séance au seuil
    pour un sport d'endurance fréquent. Chaque sport garde au moins une séance facile."""
    hard: dict[str, list[str]] = {s: [] for s in counts}
    room = lambda s: counts[s] - _has_long(s, prefs.focus[s], counts[s]) - len(hard[s]) - 1
    budget = MAX_HARD_PER_WEEK
    speed = [s for s in counts if prefs.focus[s] == "vitesse"]
    for _ in range(2):
        for s in speed:
            if budget and room(s) > 0:
                hard[s].append("intervals" if not hard[s] else "tempo")
                budget -= 1
    for s in counts:
        if budget and prefs.focus[s] == "endurance" and s in (RUN, BIKE) and counts[s] >= 3 and room(s) > 0:
            hard[s].append("tempo")
            budget -= 1
    return hard


def _kinds(sport: str, axis: str, n: int, hard: list[str], deload: bool) -> list[str]:
    if sport == GYM:
        return ["strength"] * n
    kinds = ["long"] if _has_long(sport, axis, n) else []
    if deload:
        # Décharge : pas d'intensité, quelques lignes droites pour garder de la vivacité en course.
        kinds += ["strides"] if sport == RUN and hard else []
    else:
        kinds += hard
    if sport == SWIM and axis == "technique":
        kinds.append("technique")
    return kinds + ["easy"] * (n - len(kinds))


def _split(sport: str, kinds: list[str], minutes: int, long_min: float = 0) -> list[int]:
    """Répartit les minutes de la semaine entre les séances, par tranches de 5 min : la somme est exacte.

    La sortie longue reste nettement plus longue que les autres, et jamais plus courte qu'une séance habituelle
    (`long_min`), tant que les autres séances gardent leur durée minimale."""
    units = minutes // 5
    durations = [0] * len(kinds)
    if "long" in kinds and len(kinds) > 1:
        i = kinds.index("long")
        share = max(LONG_SHARE[sport], 1.5 / (len(kinds) + 0.5))
        others_min = min(MIN_SESSION_MIN[sport] // 5, units // len(kinds))
        wanted = max(round(units * share), round(long_min / 5))
        durations[i] = max(min(wanted, LONG_CAP_MIN[sport] // 5, units - (len(kinds) - 1) * others_min), 1)
        units -= durations[i]
    others = [i for i, k in enumerate(kinds) if durations[i] == 0]
    share, rest = divmod(units, len(others))
    for j, i in enumerate(others):
        durations[i] = share + (1 if j < rest else 0)
    return [5 * d for d in durations]


def _fill_run(s: Session, refs: dict) -> None:
    p = refs["run_paces"]
    seconds = s.duration_min * 60
    s.pace_s_per_km = p["long"] if s.kind == "long" else p.get(s.kind, p["easy"])
    distance = seconds / s.pace_s_per_km
    if s.kind == "intervals":
        s.reps = min(max((seconds - 1500) // (p["intervals"] + 90), 3), 8)
        s.rep_m, s.recovery_s = 1000, 90
        distance = s.reps + max(seconds - s.reps * p["intervals"], 0) / p["easy"]
    elif s.kind == "tempo":
        s.reps, s.recovery_s = 2, 120
        s.rep_s = min(max(round(s.duration_min * 0.2), 8), 20) * 60
        distance = 2 * s.rep_s / p["tempo"] + max(seconds - 2 * s.rep_s, 0) / p["easy"]
    elif s.kind == "strides":
        s.reps, s.rep_m, s.recovery_s = 6, 100, 60
    s.distance_km = round(distance, 1)


def _fill_bike(s: Session, refs: dict) -> None:
    zone = {"intervals": "seuil", "tempo": "tempo"}.get(s.kind, "endurance")
    s.hr_low, s.hr_high = refs["hr_zones"][zone]
    if s.kind == "intervals":
        s.reps, s.rep_s, s.recovery_s = min(max((s.duration_min - 30) // 8, 3), 6), 300, 180
    elif s.kind == "tempo":
        s.reps, s.recovery_s = 2, 300
        s.rep_s = min(max(round(s.duration_min * 0.15), 10), 20) * 60


def _fill_swim(s: Session, refs: dict) -> None:
    base = refs["swim_pace_s_per_100m"]
    s.pace_s_per_100m = {"intervals": base - 8, "long": base + 5, "technique": base + 10}.get(s.kind, base)
    # Le fractionné compte ses récupérations : distance à l'allure habituelle, sinon à l'allure de la séance.
    pace = base if s.kind == "intervals" else s.pace_s_per_100m
    meters = max(round(s.duration_min * 60 / pace), 2) * 100
    s.distance_km = meters / 1000
    if s.kind == "intervals":
        s.reps, s.rep_m, s.recovery_s = min(max(round(meters * 0.4 / 100), 6), 16), 100, 20
    elif s.kind == "technique":
        s.reps, s.rep_m, s.recovery_s = 8, 50, 20


_FILL = {RUN: _fill_run, BIKE: _fill_bike, SWIM: _fill_swim}


class _Draft(TypedDict):
    """Séance d'une semaine, avant d'avoir un jour."""

    sport: str
    kind: str
    minutes: int
    hard: bool
    focus: str | None


def _session(draft: _Draft, day: date, refs: dict) -> Session:
    """Séance complète : allures, fréquences cardiaques et répétitions selon le sport."""
    s = Session(day, draft["sport"], draft["kind"], draft["minutes"], hard=draft["hard"], focus=draft["focus"])
    if fill := _FILL.get(s.sport):
        fill(s, refs)
    return s


def _priority(draft: _Draft) -> tuple[int, list[int]]:
    """Ordre de placement dans la semaine, et jours préférés."""
    if draft["kind"] == "long":
        return 0, LONG_DAYS[draft["sport"]]
    if draft["hard"]:
        return 1, HARD_DAYS
    return (2, GYM_DAYS) if draft["sport"] == GYM else (3, EASY_DAYS)


def _fits(draft: _Draft, day: int, placed: list[list[_Draft]], per_day: int, strict: bool) -> bool:
    """`placed` : séances déjà placées, par jour. `strict` : si possible, pas d'intensité la veille ou le lendemain
    d'une sortie longue."""
    if len(placed[day]) >= per_day or any(d["sport"] == draft["sport"] for d in placed[day]):
        return False
    if not draft["hard"]:
        return True
    around = [d for x in range(max(day - 1, 0), min(day + 2, 7)) for d in placed[x]]
    return not any(d["hard"] or (strict and d["kind"] == "long") for d in around)


def _assign_days(drafts: list[_Draft]) -> list[int]:
    """Place les séances dans la semaine : sorties longues, puis intensité (jamais deux jours de suite),
    puis salle, puis le reste. Une séance par jour tant qu'on peut garder un jour de repos."""
    per_day = 1 if len(drafts) <= 6 else MAX_SESSIONS_PER_DAY
    placed: list[list[_Draft]] = [[] for _ in range(7)]
    days = [0] * len(drafts)
    for i in sorted(range(len(drafts)), key=lambda i: _priority(drafts[i])[0]):
        preferred = _priority(drafts[i])[1]
        candidates: list[int] = []
        for strict in (True, False):
            candidates = candidates or [x for x in preferred if _fits(drafts[i], x, placed, per_day, strict)]
        # Le jour le moins rempli d'abord : on ne double une journée qu'en dernier. Semaine très chargée, sans jour
        # possible : le moins rempli de tous.
        days[i] = min(candidates or range(7), key=lambda x: len(placed[x]))
        placed[days[i]].append(drafts[i])
    return days


@dataclass
class _Volumes:
    """Minutes prévues, par sport."""

    baseline: dict[str, int]        # volume actuel par semaine
    usual: dict[str, float]         # durée d'une séance habituelle
    weeks: dict[str, list[int]]     # volume de chaque semaine du bloc


def _volumes(prefs: Preferences, counts: dict[str, int], profile: dict) -> _Volumes:
    """+10 % max d'une semaine à l'autre pour chaque sport, donc au total. Les séances ajoutées par rapport aux
    habitudes s'ajoutent au volume actuel (durée minimale chacune)."""
    volumes = _Volumes({}, {}, {})
    for s, n in counts.items():
        baseline = profile[s]["baseline_minutes"] if s in profile else 0
        habit = max(round(profile[s]["recent_sessions_per_week"]), 1) if s in profile else 0
        added = max(n - habit, 0) * MIN_SESSION_MIN[s] if habit else 0
        first = _round5(min(max(baseline + added, n * MIN_SESSION_MIN[s]), n * AVG_SESSION_CAP_MIN[s]))
        weeks = [first]
        for factor in LOAD_FACTORS[prefs.focus[s]][1:]:
            weeks.append(_floor5(min(first * factor, weeks[-1] * (1 + MAX_WEEKLY_INCREASE))))
        weeks.append(max(_floor5(first * DELOAD_FACTOR), 5 * n))
        volumes.baseline[s], volumes.weeks[s] = baseline, weeks
        volumes.usual[s] = baseline / habit if habit else 0
    return volumes


def _session_warnings(prefs: Preferences, counts: dict[str, int], hard: dict[str, list[str]]) -> list[str]:
    warnings = [
        f"Une seule séance de {SPORT_LABELS[s]} par semaine : progression limitée. "
        "Ajoutez une séance par semaine si vous le pouvez."
        for s, n in counts.items() if prefs.focus[s] != "maintien" and n < 2
    ]
    if any(prefs.focus[s] == "vitesse" and not hard[s] for s in counts):
        warnings.append("Pas assez de séances pour travailler la vitesse partout (2 séances intenses max par "
                        "semaine, tous sports confondus).")
    return warnings


def _volume_warnings(volumes: _Volumes, profile: dict) -> list[str]:
    warnings = [
        f"Pas de {SPORT_LABELS[s]} ces dernières semaines : le bloc démarre doucement "
        f"({volumes.weeks[s][0]} min/semaine)."
        for s, minutes in volumes.baseline.items() if minutes == 0
    ]
    history = sum(volumes.baseline.values())
    first_total = sum(weeks[0] for weeks in volumes.weeks.values())
    if not profile:
        warnings.append("Aucune activité sur les 8 dernières semaines : importez vos données pour un plan adapté.")
    elif history and first_total > history * (1 + MAX_WEEKLY_INCREASE) + 30:
        warnings.append(f"Le bloc démarre à {first_total} min/semaine contre ~{history} ces dernières semaines : "
                        "ajoutez les nouvelles séances progressivement et écoutez vos sensations.")
    return warnings


def _drafts(sport: str, kinds: list[str], minutes: list[int], axis: str) -> list[_Draft]:
    """Séances d'un sport pour une semaine. En salle, chaque séance travaille une partie du corps différente."""
    focus = GYM_FOCUS[axis] if sport == GYM else [None]
    return [
        {"sport": sport, "kind": kind, "minutes": m, "hard": kind in ("intervals", "tempo"),
         "focus": focus[i % len(focus)]}
        for i, (kind, m) in enumerate(zip(kinds, minutes, strict=True))
    ]


def build_block(prefs: Preferences, analysis: dict, today: date, number: int = 1) -> Block:
    profile, refs = analysis["sports"], analysis["references"]
    current = {s: profile[s]["recent_sessions_per_week"] for s in prefs.focus if s in profile}
    counts = allocate_sessions(prefs, current)
    hard = allocate_hard(prefs, counts)
    volumes = _volumes(prefs, counts, profile)

    weeks = []
    for k in range(BLOCK_WEEKS):
        deload = k == BLOCK_WEEKS - 1
        start = _next_monday(today) + timedelta(weeks=k)
        drafts: list[_Draft] = []
        for s, n in counts.items():
            axis = prefs.focus[s]
            kinds = _kinds(s, axis, n, hard[s], deload)
            long_min = volumes.usual[s] * (DELOAD_FACTOR if deload else 1)
            drafts += _drafts(s, kinds, _split(s, kinds, volumes.weeks[s][k], long_min), axis)
        sessions = [
            _session(d, start + timedelta(days=day), refs) for d, day in zip(drafts, _assign_days(drafts), strict=True)
        ]
        sessions.sort(key=lambda x: (x.date, PLANNED.index(x.sport)))
        minutes = {s: volumes.weeks[s][k] for s in counts}
        weeks.append(Week(k, start, deload, sum(minutes.values()), minutes, sessions))

    warnings = _session_warnings(prefs, counts, hard) + _volume_warnings(volumes, profile)
    return Block(prefs, number, counts, volumes.baseline, refs, weeks, warnings)


def validate_block(block: Block) -> list[str]:
    """Garde-fous. Renvoie la liste des violations (vide = bloc valide)."""
    errors = []
    max_so_far = None
    for w in block.weeks:
        label = f"Semaine {w.index + 1}"
        total = sum(s.duration_min for s in w.sessions)
        if total != w.minutes:
            errors.append(f"{label} : séances ({total} min) ≠ volume prévu ({w.minutes} min)")
        hard = sorted(s.date for s in w.sessions if s.hard)
        if len(hard) > MAX_HARD_PER_WEEK:
            errors.append(f"{label} : {len(hard)} séances intenses (max {MAX_HARD_PER_WEEK})")
        if any((b - a).days < 2 for a, b in zip(hard, hard[1:], strict=False)):
            errors.append(f"{label} : deux séances intenses à moins de 48 h")
        if w.sessions and max(Counter(s.date for s in w.sessions).values()) > MAX_SESSIONS_PER_DAY:
            errors.append(f"{label} : plus de {MAX_SESSIONS_PER_DAY} séances le même jour")
        if max_so_far is not None:
            if w.deload and w.minutes >= max_so_far:
                errors.append(f"{label} : la décharge ({w.minutes} min) n'allège pas la charge")
            elif not w.deload and w.minutes > max_so_far * (1 + MAX_WEEKLY_INCREASE):
                errors.append(f"{label} : {w.minutes} min dépasse +10 % du maximum ({max_so_far} min)")
        max_so_far = max(max_so_far or 0, w.minutes)
    if not block.weeks or not block.weeks[-1].deload:
        errors.append("Le bloc doit se terminer par une semaine de décharge")
    return errors
