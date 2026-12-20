---
title: Comment est fait ce site
prompt: Comment est construit ce site ?
summary: Du Markdown, un script Node d'environ 300 lignes, et un dossier de fichiers statiques à copier sur un serveur.
date: 2026-12-20
tags: [meta, web]
---

Le plus simplement possible : des fichiers Markdown, un script de build, et un dossier `dist/` à copier sur n'importe quel serveur web.

## Écrire un article

Un article est un fichier dans `posts/`. L'en-tête donne la question affichée dans la bulle :

```markdown
---
title: Comment est fait ce site
prompt: Comment est construit ce site ?
summary: Une phrase pour l'accueil et le flux RSS.
date: 2026-12-20
tags: [meta, web]
---

La réponse, en Markdown.
```

`npm run new -- "Mon titre"` crée ce squelette en brouillon. Les brouillons s'affichent avec `npm run dev`, jamais dans le build final.

## Le build

`npm run build` lit les articles et génère :

| Fichier | Rôle |
| --- | --- |
| `index.html` | L'accueil, avec la barre de recherche |
| `posts/<slug>/index.html` | Une page complète par article, lisible sans JavaScript |
| `search.json` | L'index utilisé par la barre de recherche |
| `feed.xml`, `sitemap.xml` | RSS et référencement |

La seule dépendance est [marked](https://marked.js.org/) pour le Markdown.

## Côté navigateur

Le JavaScript ne fait qu'améliorer des pages déjà complètes :

- le passage d'une conversation à l'autre se fait sans recharger la page ;
- le thème clair ou sombre suit le système, et le bouton en haut à droite le force ;
- la barre en bas cherche dans les titres, questions, résumés et tags.

## Déployer

```sh
npm run build
rsync -avz --delete dist/ user@serveur:/var/www/ysee.dev/
```
