// npm run new -- "Titre de l'article"
// Creates posts/YYYY-MM-DD-<slug>.md as a draft.
import fs from 'node:fs';
import path from 'node:path';

const title = process.argv.slice(2).join(' ').trim();
if (!title) {
  console.error('Usage: npm run new -- "Titre de l\'article"');
  process.exit(1);
}

const date = new Date().toISOString().slice(0, 10);
const slug = title.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const file = path.join(import.meta.dirname, '..', 'posts', `${date}-${slug}.md`);

if (fs.existsSync(file)) {
  console.error(`Already exists: ${file}`);
  process.exit(1);
}

fs.writeFileSync(file, `---
title: ${title}
prompt: What question does the reader ask?
summary: One sentence for the home page, sharing and the RSS feed.
topic: Misc
date: ${date}
tags: []
draft: true
---

The answer, in Markdown.
`);
console.log(`Created ${path.relative(process.cwd(), file)} (draft: visible with npm run dev only)`);
