"""Plans de course et blocs multisport, rédaction par le LLM."""

from datetime import date

from fastapi import APIRouter, BackgroundTasks, HTTPException
from pydantic import BaseModel, Field

from coach import service
from coach.api.deps import Conn, Ctx, User
from coach.db import connect
from coach.multisport import Preferences
from coach.planner import Goal

router = APIRouter()


class GoalIn(BaseModel):
    distance_km: float = Field(gt=0, le=100)
    target_time_s: int = Field(gt=0)
    race_date: date
    runs_per_week: int = Field(default=4, ge=3, le=6)


class BlockIn(BaseModel):
    focus: dict[str, str]  # sport (run | bike | swim | gym) → axe d'amélioration
    sessions_per_week: int = Field(default=5, ge=1, le=12)


@router.get("/plans")
def list_plans(user: User, conn: Conn):
    return service.list_plans(conn, user["id"])


@router.post("/plans", status_code=201)
def create_plan(goal: GoalIn, user: User, conn: Conn):
    try:
        plan_id, plan = service.create_plan(conn, user["id"], Goal(**goal.model_dump()), date.today())
    except (ValueError, service.InvalidPlan) as e:
        raise HTTPException(422, str(e)) from e
    return {"id": plan_id, **plan}


@router.post("/plans/multisport", status_code=201)
def create_block(body: BlockIn, user: User, conn: Conn):
    try:
        plan_id, plan = service.create_block(conn, user, Preferences(**body.model_dump()), date.today())
    except (ValueError, service.InvalidPlan) as e:
        raise HTTPException(422, str(e)) from e
    return {"id": plan_id, **plan}


@router.get("/plans/{plan_id}")
def get_plan(plan_id: int, user: User, conn: Conn, ctx: Ctx):
    plan = service.get_plan(conn, user["id"], plan_id)
    if plan is None:
        raise HTTPException(404)
    return {**plan, "narrating": plan_id in ctx.narrating, "narrate_error": ctx.narrate_errors.get(plan_id)}


@router.delete("/plans/{plan_id}", status_code=204)
def delete_plan(plan_id: int, user: User, conn: Conn, ctx: Ctx):
    if plan_id in ctx.narrating:
        raise HTTPException(409, "Rédaction en cours : réessayez une fois terminée")
    if not service.delete_plan(conn, user["id"], plan_id):
        raise HTTPException(404)
    ctx.narrate_errors.pop(plan_id, None)


@router.post("/plans/{plan_id}/narrate", status_code=202)
def narrate(plan_id: int, user: User, conn: Conn, ctx: Ctx, background: BackgroundTasks,
            weeks: list[int] | None = None):
    if service.get_plan(conn, user["id"], plan_id) is None:
        raise HTTPException(404)
    if plan_id in ctx.narrating:
        raise HTTPException(409, "Rédaction déjà en cours")
    ctx.narrating.add(plan_id)
    ctx.narrate_errors.pop(plan_id, None)

    # 1 à 2 min par semaine sur le NAS : on rend la main tout de suite.
    def run():
        bg_conn = connect(ctx.settings.db_path)
        try:
            service.narrate_plan(bg_conn, ctx.settings, user["id"], plan_id, weeks)
        except Exception as e:  # LLM injoignable, timeout... : remonté à l'interface
            ctx.narrate_errors[plan_id] = f"Rédaction impossible, le LLM local ne répond pas ({e})"
        finally:
            bg_conn.close()
            ctx.narrating.discard(plan_id)

    background.add_task(run)
    return {"status": "en cours"}
