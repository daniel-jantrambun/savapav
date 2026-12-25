# 0018 — Dépendances verrouillées, publiées depuis au moins 10 jours

- **Statut** : acceptée
- **Date** : 2026-12-25

## Contexte

Les dépendances Python n'étaient pas verrouillées : chaque build prenait les dernières versions, et OpenTelemetry
1.46 a cassé le démarrage en production. Une version toute récente peut aussi être piégée (compte de mainteneur
volé) ; ces versions sont en général repérées et retirées en quelques jours.

## Décision

- Le backend est géré par **uv** : versions exactes dans `apps/api/uv.lock`, installées telles quelles par la CI et
  le Dockerfile. L'environnement local est `apps/api/.venv`, en Python 3.12 comme la CI et l'image.
- Le front garde npm et `package-lock.json` ; `pnpm-lock.yaml` est supprimé.
- Aucune version publiée depuis moins de **10 jours**, dépendances indirectes comprises :
  - à l'installation : `min-release-age` (npm) et `exclude-newer` (uv) ;
  - en CI et en fin de tâche : la règle `harness/rules/deps-age` contrôle les versions ajoutées ;
  - mises à jour proposées par Dependabot avec le même délai.
- Un correctif de sécurité urgent passe par `exceptions.toml` : version exacte, raison, date d'expiration.

## Conséquences

- Une correction de bug arrive avec 10 jours de retard, et un correctif de sécurité demande une action explicite.
- La CI dépend de npm et PyPI quand un verrouillage change : un registre injoignable la fait échouer.
- Hors de la règle : images Docker de base, actions GitHub, outils de build Python (setuptools).
