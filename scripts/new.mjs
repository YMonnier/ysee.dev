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
prompt: La question que le lecteur pose ?
summary: Une phrase pour la page d'accueil, le partage et le flux RSS.
date: ${date}
tags: []
draft: true
---

La réponse, en Markdown.
`);
console.log(`Created ${path.relative(process.cwd(), file)} (draft: visible with npm run dev only)`);
