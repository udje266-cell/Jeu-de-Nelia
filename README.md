# Jeu de Nelia

Une petite appli d'objectifs du jour, de la semaine et du mois. Chaque réussite fait grandir une mascotte, de l'œuf au phénix.

Pas d'installation ni de compilation : il suffit d'ouvrir `index.html` dans un navigateur, avec le dossier `assets` à côté.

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

## Crédits

- Oiseaux animés : [Noto Animated Emoji](https://googlefonts.github.io/noto-emoji-animation/), Google, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.fr) (nombres arrondis pour alléger le fichier). L'attribution est obligatoire ; elle figure aussi en bas de l'onglet Parcours.
- Œuf, fleurs, arbre : [Noto Emoji](https://github.com/googlefonts/noto-emoji), Google, Apache 2.0
- Lecture des animations : [lottie-web](https://github.com/airbnb/lottie-web) 5.12.2, MIT
