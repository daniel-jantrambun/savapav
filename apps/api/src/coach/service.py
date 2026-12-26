"""Opérations partagées entre l'API et la CLI. Tout est filtré par utilisateur."""

import json
import logging
import secrets
import string
from dataclasses import asdict
from datetime import date, timedelta
from sqlite3 import Connection

from opentelemetry import trace

from coach import efforts, performance
from coach.activity import detail as fit_detail
from coach.config import Settings
from coach.llm import narrate_week
from coach.load import daily_loads, fitness_series, recent_weekly_km
from coach.multisport import Preferences, build_block, validate_block
from coach.planner import Goal, build_plan, validate_plan
from coach.repositories import activities as activities_repo
from coach.repositories import plans
from coach.rows import ActivityRow
from coach.sports import analyze, category, category_stats, stats_start, weeks_since
from coach.telemetry import tracer

logging.basicConfig(level=logging.INFO)


class InvalidPlan(Exception):
    pass


def activities(conn: Connection, user_id: int, since: date | None = None, hidden: bool = True) -> list[ActivityRow]:
    """`hidden` : inclure les activités masquées (oui par défaut : la charge et les plans en tiennent compte)."""
    return activities_repo.find(conn, user_id, since, hidden)


# Enchaînements nommés ; les autres fichiers à plusieurs disciplines sont des « multisport ».
MULTISPORT_KINDS = {
    ("swim", "bike", "run"): "triathlon",
    ("run", "bike", "run"): "duathlon",
    ("swim", "run"): "aquathlon",
}


def multisport_groups(conn, user_id: int) -> dict[str, dict]:
    """Par identifiant d'activité, la séance multisport (triathlon...) dont elle fait partie. Les disciplines d'un
    fichier FIT multisport sont importées comme des activités distinctes partageant le même fichier."""
    groups: dict[str, list[dict]] = {}
    for row in activities_repo.sharing_a_file(conn, user_id):
        groups.setdefault(row["file_path"], []).append(
            {"id": row["id"], "category": category(row["sport"], row["sub_sport"])}
        )
    result = {}
    for parts in groups.values():
        kind = MULTISPORT_KINDS.get(tuple(p["category"] for p in parts), "multisport")
        for position, part in enumerate(parts, start=1):
            result[part["id"]] = {"kind": kind, "position": position, "count": len(parts), "parts": parts}
    return result


def _with_multisport(conn, user_id: int, rows: list[dict]) -> list[dict]:
    groups = multisport_groups(conn, user_id)
    return [{**a, "multisport": groups.get(a["id"])} for a in rows]


def activities_with_category(conn, user_id: int, cat: str | None = None, limit: int | None = None,
                             offset: int = 0, hidden: bool = False) -> list[dict]:
    rows = [
        {**a, "category": category(a["sport"], a.get("sub_sport"))} for a in activities(conn, user_id, hidden=hidden)
    ]
    if cat:
        rows = [a for a in rows if a["category"] == cat]
    rows = rows[offset:]
    return _with_multisport(conn, user_id, rows[:limit] if limit else rows)


def activities_with_category_and_weeks(conn: Connection, user_id: int, cat: str, weeks: int,
                                       limit: int | None = None, hidden: bool = False) -> list[dict]:
    """Activités d'une catégorie sur `weeks` semaines (0 : tout l'historique), les `limit` plus récentes."""
    since = stats_start(date.today(), weeks) if weeks else None
    rows = [
        {**a, "category": cat} for a in activities(conn, user_id, since=since, hidden=hidden)
        if category(a["sport"], a["sub_sport"]) == cat
    ]
    return _with_multisport(conn, user_id, rows[:limit] if limit else rows)


def set_hidden(conn, user_id: int, activity_id: str, hidden: bool) -> bool:
    """Masque ou réaffiche une activité. Faux si elle n'existe pas (ou appartient à un autre)."""
    changed = activities_repo.set_hidden(conn, user_id, activity_id, hidden)
    conn.commit()
    return changed


def delete_activities(conn, user_id: int) -> int:
    """Vide les activités de l'utilisateur en base. Les fichiers FIT restent sur le disque : la prochaine
    synchro Garmin réimporte ceux qu'elle a téléchargés."""
    deleted = activities_repo.delete_all(conn, user_id)
    conn.commit()
    return deleted


def activity_detail(conn, user: dict, activity_id: str) -> dict | None:
    activity = activities_repo.get(conn, user["id"], activity_id)
    if activity is None:
        return None
    cat = category(activity["sport"], activity["sub_sport"])
    return {
        **{k: v for k, v in activity.items() if k != "file_path"},  # chemin sur le NAS : inutile côté interface
        "multisport": multisport_groups(conn, user["id"]).get(activity_id),
        "category": cat,
        **fit_detail(activity, cat, user["hr_rest"], user["hr_max"]),
    }


def first_days(conn, user_id: int, hidden: bool = False) -> dict[str, date]:
    """Date de la toute première activité de chaque type (masquées comprises si `hidden`)."""
    firsts: dict[str, date] = {}
    for row in activities_repo.first_by_sport(conn, user_id, hidden):
        cat, day = category(row["sport"], row["sub_sport"]), date.fromisoformat(row["first_start"][:10])
        firsts[cat] = min(firsts.get(cat, day), day)
    return firsts


def stats(conn, user: dict, today: date, weeks: int, hidden: bool = False, monthly: bool | None = None) -> dict:
    """`weeks` = 0 : tout l'historique, depuis la première activité (au moins 4 semaines).
    `hidden` : compter les activités masquées. `monthly` : imposer (ou non) le regroupement par mois."""
    firsts = first_days(conn, user["id"], hidden)
    if weeks == 0:
        weeks = max(4, weeks_since(min(firsts.values()), today)) if firsts else 4
    recent = activities(conn, user["id"], since=stats_start(today, weeks, monthly), hidden=hidden)
    return {"weeks": weeks, "categories": category_stats(recent, today, weeks, firsts, monthly)}


def load_series(conn, user: dict, until: date) -> list:
    loads = daily_loads(activities(conn, user["id"]), user["hr_rest"], user["hr_max"])
    return fitness_series(loads, until=until)


def update_profile(conn, user_id: int, **fields) -> None:
    allowed = {k: v for k, v in fields.items() if k in ("display_name", "hr_rest", "hr_max") and v is not None}
    if allowed:
        assignments = ", ".join(f"{k} = :{k}" for k in allowed)
        conn.execute(f"UPDATE users SET {assignments} WHERE id = :id", {**allowed, "id": user_id})
        conn.commit()


API_KEY_ALPHABET = string.ascii_letters + string.digits
API_KEY_LENGTH = 32


def regenerate_api_key(conn, user_id: int) -> str:
    api_key = "".join(secrets.choice(API_KEY_ALPHABET) for _ in range(API_KEY_LENGTH))
    conn.execute("UPDATE users SET api_key = ? WHERE id = ?", (api_key, user_id))
    conn.commit()
    return api_key


def _save_plan(conn: Connection, user_id: int, goal: dict, plan: dict) -> int:
    plan_id = plans.insert(conn, user_id, json.dumps(goal, default=str), json.dumps(plan))
    conn.commit()
    return plan_id


def create_plan(conn: Connection, user_id: int, goal: Goal, today: date) -> tuple[int, dict]:
    current = recent_weekly_km(activities(conn, user_id), goal.sport, today)
    plan = build_plan(goal, current, start=today)
    errors = validate_plan(plan)
    if errors:
        raise InvalidPlan("; ".join(errors))
    plan_dict = json.loads(json.dumps(plan.to_dict(), default=str))
    return _save_plan(conn, user_id, asdict(goal), plan_dict), plan_dict


def analysis(conn, user: dict, today: date) -> dict:
    """Ce que la personne fait, sport par sport, sur les 8 dernières semaines."""
    return analyze(activities(conn, user["id"]), today, user["hr_rest"], user["hr_max"])


def create_block(conn: Connection, user: dict, prefs: Preferences, today: date) -> tuple[int, dict]:
    """Bloc multisport de 4 semaines, recalculé à partir des activités réelles à chaque nouveau bloc."""
    # Numéro à la suite du dernier bloc (pas du nombre de blocs : un bloc peut avoir été supprimé).
    previous = plans.last_block_number(conn, user["id"])
    block = build_block(prefs, analysis(conn, user, today), today, number=previous + 1)
    errors = validate_block(block)
    if errors:
        raise InvalidPlan("; ".join(errors))
    plan_dict = json.loads(json.dumps(block.to_dict(), default=str))
    goal = {"mode": "multisport", **asdict(prefs), "block": block.number, "start": str(block.weeks[0].start)}
    return _save_plan(conn, user["id"], goal, plan_dict), plan_dict


def list_plans(conn: Connection, user_id: int) -> list[dict]:
    # Les plans antérieurs au multisport n'ont pas de mode : ce sont des plans course.
    return [{"id": r["id"], "created_at": r["created_at"], "goal": {"mode": "race", **json.loads(r["goal_json"])}}
            for r in plans.summaries(conn, user_id)]


def delete_plan(conn: Connection, user_id: int, plan_id: int) -> bool:
    """Supprime un plan et ses textes rédigés (cascade). False si le plan n'existe pas pour cet utilisateur."""
    deleted = plans.delete(conn, user_id, plan_id)
    conn.commit()
    return deleted


def get_plan(conn: Connection, user_id: int, plan_id: int) -> dict | None:
    row = plans.get(conn, user_id, plan_id)
    if row is None:
        return None
    texts = plans.texts(conn, user_id, plan_id)
    plan = {"mode": "race", **json.loads(row["plan_json"])}
    plan["goal"] = {"mode": plan["mode"], **json.loads(row["goal_json"])}
    for week in plan["weeks"]:
        week["text"] = texts.get(week["index"])
    return {"id": row["id"], "created_at": row["created_at"], **plan}


@tracer.start_as_current_span("plan.narrate")
def narrate_plan(conn: Connection, settings: Settings, user_id: int, plan_id: int,
                 weeks: list[int] | None = None) -> int:
    """Fait rédiger les semaines demandées (toutes par défaut). Renvoie le nombre de semaines rédigées."""
    span = trace.get_current_span()
    span.set_attributes({"user.id": user_id, "plan.id": plan_id})
    plan = get_plan(conn, user_id, plan_id)
    if plan is None:
        raise KeyError(plan_id)
    done = 0
    for week in plan["weeks"]:
        if weeks is not None and week["index"] not in weeks:
            continue
        text = narrate_week(week, settings.llm_base_url, settings.llm_model, settings.llm_timeout_s,
                            multisport=plan["mode"] == "multisport")
        if not plans.save_text(conn, user_id, plan_id, week["index"], text, settings.llm_model):
            raise KeyError(plan_id)  # supprimé pendant la rédaction
        conn.commit()
        done += 1
    span.set_attribute("plan.weeks_narrated", done)
    return done


def _performance_key(conn, user: dict, today: date) -> tuple:
    """Change dès que les activités, leurs meilleurs efforts ou les FC du profil changent."""
    return (*activities_repo.fingerprint(conn, user["id"]), user["hr_rest"], user["hr_max"], today)


_predictors: dict[int, tuple[tuple, performance.Predictor]] = {}


def predictor(conn, user: dict, today: date) -> performance.Predictor:
    """Modèle de prédiction de l'utilisateur, recalculé seulement quand ses données changent."""
    key = _performance_key(conn, user, today)
    cached = _predictors.get(user["id"])
    if cached is None or cached[0] != key:
        # Entraînement XGBoost : seulement quand les données changent, mais plusieurs secondes sur le NAS.
        with tracer.start_as_current_span("performance.train", attributes={"user.id": user["id"]}) as span:
            model = performance.Predictor(activities(conn, user["id"], hidden=False),
                                          efforts.efforts(conn, user["id"]), user["hr_rest"], user["hr_max"], today)
            span.set_attribute("performance.method", str(model.method))
        cached = _predictors[user["id"]] = (key, model)
    return cached[1]


def performance_summary(conn, user: dict, today: date) -> dict:
    """Temps estimés du jour, méthode retenue et son erreur mesurée, courbe de progression, records."""
    model = predictor(conn, user, today)
    tomorrow = today + timedelta(days=1)  # « aujourd'hui » : séances du jour comprises
    predictions = [p for d in performance.PREDICTED_M if (p := model.predict(tomorrow, d)) is not None]
    return {
        "method": model.method,
        "xgboost_available": model.xgboost_available,
        "evaluation": model.evaluation,
        "error": model.error,
        "predictions": predictions,
        "curve": model.curve(today),
        "records": performance.records(efforts.efforts(conn, user["id"]), today),
    }


def check_goal(conn, user: dict, distance_km: float, target_time_s: int, race_date: date, today: date) -> dict:
    model = predictor(conn, user, today)
    prediction = model.predict(today + timedelta(days=1), distance_km * 1000)
    if prediction is None:
        return {"verdict": None}
    return {**performance.check_goal(prediction["time_s"], target_time_s, race_date, today), "error": model.error,
            "source": prediction["source"]}
