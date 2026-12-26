"""Ce que les routes partagent : contexte de l'application, connexion à la base, utilisateur connecté."""

from dataclasses import dataclass, field
from sqlite3 import Connection
from typing import Annotated

from fastapi import Cookie, Depends, HTTPException, Request, Response
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from pydantic import BaseModel

from coach import auth, efforts
from coach.config import Settings
from coach.db import connect
from coach.ingest.fit_files import ImportProgress
from coach.ingest.garmin import SyncProgress
from coach.rows import UserRow

SESSION_COOKIE = "coach_session"


class NewUserIn(BaseModel):
    username: str
    password: str
    display_name: str | None = None
    is_admin: bool = False


@dataclass
class Context:
    """Configuration et suivi des tâches de fond, propres à une application (`app.state.context`)."""

    settings: Settings
    # Plans en cours de rédaction par le LLM (tâches de fond du process), pour que l'interface puisse l'afficher.
    narrating: set[int] = field(default_factory=set)
    narrate_errors: dict[int, str] = field(default_factory=dict)
    # Synchros Garmin complètes (tout l'historique), par utilisateur : longues, donc en tâche de fond.
    full_syncs: dict[int, SyncProgress] = field(default_factory=dict)
    file_imports: dict[int, ImportProgress] = field(default_factory=dict)
    effort_scans: dict[int, efforts.ScanProgress] = field(default_factory=dict)


def context(request: Request) -> Context:
    return request.app.state.context


Ctx = Annotated[Context, Depends(context)]


def db(ctx: Ctx):
    # SQLite : une connexion par requête, simple et suffisant pour une famille.
    conn = connect(ctx.settings.db_path)
    try:
        yield conn
    finally:
        conn.close()


Conn = Annotated[Connection, Depends(db)]

# auto_error=False : l'en-tête est facultatif, la session par cookie reste possible.
# Déclaré via HTTPBearer pour que /api/docs propose le bouton « Authorize ».
bearer = HTTPBearer(auto_error=False, description="API key du profil : Authorization: Bearer <api_key>")


def current_user(
    conn: Conn,
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(bearer)] = None,
    coach_session: Annotated[str | None, Cookie()] = None,
) -> UserRow:
    # Une API key fournie est seule prise en compte : une clé invalide n'est pas rattrapée par le cookie.
    if credentials is not None:
        user = auth.user_for_api_key(conn, credentials.credentials)
        if user is None:
            raise HTTPException(401, "API key invalide", headers={"WWW-Authenticate": "Bearer"})
        return user
    user = auth.user_for_session(conn, coach_session) if coach_session else None
    if user is None:
        raise HTTPException(401, "Non connecté")
    return user


User = Annotated[UserRow, Depends(current_user)]


def admin_user(user: User) -> UserRow:
    if not user["is_admin"]:
        raise HTTPException(403, "Réservé aux administrateurs")
    return user


Admin = Annotated[UserRow, Depends(admin_user)]


def public_user(user: UserRow) -> dict:
    """Le compte sans son mot de passe."""
    return {
        "id": user["id"], "username": user["username"], "display_name": user["display_name"],
        "hr_rest": user["hr_rest"], "hr_max": user["hr_max"], "is_admin": user["is_admin"], "api_key": user["api_key"],
    }


def public_user_by_id(conn, user_id: int) -> dict:
    user = auth.user_for_id(conn, user_id)
    if user is None:  # compte supprimé pendant la requête
        raise HTTPException(404)
    return public_user(user)


def open_session(response: Response, conn, ctx: Context, user_id: int) -> None:
    response.set_cookie(
        SESSION_COOKIE, auth.create_session(conn, user_id), max_age=auth.SESSION_DAYS * 86400,
        httponly=True, samesite="lax", secure=ctx.settings.cookie_secure,
    )
