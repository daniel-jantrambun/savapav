# 0008 — Import : export Garmin et garminconnect, Strava exclu

- **Statut** : acceptée
- **Date** : 2026-10

## Contexte

L'API Strava est limitée à 100 requêtes / 15 min et 1 000 / jour, et ses conditions interdisent depuis fin 2024
l'usage des données dans des modèles d'IA. Garmin n'a pas d'API officielle ouverte aux particuliers (Connect
Developer Program réservé aux entreprises).

## Décision

- Historique : l'export complet Garmin (« Exporter vos données », zip de zip), qui donne tous les FIT d'un coup.
- Synchro quotidienne : `garminconnect` ≥ 0.3.5 (connexion « app mobile » ; l'ancienne via `garth` est cassée
  depuis 2026, et < 0.3.5 a la CVE-2026-54447).
- Les FIT d'origine sont conservés (`data/fit`) et relus à la demande.

## Conséquences

- `garminconnect` est non officiel : il peut casser si Garmin durcit sa protection.
- Le mot de passe Garmin n'est jamais stocké ([0012](0012-multi-utilisateurs.md)).
