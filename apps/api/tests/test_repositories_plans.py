from coach.repositories import plans


def test_no_commit(conn, other, alice):
    """La transaction appartient à l'appelant."""
    plan_id = plans.insert(conn, alice["id"], "{}", "{}")
    plans.save_text(conn, alice["id"], plan_id, 0, "texte", "modèle")
    assert plans.get(conn, alice["id"], plan_id) is not None
    assert plans.get(other, alice["id"], plan_id) is None
    conn.rollback()
    assert plans.get(conn, alice["id"], plan_id) is None


def test_texts_are_private(conn, alice, bob):
    plan_id = plans.insert(conn, alice["id"], "{}", "{}")
    assert plans.save_text(conn, bob["id"], plan_id, 0, "intrus", "modèle") is False
    assert plans.save_text(conn, alice["id"], plan_id, 0, "texte", "modèle") is True
    assert plans.texts(conn, bob["id"], plan_id) == {}
    assert plans.texts(conn, alice["id"], plan_id) == {0: "texte"}


def test_last_block_number_ignores_race_plans(conn, alice):
    assert plans.last_block_number(conn, alice["id"]) == 0
    plans.insert(conn, alice["id"], '{"mode": "multisport", "block": 4}', "{}")
    plans.insert(conn, alice["id"], '{"distance_km": 10}', "{}")
    assert plans.last_block_number(conn, alice["id"]) == 4
