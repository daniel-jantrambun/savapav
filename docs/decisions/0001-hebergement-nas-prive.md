# 0001 — Hébergement sur le NAS, accès privé uniquement

- **Statut** : acceptée
- **Date** : 2026-10

## Contexte

L'app manipule des données de santé, des traces GPS et des jetons Garmin. Le matériel disponible est un Synology
DS720+ (Celeron J4125 4 cœurs sans AVX, 6 Go RAM, 2 slots NVMe), déjà joignable par un WireGuard.

## Décision

Tout tourne sur le DS720+ (Container Manager). Accès par le réseau local ou le WireGuard existant, plutôt que
Tailscale ou Cloudflare Access. Cloudflare est écarté : les données restent à la maison et le Python tourne sans
contrainte. Le nom de domaine optionnel (portail Web Station) pointe lui aussi vers le NAS en local ou dans le
WireGuard. L'app n'est jamais exposée sur Internet.

## Conséquences

- Coût ~0 €/an (électricité ~10–15 €/an). Option : barrette 8 Go (~25 €) si un 7B devient utile.
- Le CPU sans AVX contraint le LLM ([0005](0005-llm-3b-local.md)) et XGBoost ([0011](0011-prediction-de-performance.md)).
- Pas d'accès registre depuis le NAS : la CI charge l'image (docker load).
