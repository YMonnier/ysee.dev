---
title: How this site is built
prompt: How is this site built?
summary: Markdown, a Node script of about 300 lines, and a folder of static files to copy to a server.
topic: ysee.dev
date: 2026-12-20
tags: [meta, web]
---

As simply as possible: Markdown files, a build script, and a `dist/` folder to copy to any web server.

## Writing an article

An article is a file in `posts/`. The header holds the question shown in the bubble:

```markdown
---
title: How this site is built
prompt: How is this site built?
summary: One sentence for the home page and the RSS feed.
topic: ysee.dev
date: 2026-12-20
tags: [meta, web]
---

The answer, in Markdown.
```

Articles with the same `topic` are grouped into one thread in the sidebar, one thread per project.

`npm run new -- "My title"` creates this skeleton as a draft. Drafts show up with `npm run dev`, never in the final build.

## The build

`npm run build` reads the articles and generates:

| File | Purpose |
| --- | --- |
| `index.html` | The home page, with the search bar |
| `posts/<slug>/index.html` | A full page per article, readable without JavaScript |
| `search.json` | The index used by the search bar |
| `feed.xml`, `sitemap.xml` | RSS and search engines |

The only dependency is [marked](https://marked.js.org/) for Markdown.

## In the browser

JavaScript only enhances pages that are already complete:

- moving from one conversation to another happens without a full page reload;
- the light or dark theme follows the system, and the button in the top right overrides it;
- the bar at the bottom searches titles, questions, summaries and tags.

## Deploying

```sh
npm run build
rsync -avz --delete dist/ user@server:/var/www/ysee.dev/
```
