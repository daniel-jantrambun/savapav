# 0025 — Accès local, par VPN ou depuis Internet, au choix de l'installation

- **Statut** : acceptée
- **Date** : 2027-01-01

Remplace [0001](0001-hebergement-nas-prive.md), qui réservait l'accès au réseau local et au WireGuard.

## Contexte

Un accès limité au réseau local ou à un VPN oblige à configurer chaque appareil. Certaines installations préfèrent un
nom de domaine joignable depuis Internet. L'app contient des données de santé, des traces GPS et des jetons Garmin :
elle doit rester sûre dans tous les cas.

## Décision

- L'app est conçue comme si elle était exposée sur Internet, quel que soit l'accès choisi.
- Elle reste auto-hébergée sur le NAS (Container Manager) et ne dépend d'aucun intermédiaire (Cloudflare, Tailscale…).
- Depuis Internet, elle n'est servie qu'en HTTPS par un reverse proxy (le portail Web Station par exemple), avec
  `COACH_COOKIE_SECURE=true`. Le port de l'app (`SAVAPAV_PORT`), en HTTP, n'est jamais redirigé par le routeur.
- Toute route de l'API exige un compte, sauf l'état du service, l'installation, la connexion et la déconnexion
  ([0012](0012-multi-utilisateurs.md)). Pas d'inscription libre.
- Le premier compte se crée avant d'ouvrir l'accès : tant qu'il n'existe pas, n'importe quel visiteur peut devenir
  administrateur.
- Le déploiement par la CI passe par un WireGuard : SSH n'a pas à être exposé.

## Conséquences

- Sur une installation exposée, les comptes sont la seule barrière : une faille de l'app ou un mot de passe faible
  expose les données. Les mises à jour de sécurité sont prioritaires.
- Protections en place : mots de passe de 10 caractères au moins (scrypt), 5 échecs bloquent un nom d'utilisateur
  pendant 15 minutes. Les limites connues sont dans la [dette technique](../tech-debt.md).
- L'app reste prévue pour quelques utilisateurs : SQLite suffit toujours ([0006](0006-sqlite-plutot-que-postgresql.md)).
- Un CPU sans AVX contraint toujours le LLM ([0005](0005-llm-3b-local.md)) et XGBoost
  ([0011](0011-prediction-de-performance.md)).
- `test_routes_require_login` vérifie que les principales routes refusent un visiteur sans compte. La redirection du
  routeur et la configuration HTTPS, elles, se vérifient à la main.
