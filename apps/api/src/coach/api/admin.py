"""Administration des comptes (admins uniquement)."""

import shutil

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from coach import auth
from coach.api.deps import Admin, Conn, Ctx, NewUserIn, public_user

router = APIRouter()


class ResetPasswordIn(BaseModel):
    new_password: str


@router.get("/admin/users")
def admin_list_users(_: Admin, conn: Conn):
    return auth.list_users(conn)


@router.post("/admin/users", status_code=201)
def admin_create_user(body: NewUserIn, _: Admin, conn: Conn):
    try:
        user_id = auth.create_user(conn, body.username.strip(), body.password, body.display_name, body.is_admin)
    except auth.AccountError as e:
        raise HTTPException(409, str(e)) from e
    except ValueError as e:
        raise HTTPException(422, str(e)) from e
    return public_user(auth.user_for_id(conn, user_id))


@router.delete("/admin/users/{user_id}", status_code=204)
def admin_delete_user(user_id: int, admin: Admin, conn: Conn, ctx: Ctx):
    try:
        auth.delete_user(conn, user_id, acting_user_id=admin["id"])
    except KeyError as e:
        raise HTTPException(404) from e
    except auth.AccountError as e:
        raise HTTPException(409, str(e)) from e
    # Les données en base partent en cascade ; restent les fichiers FIT importés.
    shutil.rmtree(ctx.settings.fit_dir / str(user_id), ignore_errors=True)


@router.post("/admin/users/{user_id}/password", status_code=204)
def admin_reset_password(user_id: int, body: ResetPasswordIn, _: Admin, conn: Conn):
    try:
        auth.set_password_for_id(conn, user_id, body.new_password)
    except KeyError as e:
        raise HTTPException(404) from e
    except ValueError as e:
        raise HTTPException(422, str(e)) from e
