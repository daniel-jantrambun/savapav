"""Installation, connexion et profil de l'utilisateur."""

import logging
from typing import Annotated

from fastapi import APIRouter, Cookie, HTTPException, Response
from pydantic import BaseModel, Field

from coach import auth, service
from coach.api.deps import (
    SESSION_COOKIE,
    Conn,
    Ctx,
    NewUserIn,
    User,
    open_session,
    public_user,
    public_user_by_id,
)

logger = logging.getLogger("coach")

router = APIRouter()


class LoginIn(BaseModel):
    username: str
    password: str


class ProfileIn(BaseModel):
    display_name: str | None = None
    hr_rest: int | None = Field(default=None, ge=30, le=100)
    hr_max: int | None = Field(default=None, ge=120, le=230)


class PasswordIn(BaseModel):
    current_password: str
    new_password: str


@router.get("/setup")
def setup_status(conn: Conn):
    return {"needs_setup": auth.needs_setup(conn)}


@router.post("/setup", status_code=201)
def setup(body: NewUserIn, response: Response, conn: Conn, ctx: Ctx):
    """Possible uniquement tant qu'il n'existe aucun compte ; le compte créé est admin et connecté."""
    try:
        user_id = auth.create_first_admin(conn, body.username.strip(), body.password, body.display_name)
    except auth.AccountError as e:
        raise HTTPException(409, str(e)) from e
    except ValueError as e:
        raise HTTPException(422, str(e)) from e
    open_session(response, conn, ctx, user_id)
    return public_user_by_id(conn, user_id)


@router.post("/login")
def login(body: LoginIn, response: Response, conn: Conn, ctx: Ctx):
    user = auth.authenticate(conn, body.username, body.password)
    if user is None:
        raise HTTPException(401, "Identifiants invalides")
    open_session(response, conn, ctx, user["id"])
    return public_user(user)


@router.post("/logout", status_code=204)
def logout(response: Response, conn: Conn, coach_session: Annotated[str | None, Cookie()] = None):
    if coach_session:
        auth.delete_session(conn, coach_session)
    response.delete_cookie(SESSION_COOKIE)


@router.get("/me")
def me(user: User):
    logger.info("Utilisateur %s (%s) a accédé à /me", user["username"], user["id"])
    return public_user(user)


@router.patch("/me")
def update_me(body: ProfileIn, user: User, conn: Conn):
    service.update_profile(conn, user["id"], **body.model_dump())
    return public_user_by_id(conn, user["id"])


@router.patch("/me/apikey")
def regenerate_api_key(user: User, conn: Conn):
    """Génère une nouvelle clé côté serveur ; l'ancienne cesse aussitôt de fonctionner."""
    service.regenerate_api_key(conn, user["id"])
    return public_user_by_id(conn, user["id"])


@router.post("/me/password", status_code=204)
def change_password(body: PasswordIn, user: User, conn: Conn):
    if not auth.verify_password(body.current_password, user["password_hash"]):
        raise HTTPException(403, "Mot de passe actuel incorrect")
    try:
        auth.set_password(conn, user["username"], body.new_password)
    except ValueError as e:
        raise HTTPException(422, str(e)) from e
