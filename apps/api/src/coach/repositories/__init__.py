"""Tout le SQL de l'application, un module par sujet (ADR 0024).

Une fonction prend la connexion, puis `user_id`, et renvoie des lignes typées (`coach.rows`). Pas de règle métier, et
pas de `commit` : c'est l'appelant qui délimite la transaction.
"""
