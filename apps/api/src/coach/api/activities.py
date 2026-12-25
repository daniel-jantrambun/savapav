"""Activités, import de fichiers, statistiques et charge."""

import logging
import shutil
from datetime import UTC, date, datetime
from pathlib import Path
from typing import Literal

from fastapi import APIRouter, BackgroundTasks, HTTPException, Query, UploadFile
from pydantic import BaseModel

from coach import service
from coach.api.deps import Conn, Ctx, User
from coach.db import connect
from coach.ingest.fit_files import ImportProgress, import_directory

logger = logging.getLogger("coach")

router = APIRouter()


class ActivityPatchIn(BaseModel):
    hidden: bool


@router.get("/activities")
def list_activities(u: User, conn: Conn, limit: int = 50, category: str | None = None,
                    offset: int = Query(default=0, ge=0), hidden: bool = False):
    # hidden : inclure les activités masquées.
    logger.info("Utilisateur %s (%s) a accédé à /activities", u["username"], u["id"])
    return service.activities_with_category(conn, u["id"], category, limit, offset, hidden)


@router.get("/activities/category")
def list_activities_by_category(user: User, conn: Conn, limit: int = 50, category: str | None = None,
                                weeks: int = 26, hidden: bool = False):
    return service.activities_with_category_and_weeks(conn, user["id"], category, weeks, limit, hidden)


@router.delete("/activities")
def delete_activities(user: User, conn: Conn, ctx: Ctx):
    running = [p for p in (ctx.file_imports.get(user["id"]), ctx.full_syncs.get(user["id"])) if p and p.running]
    if running:
        raise HTTPException(409, "Import ou synchronisation en cours : réessayez une fois terminé")
    return {"deleted": service.delete_activities(conn, user["id"])}


# Avant /activities/{activity_id}, qui capterait sinon « import ».
@router.get("/activities/import")
def import_file_status(user: User, ctx: Ctx):
    progress = ctx.file_imports.get(user["id"])
    return progress.to_dict() if progress else {"running": False}


@router.post("/activities/import", status_code=202)
def import_file(file: UploadFile, user: User, ctx: Ctx, background: BackgroundTasks):
    """Import d'un .fit, ou d'un .zip (export complet Garmin compris), en tâche de fond : suivi par GET.
    Un export complet prend plusieurs minutes, au-delà du délai du reverse proxy (504 de Web Station)."""
    name = Path(file.filename or "upload").name
    if not name.lower().endswith((".fit", ".zip")):
        raise HTTPException(422, "Fichier .fit ou .zip attendu")
    if (current := ctx.file_imports.get(user["id"])) and current.running:
        raise HTTPException(409, "Import déjà en cours")
    target = ctx.settings.fit_dir / str(user["id"]) / "uploads" / datetime.now(UTC).strftime("%Y%m%dT%H%M%S%f")
    target.mkdir(parents=True)
    with (target / name).open("wb") as out:
        shutil.copyfileobj(file.file, out)
    progress = ctx.file_imports[user["id"]] = ImportProgress()

    def run():
        bg_conn = connect(ctx.settings.db_path)
        try:
            import_directory(bg_conn, user["id"], target, progress=progress)
            progress.finish()
        except Exception as e:
            progress.finish(f"Import interrompu : {e}")
        finally:
            bg_conn.close()

    background.add_task(run)
    return progress.to_dict()


@router.get("/activities/{activity_id}")
def get_activity(activity_id: str, user: User, conn: Conn):
    detail = service.activity_detail(conn, user, activity_id)
    if detail is None:
        raise HTTPException(404)
    return detail


@router.patch("/activities/{activity_id}")
def update_activity(activity_id: str, body: ActivityPatchIn, user: User, conn: Conn):
    if not service.set_hidden(conn, user["id"], activity_id, body.hidden):
        raise HTTPException(404)
    return {"hidden": body.hidden}


@router.get("/stats")
def stats(user: User, conn: Conn, weeks: int = Query(default=26, ge=0), hidden: bool = False,
          by: Literal["auto", "week", "month"] = "auto"):
    # 0 : tout l'historique.
    if 0 < weeks < 4:
        raise HTTPException(422, "Au moins 4 semaines")
    # by : regroupement par semaine ou par mois ; auto = par mois au-delà de 5 ans.
    monthly = None if by == "auto" else by == "month"
    return service.stats(conn, user, date.today(), weeks, hidden, monthly)


@router.get("/load")
def load(user: User, conn: Conn, days: int = 120):
    return service.load_series(conn, user, until=date.today())[-days:]


@router.get("/analysis")
def analysis(user: User, conn: Conn):
    return service.analysis(conn, user, date.today())
