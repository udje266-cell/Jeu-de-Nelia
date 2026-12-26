# Jeu de Nelia

Une petite appli d'objectifs du jour, de la semaine et du mois. Chaque réussite fait grandir une mascotte, de l'œuf à l'âme du jardin.

Tout tient dans `index.html` : pas d'installation ni de compilation, il suffit de l'ouvrir dans un navigateur.

## Règles

| Objectif | Points | Dans le jardin |
|---|---|---|
| Jour | 10 | |
| Semaine | 30 | une fleur |
| Mois | 80 | un arbre |
| Tous les objectifs du jour réussis | +10 | |

La mascotte grandit à 50, 250, 800, 2 000 et 4 500 points. Un jour raté n'enlève rien.
Les points, les étapes et les idées proposées se règlent en haut du script (`STAGES`, `POINTS`, `FREQ`).

## Sauvegarde

Ouvert directement, le jeu enregistre dans le navigateur (`localStorage`). Publié comme artifact Claude, il enregistre aussi sur le compte de la personne et se synchronise entre ses appareils.
