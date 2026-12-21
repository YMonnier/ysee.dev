# ysee.dev

Site perso statique où chaque article est une conversation : la question du lecteur dans une bulle, la réponse en dessous. Thème clair ou sombre, barre latérale des conversations, barre de recherche façon composer.

## Démarrer

```sh
npm install
npm run dev        # http://localhost:4321, rebuild et rechargement auto, brouillons visibles
npm run build      # génère dist/
```

Node ≥ 20.11. Une seule dépendance : `marked`.

## Écrire un article

```sh
npm run new -- "Mon nouveau projet"
```

crée `posts/AAAA-MM-JJ-mon-nouveau-projet.md` en brouillon :

```markdown
---
title: Mon nouveau projet          # titre (barre latérale, onglet, RSS)
prompt: C'est quoi ton projet ?    # la question affichée dans la bulle
summary: Une phrase.               # accueil, recherche, partage
date: 2026-12-20
tags: [android, open source]
draft: true                        # retirer pour publier
---

La réponse, en Markdown (GFM : tableaux, code, etc.).
```

L'URL est `/posts/<slug>/`, le slug étant le nom du fichier sans la date (ou `slug:` dans l'en-tête).
Les images vont dans `public/` (par exemple `public/images/x.jpg` → `![](/images/x.jpg)`).

Nom, textes d'accueil, liens et URL du site : `site.config.json`.

## Structure

```
posts/              articles Markdown
public/             copié tel quel (avatar, favicon, images)
src/styles.css      thème et mise en page
src/app.js          thème, navigation sans rechargement, recherche, copier
scripts/build.mjs   générateur → dist/
scripts/dev.mjs     serveur local
scripts/topo.mjs    régénère le fond en courbes de niveau (public/topo.svg) : node scripts/topo.mjs [seed]
site.config.json    réglages du site
```

## Déployer

`dist/` est un dossier de fichiers statiques : n'importe quel serveur web convient.

```sh
DEPLOY_TARGET=user@serveur:/var/www/ysee.dev/ npm run deploy   # build + rsync --delete
```

Exemple nginx :

```nginx
server {
  server_name ysee.dev;
  root /var/www/ysee.dev;

  location / { try_files $uri $uri/ =404; }
  error_page 404 /404.html;

  # styles.css et app.js sont versionnés par hash (?v=...)
  location ~* \.(css|js|jpg|png|ico|webp|svg)$ { expires 30d; }
}
```

Ça marche aussi sur GitHub Pages, Netlify ou Cloudflare Pages : commande `npm run build`, dossier `dist`.
