# 0012 — Multi-utilisateurs (famille)

- **Statut** : acceptée
- **Date** : 2026-10 (API key : 2026-11)

## Décision

- Comptes créés par un admin (ou écran de premier lancement), mot de passe scrypt.
- Sessions côté serveur : seul le hash du jeton est en base.
- Hors navigateur : API key générée dans Profil (`Authorization: Bearer`), mêmes droits que le compte. En générer
  une nouvelle révoque l'ancienne.
- Jetons Garmin chiffrés en base (Fernet, clé dérivée de `COACH_SECRET_KEY`) ; le mot de passe Garmin est échangé
  contre des jetons et jamais stocké.
- Toutes les données sont filtrées par utilisateur.

## Conséquences

- Perdre ou changer `COACH_SECRET_KEY` oblige chacun à reconnecter son compte Garmin.
- `COACH_COOKIE_SECURE=true` seulement si l'app est servie en HTTPS.
