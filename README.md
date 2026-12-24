# ysee.dev

A static personal site where every article is a conversation: the reader's question is shown in a chat bubble, and the answer is below it. Light and dark themes, a sidebar with the conversations grouped by topic, and a search bar that looks like a chat composer.

## Getting started

```sh
npm install
npm run dev        # http://localhost:4321, rebuilds and reloads on change, drafts are visible
npm run build      # generates dist/
```

Requires Node 20.11 or later. The only dependency is `marked`.

## Writing an article

```sh
npm run new -- "My new project"
```

This creates `posts/YYYY-MM-DD-my-new-project.md` as a draft:

```markdown
---
title: My new project              # title (sidebar, browser tab, RSS)
prompt: What is your project?      # the question shown in the bubble
summary: One sentence.             # home page, search, sharing
topic: android-ceiling             # thread (group) in the sidebar, "Misc" by default
date: 2026-12-20
tags: [android, open source]
draft: true                        # remove to publish
---

The answer, in Markdown (GFM: tables, code, and so on).
```

The URL is `/posts/<slug>/`, where the slug is the file name without the date (or `slug:` in the front matter).
Images go in `public/` (for example `public/images/x.jpg` becomes `![](/images/x.jpg)`).

The site name, home page texts, links and URL are in `site.config.json`.

### Writing rules

Articles use simple English: simple words, no contractions, no dashes or hyphens, no special characters. The full rules are in `.claude/skills/write-article/SKILL.md`, which Claude Code uses automatically when it writes or edits an article.

```sh
npm run check-style                       # check all articles
npm run check-style -- posts/<file>.md    # check one article
```

## Structure

```
posts/                   Markdown articles
public/                  copied as is (avatar, favicon, fonts, images)
src/styles.css           theme and layout
src/app.js               theme, navigation without reload, search, copy buttons
scripts/build.mjs        generator, outputs dist/
scripts/dev.mjs          local server with live reload
scripts/new.mjs          creates a draft article
scripts/check-style.mjs  checks the writing rules
site.config.json         site settings
```

## Deploying

### GitHub Pages (current setup)

Every push to `main` runs `.github/workflows/pages.yml`: it checks the writing rules, builds the site and deploys `dist/` to GitHub Pages. The custom domain comes from `public/CNAME` (`ysee.dev`).

### Your own server

`dist/` is a folder of static files, so any web server works.

```sh
DEPLOY_TARGET=user@server:/var/www/ysee.dev/ npm run deploy   # build + rsync --delete
```

Example nginx configuration:

```nginx
server {
  server_name ysee.dev;
  root /var/www/ysee.dev;

  location / { try_files $uri $uri/ =404; }
  error_page 404 /404.html;

  # styles.css and app.js are versioned with a content hash (?v=...)
  location ~* \.(css|js|jpg|png|ico|webp|svg|woff2)$ { expires 30d; }
}
```

It also works on GitHub Pages, Netlify or Cloudflare Pages: build command `npm run build`, output folder `dist`.
