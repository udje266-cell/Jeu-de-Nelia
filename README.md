# Jeu de Nelia

Une petite appli d'objectifs du jour, de la semaine et du mois. Chaque réussite fait grandir une créature en 3D, de l'œuf à l'âme du jardin. On donne son prénom en entrant, et on choisit le nom de la créature à sa naissance.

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

## 3D

La créature, l'œuf et le jardin sont modélisés et animés dans `assets/world.js`, sans modèle externe. Le rendu utilise [three.js](https://threejs.org) r159 (MIT). Sans WebGL, le jeu affiche la version dessinée.

## Jour et nuit

Le ciel suit l'horloge de l'appareil, avec un lever et un coucher du soleil calculés selon la date et le fuseau (sans localisation, donc approximatifs). Les saluts (`HELLO`) et les blagues (`JOKES`) sont dans `index.html`.

## Boutique, repas, jeux, sons

- Chaque point gagné donne une pièce. Dépenser ne baisse jamais les points. Articles et prix : `ITEMS` dans `index.html`, modèles 3D dans `assets/world.js`.
- La créature mange (4 fois par jour), joue à la balle et dort. Ses humeurs sont des envies, sans aucune punition.
- Les sons sont fabriqués par le navigateur dans `assets/sound.js`, sans fichier audio.
- La saison suit le calendrier. La météo est inventée et change toutes les six heures : ce n'est pas la météo réelle.
- Paquets : au 3e jour de suite, puis tous les 7 jours (objets rares `RARE`, puis pièces), le jour de l'anniversaire, et parfois au hasard. Visiteurs du jardin : `GUESTS`.

## Installer sur un téléphone, avec des rappels

Le jeu est une appli web installable (`manifest.webmanifest`, `sw.js`) qui marche hors ligne. Il suffit d'un hébergement statique en HTTPS, sans étape de construction.

Les rappels passent par une fonction Supabase (`supabase/`) :

Cette installation est en ligne : le site est sur Render (déployé à chaque envoi sur la branche), les rappels sur le projet Supabase `jeu-de-nelia`. Pour refaire ailleurs :

1. appliquer `supabase/migrations/` ;
2. déployer la fonction `rappels` sans vérification de JWT ;
3. lancer `supabase/planifier.sql` avec la référence du projet ;
4. mettre l'adresse de la fonction dans `RAPPELS`, dans `index.html`.

Le serveur ne garde que l'adresse de notification, les heures et le fuseau. Le texte du rappel est écrit sur le téléphone par `sw.js`. La progression reste sur l'appareil ; elle se déplace avec le code de Parcours > Sauvegarde.

### APK Android

`android/` contient une petite appli qui ouvre le site en plein écran (Trusted Web Activity) : `cd android && gradle assembleRelease`, avec le SDK Android. La signature se règle dans `android/cle.properties` (`fichier=` et `motdepasse=`), qui ne doit jamais être envoyé ici. L'empreinte de la clé est déclarée dans `.well-known/assetlinks.json`.
