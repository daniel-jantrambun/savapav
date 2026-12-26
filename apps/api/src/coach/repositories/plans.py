"""Plans enregistrés (`plans`) et textes rédigés de leurs semaines (`plan_texts`)."""

from sqlite3 import Connection
from typing import cast

from coach.rows import PlanRow, PlanSummaryRow


def insert(conn: Connection, user_id: int, goal_json: str, plan_json: str) -> int:
    cur = conn.execute(
        "INSERT INTO plans (user_id, goal_json, plan_json) VALUES (?, ?, ?)", (user_id, goal_json, plan_json)
    )
    return cast(int, cur.lastrowid)  # toujours renseigné après un INSERT


def get(conn: Connection, user_id: int, plan_id: int) -> PlanRow | None:
    row = conn.execute("SELECT * FROM plans WHERE id = ? AND user_id = ?", (plan_id, user_id)).fetchone()
    return cast(PlanRow, dict(row)) if row else None


def summaries(conn: Connection, user_id: int) -> list[PlanSummaryRow]:
    """Du plus récent au plus ancien."""
    rows = conn.execute(
        "SELECT id, created_at, goal_json FROM plans WHERE user_id = ? ORDER BY id DESC", (user_id,)
    )
    return [cast(PlanSummaryRow, dict(r)) for r in rows]


def last_block_number(conn: Connection, user_id: int) -> int:
    """Numéro du dernier bloc multisport, 0 s'il n'y en a pas."""
    return conn.execute(
        "SELECT MAX(json_extract(goal_json, '$.block')) FROM plans WHERE user_id = ?"
        " AND json_extract(goal_json, '$.mode') = 'multisport'",
        (user_id,),
    ).fetchone()[0] or 0


def delete(conn: Connection, user_id: int, plan_id: int) -> bool:
    """Supprime le plan et ses textes (cascade). Faux s'il n'existe pas pour cet utilisateur."""
    return conn.execute("DELETE FROM plans WHERE id = ? AND user_id = ?", (plan_id, user_id)).rowcount > 0


def texts(conn: Connection, user_id: int, plan_id: int) -> dict[int, str]:
    """Texte de chaque semaine déjà rédigée, par numéro de semaine."""
    rows = conn.execute(
        "SELECT t.week, t.text FROM plan_texts t JOIN plans p ON p.id = t.plan_id WHERE p.id = ? AND p.user_id = ?",
        (plan_id, user_id),
    )
    return {r["week"]: r["text"] for r in rows}


def save_text(conn: Connection, user_id: int, plan_id: int, week: int, text: str, model: str) -> bool:
    """Enregistre ou remplace le texte d'une semaine. Faux si le plan n'existe pas pour cet utilisateur."""
    return conn.execute(
        "INSERT OR REPLACE INTO plan_texts (plan_id, week, text, model)"
        " SELECT id, ?, ?, ? FROM plans WHERE id = ? AND user_id = ?",
        (week, text, model, plan_id, user_id),
    ).rowcount > 0
