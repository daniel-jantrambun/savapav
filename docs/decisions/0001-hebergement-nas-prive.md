# 0001 — Hébergement sur le NAS, accès privé uniquement

- **Statut** : remplacée par [0025](0025-acces-internet.md)
- **Date** : 2026-10

## Contexte

L'app manipule des données de santé, des traces GPS et des jetons Garmin. Le matériel visé est un NAS
Synology d'entrée de gamme : CPU sans AVX, quelques Go de RAM.

## Décision

Tout tourne sur le NAS (Container Manager). Accès par le réseau local ou un WireGuard, plutôt que
Tailscale ou Cloudflare Access. Cloudflare est écarté : les données restent à la maison et le Python tourne sans
contrainte. Le nom de domaine optionnel (portail Web Station) pointe lui aussi vers le NAS en local ou dans le
WireGuard. L'app n'est jamais exposée sur Internet.

## Conséquences

- Coût ~0 €/an (électricité ~10–15 €/an).
- Le CPU sans AVX contraint le LLM ([0005](0005-llm-3b-local.md)) et XGBoost ([0011](0011-prediction-de-performance.md)).
- Pas d'accès registre depuis le NAS : la CI charge l'image (docker load).
