"""Plans enregistrés, vus depuis le service. Chaque écriture est relue par une autre connexion : sans `commit`, elle
serait invisible."""

from datetime import date

import pytest

from coach import service
from coach.multisport import Preferences
from coach.planner import Goal

TODAY = date(2026, 12, 26)
GOAL = Goal(10, 2700, date(2027, 3, 7), 3)


def test_created_plan_is_saved(conn, other, alice):
    plan_id, plan = service.create_plan(conn, alice["id"], GOAL, TODAY)
    saved = service.get_plan(other, alice["id"], plan_id)
    assert saved["mode"] == "race" and saved["goal"]["distance_km"] == 10
    assert [w["volume_km"] for w in saved["weeks"]] == [w["volume_km"] for w in plan["weeks"]]
    assert [(p["id"], p["goal"]["mode"]) for p in service.list_plans(other, alice["id"])] == [(plan_id, "race")]


def test_block_number_follows_the_last_one(conn, other, alice, bob):
    prefs = Preferences({"run": "maintien"}, 3)
    first, _ = service.create_block(conn, alice, prefs, TODAY)
    second, block = service.create_block(conn, alice, prefs, TODAY)
    assert block["number"] == 2
    assert service.get_plan(other, alice["id"], second)["goal"]["block"] == 2
    # Supprimer un ancien bloc ne change pas la numérotation ; chacun a la sienne.
    service.delete_plan(conn, alice["id"], first)
    assert service.create_block(conn, alice, prefs, TODAY)[1]["number"] == 3
    assert service.create_block(conn, bob, prefs, TODAY)[1]["number"] == 1


def test_plans_are_private(conn, other, alice, bob):
    plan_id, _ = service.create_plan(conn, alice["id"], GOAL, TODAY)
    assert service.get_plan(conn, bob["id"], plan_id) is None
    assert service.list_plans(conn, bob["id"]) == []
    assert service.delete_plan(conn, bob["id"], plan_id) is False
    with pytest.raises(KeyError):
        service.narrate_plan(conn, None, bob["id"], plan_id)
    assert service.get_plan(other, alice["id"], plan_id) is not None


def test_deleted_plan_is_gone(conn, other, alice):
    plan_id, _ = service.create_plan(conn, alice["id"], GOAL, TODAY)
    assert service.delete_plan(conn, alice["id"], plan_id) is True
    assert service.get_plan(other, alice["id"], plan_id) is None
    assert service.delete_plan(conn, alice["id"], plan_id) is False


def test_narration_is_saved_week_by_week(conn, other, settings, alice, monkeypatch):
    plan_id, _ = service.create_plan(conn, alice["id"], GOAL, TODAY)

    def narrate(week, *args, **kwargs):
        if week["index"] == 2:
            raise TimeoutError("LLM trop lent")
        return f"texte {week['index']}"

    monkeypatch.setattr(service, "narrate_week", narrate)
    with pytest.raises(TimeoutError):
        service.narrate_plan(conn, settings, alice["id"], plan_id)
    texts = [w["text"] for w in service.get_plan(other, alice["id"], plan_id)["weeks"]]
    assert texts[:3] == ["texte 0", "texte 1", None]

    # Rédiger de nouveau une semaine remplace son texte.
    monkeypatch.setattr(service, "narrate_week", lambda *args, **kwargs: "nouveau")
    assert service.narrate_plan(conn, settings, alice["id"], plan_id, [1]) == 1
    texts = [w["text"] for w in service.get_plan(other, alice["id"], plan_id)["weeks"]]
    assert texts[:3] == ["texte 0", "nouveau", None]


def test_narration_stops_if_the_plan_disappears(conn, other, settings, alice, monkeypatch):
    plan_id, _ = service.create_plan(conn, alice["id"], GOAL, TODAY)
    calls = []

    def narrate(week, *args, **kwargs):
        calls.append(week["index"])
        service.delete_plan(other, alice["id"], plan_id)
        return "texte"

    monkeypatch.setattr(service, "narrate_week", narrate)
    with pytest.raises(KeyError):
        service.narrate_plan(conn, settings, alice["id"], plan_id)
    assert calls == [0]
