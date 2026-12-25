"""Compte Garmin : connexion et synchronisation."""

from fastapi import APIRouter, BackgroundTasks, HTTPException
from pydantic import BaseModel

from coach.api.deps import Conn, Ctx, User
from coach.db import connect
from coach.ingest import garmin

router = APIRouter()


class GarminLoginIn(BaseModel):
    email: str
    password: str


class GarminMfaIn(BaseModel):
    code: str


@router.get("/me/garmin")
def garmin_status(user: User, conn: Conn):
    return garmin.status(conn, user["id"])


@router.post("/me/garmin")
def garmin_connect(body: GarminLoginIn, user: User, conn: Conn, ctx: Ctx):
    """Le mot de passe Garmin sert uniquement à obtenir des jetons ; il n'est jamais stocké."""
    try:
        return {"status": garmin.start_login(conn, user["id"], body.email, body.password, ctx.settings.secret_key)}
    except garmin.GarminError as e:
        raise HTTPException(400, str(e)) from e


@router.post("/me/garmin/mfa")
def garmin_mfa(body: GarminMfaIn, user: User, conn: Conn, ctx: Ctx):
    try:
        garmin.complete_mfa(conn, user["id"], body.code, ctx.settings.secret_key)
    except garmin.GarminError as e:
        raise HTTPException(400, str(e)) from e
    return {"status": "connected"}


@router.delete("/me/garmin", status_code=204)
def garmin_disconnect(user: User, conn: Conn):
    garmin.disconnect(conn, user["id"])


@router.post("/me/garmin/sync")
def garmin_sync(user: User, conn: Conn, ctx: Ctx, limit: int = 50):
    if (current := ctx.full_syncs.get(user["id"])) and current.running:
        raise HTTPException(409, "Synchronisation complète en cours")
    try:
        imported, skipped = garmin.sync(conn, user["id"], ctx.settings.fit_dir, ctx.settings.secret_key, limit)
    except garmin.GarminError as e:
        raise HTTPException(502, str(e)) from e
    return {"imported": imported, "skipped": skipped}


@router.get("/me/garmin/sync-all")
def garmin_sync_all_status(user: User, ctx: Ctx):
    progress = ctx.full_syncs.get(user["id"])
    return progress.to_dict() if progress else {"phase": None, "running": False}


@router.post("/me/garmin/sync-all", status_code=202)
def garmin_sync_all(user: User, conn: Conn, ctx: Ctx, background: BackgroundTasks):
    """Tout l'historique Garmin, en tâche de fond (20 à 40 min pour 1 000 activités) : suivi par GET."""
    if not garmin.status(conn, user["id"])["connected"]:
        raise HTTPException(400, "Compte Garmin non connecté")
    if (current := ctx.full_syncs.get(user["id"])) and current.running:
        raise HTTPException(409, "Synchronisation complète déjà en cours")
    progress = ctx.full_syncs[user["id"]] = garmin.SyncProgress()

    def run():
        bg_conn = connect(ctx.settings.db_path)
        try:
            garmin.sync(bg_conn, user["id"], ctx.settings.fit_dir, ctx.settings.secret_key,
                        full=True, progress=progress)
        except Exception as e:  # déjà noté dans `progress` par la synchro, sauf erreur avant son démarrage
            if progress.running:
                progress.finish(str(e))
        finally:
            bg_conn.close()

    background.add_task(run)
    return progress.to_dict()
