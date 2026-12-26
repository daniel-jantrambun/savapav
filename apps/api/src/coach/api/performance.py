"""Prédiction de performance et analyse des meilleurs efforts."""

from datetime import date

from fastapi import APIRouter, BackgroundTasks, HTTPException, Query

from coach import efforts, service
from coach.api.deps import Conn, Context, Ctx, User
from coach.db import connect
from coach.rows import UserRow

router = APIRouter()


def scanning(user: UserRow, conn, ctx: Context, background: BackgroundTasks) -> dict | None:
    """Analyse des meilleurs efforts en cours, ou lancée s'il reste des courses à analyser (tâche de fond :
    tout un historique prend plusieurs minutes sur le NAS). None quand tout est à jour."""
    current = ctx.effort_scans.get(user["id"])
    if current and current.running:
        return current.to_dict()
    todo = len(efforts.pending(conn, user["id"]))
    if not todo:
        return None
    progress = ctx.effort_scans[user["id"]] = efforts.ScanProgress(total=todo)

    def run():
        bg_conn = connect(ctx.settings.db_path)
        try:
            efforts.scan_pending(bg_conn, user["id"], progress)
            progress.finish()
        except Exception as e:
            progress.finish(f"Analyse interrompue : {e}")
        finally:
            bg_conn.close()

    background.add_task(run)
    return progress.to_dict()


@router.get("/performance")
def performance(user: User, conn: Conn, ctx: Ctx, background: BackgroundTasks):
    if (scan := scanning(user, conn, ctx, background)) is not None:
        return {"status": "scanning", "scan": scan}
    last = ctx.effort_scans.get(user["id"])
    return {"status": "ready", "scan_error": last.error if last else None,
            **service.performance_summary(conn, user, date.today())}


@router.post("/performance/rescan", status_code=202)
def performance_rescan(user: User, conn: Conn, ctx: Ctx, background: BackgroundTasks):
    """Recalcule les meilleurs efforts de toutes les courses (après un changement de calcul, ou pour vérifier)."""
    if (current := ctx.effort_scans.get(user["id"])) and current.running:
        raise HTTPException(409, "Analyse déjà en cours")
    efforts.reset(conn, user["id"])
    return {"status": "scanning", "scan": scanning(user, conn, ctx, background)}


@router.get("/performance/goal")
def performance_goal(user: User, conn: Conn, ctx: Ctx, background: BackgroundTasks, race_date: date,
                     distance_km: float = Query(gt=0, le=100), target_time_s: int = Query(gt=0)):
    if scanning(user, conn, ctx, background) is not None:
        return {"verdict": None, "scanning": True}
    return service.check_goal(conn, user, distance_km, target_time_s, race_date, date.today())
