# Planificateur multisport (blocs de 4 semaines)

Décisions : [0010](../decisions/0010-multisport-sans-objectif-chiffre.md), [0009](../decisions/0009-garde-fous-du-plan.md). Code : `sports.py`, `multisport.py`. CLI : `coach analyze`, `coach block`.

- **Classement des séances** (`sports.py`) : champs `sport` / `sub_sport` des FIT → course, vélo, natation, salle
  (renfo, cardio en salle, HIIT) ou autre (rando, yoga…). « Autre » compte dans la fatigue, sans séances planifiées.
- **Analyse** sur 8 semaines glissantes : séances et minutes par semaine, tendance (4 dernières semaines contre les
  4 précédentes). Volume de référence = moyenne des 3 plus grosses des 4 dernières semaines (ignore une décharge).
- **Références sans objectif** : allures course par régression vitesse ~ % FC de réserve, lue au seuil (85 %) ;
  sinon sortie médiane = footing, seuil ~18 % plus rapide. Natation : allure médiane /100 m. Vélo : zones de FC
  (Karvonen). Salle : type de séance (bas / haut du corps, corps entier, gainage) et durée seulement.
- **Axes** : maintenir, endurance (volume + sortie longue), vitesse (fractionné / seuil), technique (natation),
  force (salle). Séances réparties depuis les habitudes, 2 minimum pour un sport à améliorer ; une séance ajoutée
  ajoute du temps (durée minimale), et la sortie longue n'est jamais plus courte qu'une séance habituelle.
- **Bloc de 4 semaines** : progression selon l'axe (+8 %/sem en endurance, +4 % en vitesse, 0 en maintien), puis
  décharge à 70 %, sans intensité. Le bloc suivant repart des activités réelles.
- **Garde-fous** (`validate_block`) : +10 % max par semaine (par sport, donc au total), 2 séances intenses max
  tous sports confondus, jamais à moins de 48 h, 2 séances max par jour, dernière semaine en décharge.

