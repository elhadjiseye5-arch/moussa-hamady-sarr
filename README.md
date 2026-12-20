# Site de campagne — Moussa Hamady Sarr

Site de campagne pour les élections municipales, commune de Walaldé (département de Podor, Sénégal).
« Votre confiance, ma responsabilité. »

## Contenu
- `index.html` — le site (HTML, CSS et JavaScript intégrés)
- `admin.html` — espace équipe : bénévoles, idées, résultats du vote, export CSV
- `api/` — fonctions Vercel reliées à la base de données
  - `POST /api/benevoles` — formulaire « Devenir bénévole »
  - `POST /api/idees` — « Boîte à idées »
  - `GET|POST /api/votes` — vote « top 3 » et classement
  - `GET|PATCH /api/admin` — données pour l'équipe (protégé par `ADMIN_TOKEN`)
- `db/schema.sql` — schéma PostgreSQL (tables `priorites`, `benevoles`, `idees`, `votes`, vue `resultats_priorites`)
- `assets/` — portrait du candidat et affiche officielle

## Base de données (Neon Postgres via Vercel)
1. Sur Vercel, projet → **Storage** → **Create Database** → **Neon** (offre gratuite), puis la relier au projet.
   Vercel ajoute alors `DATABASE_URL` aux variables d'environnement.
2. Projet → **Settings → Environment Variables** : ajouter `ADMIN_TOKEN`, un code secret long (12 caractères minimum)
   qui donne accès à `/admin.html`.
3. Redéployer. Les tables sont créées automatiquement au premier appel de l'API
   (on peut aussi exécuter `db/schema.sql` dans la console SQL de Neon).

Les coordonnées des bénévoles sont des données personnelles : elles ne sont jamais renvoyées par les routes publiques,
et le formulaire demande un consentement explicite.

## Réglages
En haut du script, dans `index.html`, l'objet `CONFIG` :
- `electionDate` — date du scrutin pour activer le compte à rebours (ex. `"2027-01-24T08:00:00"`)
- `api` — adresse des fonctions (par défaut `/api`)

## Mise en ligne
Site statique : il suffit de déposer le dossier sur n'importe quel hébergeur (GitHub Pages, Netlify, Vercel…).
